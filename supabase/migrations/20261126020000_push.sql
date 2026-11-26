-- Sunucu push altyapısı (Figma NT8/NT10/N6): cihaz token'ları, bildirim kuyruğu + uygulama içi Bildirim Merkezi,
-- olay tetikleyicileri (uzman yanıtı, topluluk, moderasyon, partner), panel duyurusu ve dakikalık gönderici (edge: push-dispatch).


-- Cihaz push token'ları --------------------------------------------------
create table public.push_tokens (
  token      text primary key check (char_length(token) <= 200),
  user_id    uuid not null references auth.users (id) on delete cascade,
  platform   text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
create policy push_tokens_own on public.push_tokens for select using (user_id = auth.uid());

create function public.register_push_token(p_token text, p_platform text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'auth' using errcode = '42501'; end if;
  insert into public.push_tokens (token, user_id, platform, updated_at) values (p_token, auth.uid(), p_platform, now())
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end $$;
create function public.unregister_push_token(p_token text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;
revoke all on function public.register_push_token(text, text), public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text), public.unregister_push_token(text) to authenticated;

-- Bildirimler: kuyruk + gelen kutusu (N6) ---------------------------------
create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  type         text not null check (type in ('expert', 'community', 'moderation', 'partner', 'announcement')),
  title        text not null check (char_length(title) <= 80),
  body         text not null check (char_length(body) <= 200),
  deeplink     text check (deeplink ~ '^/[A-Za-z0-9_\-/\[\]\(\)?=&.%]*$'),
  scheduled_at timestamptz not null default now(),
  status       text not null default 'planned' check (status in ('planned', 'sending', 'sent', 'skipped', 'failed')),
  reason       text,
  sent_at      timestamptz,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_due_idx on public.notifications (scheduled_at) where status = 'planned';
alter table public.notifications enable row level security;
create policy notifications_own on public.notifications for select using (user_id = auth.uid() and scheduled_at <= now());

create function public.mark_notifications_read(p_ids uuid[] default null) returns void
language sql security definer set search_path = public as $$
  update public.notifications set read_at = now()
   where user_id = auth.uid() and read_at is null and scheduled_at <= now() and (p_ids is null or id = any (p_ids));
$$;
revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- Kullanıcının dilinde bildirim üret (tr/en) ------------------------------
create function public.notify(p_user uuid, p_type text, p_tr text[], p_en text[], p_link text, p_at timestamptz default now())
returns void language plpgsql security definer set search_path = public as $$
declare v_lang text;
begin
  if p_user is null then return; end if;
  select coalesce(language, 'tr') into v_lang from public.profiles where id = p_user;
  insert into public.notifications (user_id, type, title, body, deeplink, scheduled_at)
  values (p_user, p_type,
          case when v_lang = 'en' then p_en[1] else p_tr[1] end,
          case when v_lang = 'en' then p_en[2] else p_tr[2] end,
          p_link, p_at);
end $$;
revoke all on function public.notify(uuid, text, text[], text[], text, timestamptz) from public, anon, authenticated;

-- Olay tetikleyicileri ----------------------------------------------------
create function public.trg_expert_answered() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'answered' and old.status is distinct from 'answered' then
    perform public.notify(new.user_id, 'expert',
      array['Uzmanın sorunu yanıtladı 💜', 'Sorunun yanıtı hazır. Okumak için dokun.'],
      array['An expert answered your question 💜', 'Your answer is ready. Tap to read.'], '/expert');
  end if;
  return new;
end $$;
create trigger expert_answered_notify after update of status on public.expert_questions
  for each row execute function public.trg_expert_answered();

create function public.trg_reply_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare v_author uuid;
begin
  if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then return new; end if;
  select author_id into v_author from public.posts where id = new.post_id;
  if v_author is not null and v_author is distinct from new.author_id then
    perform public.notify(v_author, 'community',
      array['Gönderine yeni bir yanıt var', 'Topluluktan biri gönderine yanıt yazdı.'],
      array['New reply to your post', 'Someone in the community replied to your post.'],
      '/community/post/' || new.post_id);
  end if;
  return new;
end $$;
create trigger replies_notify after insert or update of status on public.replies
  for each row execute function public.trg_reply_notify();

create function public.trg_post_moderation() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status in ('pending', 'held') and new.status = 'published' then
    perform public.notify(new.author_id, 'moderation',
      array['Gönderin yayında 🎉', 'İncelenen gönderin toplulukta paylaşıldı.'],
      array['Your post is live 🎉', 'Your reviewed post is now in the community.'], '/community/post/' || new.id);
  elsif old.status is distinct from new.status and new.status = 'removed' then
    perform public.notify(new.author_id, 'moderation',
      array['Gönderin yayınlanmadı', 'Topluluk kurallarına uymadığı için kaldırıldı. Ayrıntı ve itiraz için dokun.'],
      array['Your post wasn’t published', 'It was removed under community guidelines. Tap for details and appeal.'], '/community/status');
  end if;
  return new;
end $$;
create trigger posts_moderation_notify after update of status on public.posts
  for each row execute function public.trg_post_moderation();

create function public.trg_membership_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status = 'pending' and new.status = 'member' then
    perform public.notify(new.user_id, 'community',
      array['Gruba katıldın 💜', 'Katılım isteğin onaylandı. Gruba göz at.'],
      array['You’re in 💜', 'Your request to join was approved. Take a look.'],
      '/community/group/' || new.group_id);
  end if;
  return new;
end $$;
create trigger memberships_notify after update of status on public.group_memberships
  for each row execute function public.trg_membership_notify();

create function public.trg_partner_linked() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.user_id, 'partner',
    array['Partnerinle eşleştiniz 💞', 'Artık paylaşmayı seçtiğin bilgileri birlikte görebilirsiniz.'],
    array['You’re linked with your partner 💞', 'You can now see what you chose to share together.'], '/partner');
  return new;
end $$;
create trigger partner_linked_notify after insert on public.partner_links
  for each row execute function public.trg_partner_linked();

create function public.trg_couple_card() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.to_user, 'partner',
    array['Partnerinden bir kart var 💌', 'Açmak için dokun.'],
    array['A card from your partner 💌', 'Tap to open it.'], '/partner-games');
  return new;
end $$;
create trigger couple_cards_notify after insert on public.couple_cards
  for each row execute function public.trg_couple_card();

create function public.trg_mood_guess() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.target, 'partner',
    array['Partnerin bugünkü halini tahmin etti 🔮', 'Bakalım tuttu mu? Cevabını ver.'],
    array['Your partner guessed your mood 🔮', 'Did they get it right? Tell them.'], '/partner-games');
  return new;
end $$;
create trigger mood_guesses_notify after insert on public.mood_guesses
  for each row execute function public.trg_mood_guess();

-- Panel duyurusu (admin) ----------------------------------------------------
create function public.admin_broadcast(p_title_tr text, p_body_tr text, p_title_en text, p_body_en text,
                                       p_deeplink text default null, p_mode public.tracking_mode default null,
                                       p_at timestamptz default now()) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.has_role('admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.notifications (user_id, type, title, body, deeplink, scheduled_at)
  select p.id, 'announcement',
         case when p.language = 'en' then coalesce(nullif(p_title_en, ''), p_title_tr) else p_title_tr end,
         case when p.language = 'en' then coalesce(nullif(p_body_en, ''), p_body_tr) else p_body_tr end,
         p_deeplink, greatest(p_at, now())
    from public.profiles p
    join auth.users u on u.id = p.id
   where (p_mode is null or p.mode = p_mode)
     and coalesce((u.raw_app_meta_data ->> 'demo')::boolean, false) = false;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.admin_broadcast(text, text, text, text, text, public.tracking_mode, timestamptz) from public, anon;
grant execute on function public.admin_broadcast(text, text, text, text, text, public.tracking_mode, timestamptz) to authenticated;

create function public.admin_push_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role('admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'tokens', (select count(*) from public.push_tokens),
    'users_with_token', (select count(distinct user_id) from public.push_tokens),
    'sent_7d', (select count(*) from public.notifications where status = 'sent' and sent_at > now() - interval '7 days'),
    'skipped_7d', (select count(*) from public.notifications where status = 'skipped' and created_at > now() - interval '7 days'),
    'failed_7d', (select count(*) from public.notifications where status = 'failed' and created_at > now() - interval '7 days'),
    'read_7d', (select count(*) from public.notifications where read_at > now() - interval '7 days'),
    'recent', coalesce((select jsonb_agg(r) from (
        select type, title, status, reason, scheduled_at, sent_at from public.notifications order by created_at desc limit 20) r), '[]'));
end $$;
revoke all on function public.admin_push_stats() from public, anon;
grant execute on function public.admin_push_stats() to authenticated;

-- Gönderici: her dakika edge function'ı tetikle (idempotent). Yerel test Postgres'inde pg_cron/pg_net yoksa atlanır.
do $do$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron')
     and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
    create extension if not exists pg_cron;
    perform cron.unschedule(jobid) from cron.job where jobname = 'push-dispatch';
    perform cron.schedule('push-dispatch', '* * * * *',
      $job$select net.http_post(url := 'https://uprttltlpjciwizmsvsi.supabase.co/functions/v1/push-dispatch',
                                headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb)$job$);
  end if;
end $do$;

-- Gönderici için: zamanı gelenleri kilitleyerek al (yalnızca service role) ----------------
create function public.push_claim(p_limit int default 300) returns setof public.notifications
language sql security definer set search_path = public as $$
  update public.notifications n set status = 'sending'
   where n.id in (select id from public.notifications
                   where status = 'planned' and scheduled_at <= now()
                   order by scheduled_at limit p_limit for update skip locked)
  returning n.*;
$$;
revoke all on function public.push_claim(int) from public, anon, authenticated;
grant execute on function public.push_claim(int) to service_role;

-- Takılı kalan (ör. gönderici çöktü) 'sending' kayıtlarını 10 dk sonra tekrar kuyruğa al.
create function public.push_requeue_stuck() returns void
language sql security definer set search_path = public as $$
  update public.notifications set status = 'planned' where status = 'sending' and scheduled_at < now() - interval '10 minutes';
$$;
revoke all on function public.push_requeue_stuck() from public, anon, authenticated;
grant execute on function public.push_requeue_stuck() to service_role;
