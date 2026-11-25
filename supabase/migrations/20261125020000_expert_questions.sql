-- Uzman sorusu (PRO: ayda 2; Figma 24) + K3 "Doktora / Ebeye sor".
-- ⚕️ Yanıtı yalnızca uzman rolü verir; yanıt tıbbi muayene yerine geçmez uyarısıyla gösterilir.

create table public.expert_questions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  topic       text not null check (topic in ('cycle', 'symptom', 'fertility', 'pregnancy', 'perimenopause', 'other')),
  body        text not null check (char_length(body) between 20 and 1500),
  context     jsonb not null default '{}', -- kullanıcının eklemeyi seçtiği özet (mod, ort. döngü, son belirtiler)
  status      text not null default 'open' check (status in ('open', 'claimed', 'answered', 'closed')),
  claimed_by  uuid references auth.users (id) on delete set null,
  answer      text check (char_length(answer) <= 3000),
  answered_by text,        -- uzman adı + unvanı (ekip kaydından)
  answered_at timestamptz,
  seen_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index expert_questions_user_idx on public.expert_questions (user_id, created_at desc);
create index expert_questions_open_idx on public.expert_questions (created_at) where status in ('open', 'claimed');

alter table public.expert_questions enable row level security;
create policy "expert_questions: sahibi okur" on public.expert_questions for select to authenticated using ((select auth.uid()) = user_id);
create policy "expert_questions: uzman okur" on public.expert_questions for select to authenticated using (public.has_role('expert'));
grant select on public.expert_questions to authenticated;
revoke all on public.expert_questions from anon;

/** Ay başından bu yana kullanılan hak. Ücretsiz plan uzman sorusu içermez. */
create function public.expert_quota() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pro', public.is_pro(auth.uid()),
    'limit', 2,
    'used', (select count(*) from public.expert_questions
              where user_id = auth.uid() and created_at >= date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')
  )
$$;

create function public.ask_expert(p_topic text, p_body text, p_context jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); q jsonb; v_id uuid;
begin
  if not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  q := public.expert_quota();
  if not (q->>'pro')::boolean then return jsonb_build_object('ok', false, 'code', 'pro_required'); end if;
  if (q->>'used')::int >= (q->>'limit')::int then return jsonb_build_object('ok', false, 'code', 'limit'); end if;
  if public.community_screen(p_body) = 'pii' then return jsonb_build_object('ok', false, 'code', 'pii'); end if;
  insert into public.expert_questions (user_id, topic, body, context)
  values (v_uid, p_topic, btrim(p_body), coalesce(p_context, '{}')) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'crisis', public.community_screen(p_body) = 'crisis');
end $$;

create function public.expert_claim(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('expert') then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.expert_questions set status = 'claimed', claimed_by = auth.uid() where id = p_id and status = 'open';
end $$;

create function public.expert_answer(p_id uuid, p_answer text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.staff;
begin
  if not public.has_role('expert') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into s from public.staff where user_id = auth.uid();
  if char_length(btrim(p_answer)) < 20 then raise exception 'answer too short'; end if;
  update public.expert_questions
     set answer = btrim(p_answer), status = 'answered', answered_at = now(), claimed_by = auth.uid(),
         answered_by = s.display_name || coalesce(', ' || s.title, '')
   where id = p_id and status in ('open', 'claimed');
end $$;

create function public.mark_expert_seen(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.expert_questions set seen_at = now() where id = p_id and user_id = auth.uid() and seen_at is null
$$;

revoke all on function public.expert_quota(), public.ask_expert(text, text, jsonb), public.expert_claim(uuid),
  public.expert_answer(uuid, text), public.mark_expert_seen(uuid) from public, anon;
grant execute on function public.expert_quota(), public.ask_expert(text, text, jsonb), public.expert_claim(uuid),
  public.expert_answer(uuid, text), public.mark_expert_seen(uuid) to authenticated;

-- Birleştirme ve panel özeti
create or replace function public.merge_user_extras(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.appointments  set user_id = p_to where user_id = p_from;
  update public.kick_sessions set user_id = p_to where user_id = p_from;
  update public.contractions  set user_id = p_to where user_id = p_from;
  update public.peri_events   set user_id = p_to where user_id = p_from;
  update public.luna_messages set user_id = p_to where user_id = p_from;
  update public.expert_questions set user_id = p_to where user_id = p_from;
  insert into public.user_badges (user_id, badge, earned_at)
  select p_to, badge, earned_at from public.user_badges where user_id = p_from on conflict do nothing;
  insert into public.story_views (user_id, story_id, viewed_at)
  select p_to, story_id, viewed_at from public.story_views where user_id = p_from on conflict do nothing;
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role('editor', 'expert', 'moderator') then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'accounts', (select count(*) from auth.users where not coalesce(is_anonymous, false)),
    'active_7d', (select count(distinct user_id) from public.daily_logs where updated_at > now() - interval '7 days'),
    'pro', (select count(distinct user_id) from public.entitlements where expires_at is null or expires_at > now()),
    'crisis_open', (select count(*) from public.moderation_alerts where kind = 'crisis' and ack_at is null),
    'alerts_open', (select count(*) from public.moderation_alerts where ack_at is null),
    'queue', (select count(*) from public.posts where status in ('pending', 'held', 'crisis_hold'))
           + (select count(*) from public.replies where status in ('pending', 'held', 'crisis_hold')),
    'reports_open', (select count(*) from public.reports where status = 'open'),
    'appeals', (select count(*) from public.sanctions where appeal_status = 'pending'),
    'awaiting_approval', (select count(*) from public.articles where status = 'review' and approved_at is null)
                       + (select count(*) from public.stories where status = 'review' and approved_at is null),
    'published', (select count(*) from public.articles where status = 'published'),
    'expert_open', (select count(*) from public.expert_questions where status in ('open', 'claimed'))
  );
end $$;
