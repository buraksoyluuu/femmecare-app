-- Madde 8: perimenopoz/gebelik ölçümleri ve ilaç/takviye takibi.
-- Ölçümler daily_logs.entries içinde 'm.' önekiyle (ör. m.bpSys=120, m.sleepH=6.5) tutulur; partner paylaşımına HİÇBİR ZAMAN girmez.

create or replace function public.partner_snapshot() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  mine  public.partner_links;
  theirs public.partner_links;
  pr    public.profiles;
begin
  select * into mine from public.partner_links where user_id = v_uid;
  if mine.user_id is null then return null; end if;
  select * into theirs from public.partner_links where user_id = mine.partner_id;
  select * into pr from public.profiles where id = mine.partner_id;
  return jsonb_build_object(
    'name', pr.display_name, 'avatar', pr.avatar, 'mode', pr.mode,
    'my_share', jsonb_build_object('cycle', mine.share_cycle, 'mood', mine.share_mood, 'symptoms', mine.share_symptoms),
    'shares', jsonb_build_object('cycle', theirs.share_cycle, 'mood', theirs.share_mood, 'symptoms', theirs.share_symptoms),
    'cycle', case when theirs.share_cycle then jsonb_build_object(
      'avg_cycle_length', pr.avg_cycle_length, 'avg_period_length', pr.avg_period_length, 'regularity', pr.regularity,
      'pregnancy_lmp', pr.pregnancy_lmp,
      'periods', coalesce((select jsonb_agg(jsonb_build_object('start', start_date, 'end', end_date) order by start_date)
                           from public.cycles where user_id = mine.partner_id and start_date > current_date - 400), '[]')) end,
    'recent', case when theirs.share_mood or theirs.share_symptoms then coalesce((
      select jsonb_agg(jsonb_build_object('date', l.log_date, 'entries', (
        select coalesce(jsonb_object_agg(k, v), '{}') from jsonb_each(l.entries) e(k, v)
         where (theirs.share_mood and k like 'mood.%') or (theirs.share_symptoms and k not like 'mood.%' and k not like 'sex.%' and k not like 'm.%' and k not like 'med.%')
      )) order by l.log_date desc)
      from public.daily_logs l where l.user_id = mine.partner_id and l.log_date > current_date - 3), '[]') end
  );
end $$;

-- Hormon tedavisi, ilaç ve takviyeler (ad, doz, saat; isteğe bağlı günlük hatırlatma).
create table if not exists public.medications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('hrt', 'med', 'supplement')),
  name       text not null check (char_length(name) between 1 and 80),
  dose       text check (char_length(dose) <= 40),
  time_of_day text check (time_of_day ~ '^[0-2][0-9]:[0-5][0-9]$'),
  remind     boolean not null default false,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists medications_user_idx on public.medications (user_id, active);
alter table public.medications enable row level security;
create policy "medications: sahibi" on public.medications for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.medications to authenticated;

-- Anonim → hesap birleşmesinde ilaç listesi de taşınsın.
create or replace function public.merge_user_extras(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.appointments  set user_id = p_to where user_id = p_from;
  update public.kick_sessions set user_id = p_to where user_id = p_from;
  update public.contractions  set user_id = p_to where user_id = p_from;
  update public.peri_events   set user_id = p_to where user_id = p_from;
  update public.luna_messages set user_id = p_to where user_id = p_from;
  update public.expert_questions set user_id = p_to where user_id = p_from;
  update public.medications   set user_id = p_to where user_id = p_from;
  insert into public.user_badges (user_id, badge, earned_at)
  select p_to, badge, earned_at from public.user_badges where user_id = p_from on conflict do nothing;
  insert into public.story_views (user_id, story_id, viewed_at)
  select p_to, story_id, viewed_at from public.story_views where user_id = p_from on conflict do nothing;
  insert into public.article_saves (user_id, article_id, saved_at)
  select p_to, article_id, saved_at from public.article_saves where user_id = p_from on conflict do nothing;
  insert into public.article_reads (user_id, article_id, read_at)
  select p_to, article_id, read_at from public.article_reads where user_id = p_from on conflict do nothing;
  insert into public.group_memberships (user_id, group_id, status, notify, joined_at, last_seen_at)
  select p_to, group_id, status, notify, joined_at, last_seen_at from public.group_memberships where user_id = p_from on conflict do nothing;
end $$;
revoke all on function public.merge_user_extras(uuid, uuid) from public, anon, authenticated;
