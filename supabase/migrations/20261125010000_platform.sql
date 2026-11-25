-- Platform: ekip/roller, içerik yönetimi, uygulama ayarları, topluluk + güvenlik kalkanı,
-- Luna, PRO hakları, partner, gebelik/perimenopoz araçları, ödüller.
-- Kural: istemci tablolara yalnızca sahibi olduğu satırlarda dokunur; diğer her yazma
-- security definer RPC ya da sunucu (Edge Function, service role) üzerinden yapılır.

-- 0. Profil sıkılaştırma: kullanıcı yalnızca kendi ayar sütunlarını güncelleyebilir. ----------
alter table public.profiles add column avatar text check (char_length(avatar) <= 40);

revoke update on public.profiles from authenticated;
grant update (display_name, language, mode, birth_year, avg_cycle_length, avg_period_length, regularity,
              pregnancy_lmp, peri_last_period, favorite_symptoms, notif_enabled, notif_slot, notif_lead_days, avatar)
  on public.profiles to authenticated;

-- Sahibi-tek tablolar için ortak yardımcı.
create function public.is_account(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users where id = p_uid and not coalesce(is_anonymous, false))
$$;

-- 1. Ekip ve roller -------------------------------------------------------------------------
create type public.staff_role as enum ('admin', 'editor', 'expert', 'moderator');

create table public.staff (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         public.staff_role not null,
  display_name text not null check (char_length(display_name) between 2 and 60),
  title        text check (char_length(title) <= 60), -- ör. "Op. Dr., Kadın Hastalıkları ve Doğum"
  created_at   timestamptz not null default now()
);

/** Admin her role sahiptir. */
create function public.has_role(variadic p_roles public.staff_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff
     where user_id = auth.uid() and (role = 'admin' or role = any (p_roles))
  )
$$;

create function public.my_staff() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(s) from public.staff s where s.user_id = auth.uid()
$$;

/** Kurulum: ekip boşken, doğrulanmış e-posta hesabı ilk admin olur. */
create function public.claim_first_admin(p_display_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.is_account(v_uid) then
    raise exception 'account required' using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users where id = v_uid and email_confirmed_at is not null) then
    raise exception 'email not confirmed' using errcode = '42501';
  end if;
  lock table public.staff in exclusive mode;
  if exists (select 1 from public.staff) then
    raise exception 'already initialized' using errcode = '42501';
  end if;
  insert into public.staff (user_id, role, display_name) values (v_uid, 'admin', p_display_name);
  return public.my_staff();
end $$;

/** Admin: e-postası bilinen bir hesaba rol ver / değiştir. */
create function public.admin_set_staff(p_email text, p_role public.staff_role, p_display_name text, p_title text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  if not public.has_role('admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email)) and not coalesce(is_anonymous, false);
  if v_uid is null then raise exception 'user not found' using errcode = 'P0002'; end if;
  insert into public.staff (user_id, role, display_name, title) values (v_uid, p_role, p_display_name, p_title)
  on conflict (user_id) do update set role = excluded.role, display_name = excluded.display_name, title = excluded.title;
end $$;

create function public.admin_remove_staff(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'cannot remove yourself' using errcode = '42501'; end if;
  delete from public.staff where user_id = p_user;
end $$;

alter table public.staff enable row level security;
create policy "staff: ekip okur" on public.staff for select to authenticated using (public.has_role('editor', 'expert', 'moderator'));
grant select on public.staff to authenticated;
revoke all on public.staff from anon;

-- 2. İçerik yönetimi (panel) ----------------------------------------------------------------
alter table public.articles add column approver_id uuid references auth.users (id) on delete set null;
alter table public.stories  add column approver_id uuid references auth.users (id) on delete set null;
alter table public.stories  add column updated_at timestamptz not null default now();

/**
 * Onay kuralı (⚕️):
 * - Onayı yalnızca uzman verir; onaylayanın adı/unvanı ekip kaydından yazılır (istemci yazamaz).
 * - Onaydan sonra metin değişirse onay düşer ve içerik yayından "review"a çekilir.
 * - Yayın tarihi yayına alınınca otomatik dolar.
 * SQL editör / service role (auth.uid() boş) kuralın dışındadır.
 */
create function public.content_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  v_changed boolean;
  v_staff   public.staff;
begin
  if v_uid is null then
    if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
    return new;
  end if;
  select * into v_staff from public.staff where user_id = v_uid;

  if tg_table_name = 'articles' then
    v_changed := tg_op = 'INSERT' or (new.title, new.summary, new.body) is distinct from (old.title, old.summary, old.body);
  else
    v_changed := tg_op = 'INSERT' or (new.title, new.slides) is distinct from (old.title, old.slides);
  end if;

  if tg_op = 'UPDATE' and (new.approved_at is distinct from old.approved_at or new.approved_by is distinct from old.approved_by) then
    if new.approved_at is null then
      new.approved_by := null; new.approver_id := null;
    else
      if v_staff.role is null or v_staff.role not in ('expert', 'admin') then
        raise exception 'only experts can approve' using errcode = '42501';
      end if;
      new.approved_by := v_staff.display_name || coalesce(', ' || v_staff.title, '');
      new.approver_id := v_uid;
      new.approved_at := now();
    end if;
  elsif v_changed then
    -- İçerik değişti: önceki onay geçersiz.
    new.approved_by := null; new.approver_id := null; new.approved_at := null;
    if new.status = 'published' then new.status := 'review'; new.published_at := null; end if;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    new.published_at := now();
  elsif new.status <> 'published' then
    new.published_at := null;
  end if;
  return new;
end $$;

create trigger articles_guard before insert or update on public.articles for each row execute function public.content_guard();
create trigger stories_guard  before insert or update on public.stories  for each row execute function public.content_guard();
create trigger stories_updated_at before update on public.stories for each row execute function public.set_updated_at();

create policy "articles: ekip okur"   on public.articles for select to authenticated using (public.has_role('editor', 'expert'));
create policy "articles: editör ekler" on public.articles for insert to authenticated with check (public.has_role('editor'));
create policy "articles: editör/uzman günceller" on public.articles for update to authenticated
  using (public.has_role('editor', 'expert')) with check (public.has_role('editor', 'expert'));
create policy "articles: admin siler" on public.articles for delete to authenticated using (public.has_role('admin'));
create policy "stories: ekip okur"    on public.stories for select to authenticated using (public.has_role('editor', 'expert'));
create policy "stories: editör ekler" on public.stories for insert to authenticated with check (public.has_role('editor'));
create policy "stories: editör/uzman günceller" on public.stories for update to authenticated
  using (public.has_role('editor', 'expert')) with check (public.has_role('editor', 'expert'));
create policy "stories: admin siler"  on public.stories for delete to authenticated using (public.has_role('admin'));
grant insert, update, delete on public.articles, public.stories to authenticated;

-- 3. Uygulama ayarları (bağış rakamı vb.) ---------------------------------------------------
create table public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
insert into public.app_settings (key, value) values
  ('donation',    '{"monthly_amount": null, "currency": "TRY", "as_of": null, "url": null}'),
  ('luna_limits', '{"free_per_day": 2, "max_chars": 300, "video_bonus_per_day": 1}'),
  ('ads',         '{"enabled": false, "first_days_free": 7, "max_per_day": 3}'),
  ('paywall',     '{"enabled": false, "first_days_free": 3, "max_per_day": 1, "max_per_week": 3, "cooldown_after_dismiss": 3, "cooldown_days": 7}');

create trigger app_settings_updated_at before update on public.app_settings for each row execute function public.set_updated_at();
alter table public.app_settings enable row level security;
create policy "app_settings: herkes okur" on public.app_settings for select to anon, authenticated using (true);
create policy "app_settings: admin yazar" on public.app_settings for update to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
grant select on public.app_settings to anon, authenticated;
grant update (value) on public.app_settings to authenticated;

-- 4. Topluluk (Figma 14 + 26) ---------------------------------------------------------------
create type public.post_status as enum ('pending', 'published', 'held', 'removed', 'crisis_hold');

create table public.community_groups (
  id        uuid primary key default gen_random_uuid(),
  slug      text not null unique,
  title_tr  text not null,
  title_en  text not null,
  emoji     text not null default '💬',
  modes     public.tracking_mode[] not null default '{cycle,ttc,pregnancy,perimenopause}',
  sensitive boolean not null default false, -- CS9: gebelik kaybı vb. — yalnızca L2+ yazar, anonim varsayılan
  sort      smallint not null default 0,
  active    boolean not null default true
);
insert into public.community_groups (slug, title_tr, title_en, emoji, modes, sensitive, sort) values
  ('cycle',     'Döngü & regl',        'Cycle & periods',      '🩸', '{cycle,ttc}', false, 1),
  ('ttc',       'Bebek bekleyenler',   'Trying to conceive',   '🌱', '{ttc,cycle}', false, 2),
  ('pregnancy', 'Gebelik',             'Pregnancy',            '🤰', '{pregnancy}', false, 3),
  ('peri',      'Perimenopoz',         'Perimenopause',        '🌗', '{perimenopause}', false, 4),
  ('pcos',      'PCOS',                'PCOS',                 '🔄', '{cycle,ttc}', false, 5),
  ('loss',      'Gebelik kaybı',       'Pregnancy loss',       '🕊️', '{cycle,ttc,pregnancy,perimenopause}', true, 6),
  ('wellbeing', 'Ruh hali & iyi oluş', 'Mood & wellbeing',     '🌿', '{cycle,ttc,pregnancy,perimenopause}', false, 7);

create table public.community_members (
  user_id           uuid primary key references auth.users (id) on delete cascade,
  alias             text not null unique check (alias ~ '^[[:alnum:]_.]{3,20}$'),
  rules_accepted_at timestamptz not null default now(),
  approved_count    int not null default 0,
  muted_until       timestamptz,
  banned            boolean not null default false,
  created_at        timestamptz not null default now()
);

create table public.posts (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references public.community_groups (id),
  author_id     uuid references auth.users (id) on delete set null,
  anonymous     boolean not null default false,
  body          text not null check (char_length(body) <= 2000),
  status        public.post_status not null,
  review_reason text,
  reply_count   int not null default 0,
  like_count    int not null default 0,
  created_at    timestamptz not null default now(),
  deleted_at    timestamptz
);
create index posts_feed_idx on public.posts (group_id, created_at desc) where status = 'published';
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_queue_idx on public.posts (status, created_at) where status in ('pending', 'held', 'crisis_hold');

create table public.replies (
  id            uuid primary key default gen_random_uuid(),
  post_id       uuid not null references public.posts (id) on delete cascade,
  author_id     uuid references auth.users (id) on delete set null,
  anonymous     boolean not null default false,
  body          text not null check (char_length(body) between 1 and 1000),
  status        public.post_status not null,
  review_reason text,
  created_at    timestamptz not null default now(),
  deleted_at    timestamptz
);
create index replies_post_idx on public.replies (post_id, created_at);
create index replies_author_idx on public.replies (author_id, created_at desc);
create index replies_queue_idx on public.replies (status, created_at) where status in ('pending', 'held', 'crisis_hold');

create table public.post_likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('post', 'reply')),
  target_id   uuid not null,
  reporter_id uuid references auth.users (id) on delete set null,
  reason      text not null check (reason in ('harassment', 'misinformation', 'personal_info', 'spam', 'self_harm', 'medical_emergency', 'other')),
  note        text check (char_length(note) <= 500),
  status      text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (target_type, target_id, reporter_id)
);
create index reports_open_idx on public.reports (created_at) where status = 'open';

create table public.sanctions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  level         smallint not null check (level between 1 and 4), -- 1 uyarı · 2 24 sa · 3 7 gün · 4 kalıcı
  reason        text not null,
  target_type   text check (target_type in ('post', 'reply')),
  target_id     uuid,
  created_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz,
  appeal        text check (char_length(appeal) <= 1000),
  appeal_status text not null default 'none' check (appeal_status in ('none', 'pending', 'accepted', 'rejected')),
  appeal_at     timestamptz,
  seen_at       timestamptz
);
create index sanctions_user_idx on public.sanctions (user_id, created_at desc);

create table public.moderation_alerts (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('crisis', 'mass_report')),
  target_type text not null,
  target_id   uuid not null,
  created_at  timestamptz not null default now(),
  ack_by      uuid references auth.users (id) on delete set null,
  ack_at      timestamptz
);

/**
 * CS-FİLTRE ön eleme. Dönüş: pii (engellenir) · crisis (yayınlanmaz, alarm) · medical_name (incelemeye) ·
 * emergency (yayınlanır, istemci C10 uyarısı gösterir) · null.
 * ⚕️ Kriz ifadeleri ruh sağlığı uzmanına, ⚖️ doktor/hastane adı kuralı hukukçuya onaylatılmalı.
 */
create function public.community_screen(p_body text) returns text
language plpgsql immutable set search_path = '' as $$
declare b text := lower(p_body);
begin
  if b ~ '(\+?90[\s.-]?)?0?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}'
     or b ~ '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
     or b ~ '(^|\D)[1-9]\d{10}(\D|$)'
     or b ~ 'tr\s?\d{2}(\s?\d{4}){5}'
     or b ~ '(instagram\.com|t\.me/|wa\.me/|whatsapp)' then
    return 'pii';
  end if;
  if b ~ '(intihar|kendimi öldür|kendimi oldur|yaşamak istemiyorum|yasamak istemiyorum|ölmek istiyorum|olmek istiyorum|kendime zarar|canıma kıy|canima kiy|hayatıma son|suicide|kill myself|want to die|end my life|self[- ]?harm|hurt myself)' then
    return 'crisis';
  end if;
  if b ~ '(çok fazla kanama|durmayan kanama|bayıldım|bayiliyorum|bayılıyorum|şiddetli karın ağrısı|bebek hareket etmiyor|heavy bleeding|won''t stop bleeding|fainted|severe abdominal pain|baby not moving)' then
    return 'emergency';
  end if;
  if b ~ '(\mdr\.|\mop\.\s?dr|\mdoç\.|\mprof\.|hastanesi|hastane|kliniği|klinik|\mdoctor\M|hospital|clinic)' then
    return 'medical_name';
  end if;
  return null;
end $$;

/** Güven seviyesi (CS-SEVİYE): 0 misafir/kural yok · 1 yeni · 2 üye · 3 güvenilir · 9 ekip. */
create function public.community_level(p_uid uuid) returns smallint
language plpgsql stable security definer set search_path = '' as $$
declare m public.community_members;
begin
  if p_uid is null or not public.is_account(p_uid) then return 0; end if;
  if exists (select 1 from public.staff where user_id = p_uid and role in ('admin', 'expert', 'moderator')) then return 9; end if;
  select * into m from public.community_members where user_id = p_uid;
  if m.user_id is null then return 0; end if;
  if m.created_at <= now() - interval '30 days' and m.approved_count >= 20
     and not exists (select 1 from public.sanctions where user_id = p_uid and level >= 2 and created_at > now() - interval '90 days') then
    return 3;
  end if;
  if m.created_at <= now() - interval '48 hours' and m.approved_count >= 3 then return 2; end if;
  return 1;
end $$;

/** Ortak yazma kapısı. Başarısızlıkta {ok:false, code, http} döner. */
create function public.community_gate(p_uid uuid, p_kind text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  u   record;
  m   public.community_members;
  lvl smallint;
  n   int;
begin
  if p_uid is null then return jsonb_build_object('ok', false, 'code', 'auth', 'http', 401); end if;
  select is_anonymous, email, email_confirmed_at into u from auth.users where id = p_uid;
  if coalesce(u.is_anonymous, true) then return jsonb_build_object('ok', false, 'code', 'account_required', 'http', 401); end if;
  if u.email is not null and u.email_confirmed_at is null then return jsonb_build_object('ok', false, 'code', 'verify_email', 'http', 403); end if;
  select * into m from public.community_members where user_id = p_uid;
  lvl := public.community_level(p_uid);
  if lvl < 9 then
    if m.user_id is null then return jsonb_build_object('ok', false, 'code', 'rules', 'http', 428); end if;
    if m.banned then return jsonb_build_object('ok', false, 'code', 'banned', 'http', 423); end if;
    if m.muted_until > now() then return jsonb_build_object('ok', false, 'code', 'muted', 'http', 423, 'until', m.muted_until); end if;
  end if;
  if p_kind = 'post' then
    if lvl < 2 then return jsonb_build_object('ok', false, 'code', 'level', 'http', 403, 'level', lvl); end if;
    select count(*) into n from public.posts where author_id = p_uid and created_at > now() - interval '1 day';
    if n >= (case when lvl = 2 then 3 when lvl = 3 then 10 else 50 end) then
      return jsonb_build_object('ok', false, 'code', 'rate', 'http', 429);
    end if;
  else
    select count(*) into n from public.replies where author_id = p_uid and created_at > now() - interval '1 day';
    if n >= (case when lvl = 1 then 5 when lvl = 2 then 30 else 100 end) then
      return jsonb_build_object('ok', false, 'code', 'rate', 'http', 429);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'level', lvl, 'approved', coalesce(m.approved_count, 0));
end $$;

create function public.accept_community_rules(p_alias text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.is_account(v_uid) then
    return jsonb_build_object('ok', false, 'code', 'account_required');
  end if;
  if p_alias !~ '^[[:alnum:]_.]{3,20}$' then return jsonb_build_object('ok', false, 'code', 'alias_invalid'); end if;
  if public.community_screen(p_alias) = 'pii' then return jsonb_build_object('ok', false, 'code', 'alias_invalid'); end if;
  begin
    insert into public.community_members (user_id, alias) values (v_uid, p_alias)
    on conflict (user_id) do update set alias = excluded.alias;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'code', 'alias_taken');
  end;
  return jsonb_build_object('ok', true);
end $$;

create function public.my_community_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.community_members; s jsonb;
begin
  select * into m from public.community_members where user_id = v_uid;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') into s from (
    select id, level, reason, created_at, expires_at, appeal_status, seen_at
      from public.sanctions where user_id = v_uid and created_at > now() - interval '90 days'
  ) x;
  return jsonb_build_object(
    'account', public.is_account(v_uid),
    'email_verified', exists (select 1 from auth.users where id = v_uid and (email is null or email_confirmed_at is not null)),
    'level', public.community_level(v_uid),
    'alias', m.alias,
    'rules_accepted', m.user_id is not null,
    'approved_count', coalesce(m.approved_count, 0),
    'muted_until', m.muted_until,
    'banned', coalesce(m.banned, false),
    'sanctions', s
  );
end $$;

create function public.create_post(p_group uuid, p_body text, p_anonymous boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_gate   jsonb;
  v_screen text;
  v_status public.post_status;
  v_id     uuid;
  g        public.community_groups;
  v_body   text := btrim(coalesce(p_body, ''));
begin
  v_gate := public.community_gate(v_uid, 'post');
  if not (v_gate->>'ok')::boolean then return v_gate; end if;
  select * into g from public.community_groups where id = p_group and active;
  if g.id is null then return jsonb_build_object('ok', false, 'code', 'group', 'http', 404); end if;
  if char_length(v_body) < 10 then return jsonb_build_object('ok', false, 'code', 'too_short', 'http', 422); end if;
  if char_length(v_body) > 2000 then return jsonb_build_object('ok', false, 'code', 'too_long', 'http', 422); end if;

  v_screen := public.community_screen(v_body);
  if v_screen = 'pii' then return jsonb_build_object('ok', false, 'code', 'pii', 'http', 422); end if;
  v_status := case
    when v_screen = 'crisis' then 'crisis_hold'
    when v_screen = 'medical_name' then 'pending'
    when (v_gate->>'approved')::int < 3 and (v_gate->>'level')::int < 9 then 'pending'
    else 'published' end;

  insert into public.posts (group_id, author_id, anonymous, body, status, review_reason)
  values (g.id, v_uid, p_anonymous or g.sensitive, v_body, v_status,
          case when v_status <> 'published' then coalesce(v_screen, 'new_member') end)
  returning id into v_id;

  if v_status = 'crisis_hold' then
    insert into public.moderation_alerts (kind, target_type, target_id) values ('crisis', 'post', v_id);
  elsif v_status = 'published' then
    update public.community_members set approved_count = approved_count + 1 where user_id = v_uid;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', v_status, 'code', v_screen,
    'http', case when v_status = 'published' then 201 else 202 end);
end $$;

create function public.create_reply(p_post uuid, p_body text, p_anonymous boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_gate   jsonb;
  v_screen text;
  v_status public.post_status;
  v_id     uuid;
  v_body   text := btrim(coalesce(p_body, ''));
  v_sensitive boolean;
begin
  v_gate := public.community_gate(v_uid, 'reply');
  if not (v_gate->>'ok')::boolean then return v_gate; end if;
  select g.sensitive into v_sensitive from public.posts p join public.community_groups g on g.id = p.group_id
   where p.id = p_post and p.status = 'published' and p.deleted_at is null;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found', 'http', 404); end if;
  if char_length(v_body) < 2 then return jsonb_build_object('ok', false, 'code', 'too_short', 'http', 422); end if;
  if char_length(v_body) > 1000 then return jsonb_build_object('ok', false, 'code', 'too_long', 'http', 422); end if;

  v_screen := public.community_screen(v_body);
  if v_screen = 'pii' then return jsonb_build_object('ok', false, 'code', 'pii', 'http', 422); end if;
  v_status := case
    when v_screen = 'crisis' then 'crisis_hold'
    when v_screen = 'medical_name' then 'pending'
    when (v_gate->>'approved')::int < 3 and (v_gate->>'level')::int < 9 then 'pending'
    else 'published' end;

  insert into public.replies (post_id, author_id, anonymous, body, status, review_reason)
  values (p_post, v_uid, p_anonymous or v_sensitive, v_body, v_status,
          case when v_status <> 'published' then coalesce(v_screen, 'new_member') end)
  returning id into v_id;

  if v_status = 'crisis_hold' then
    insert into public.moderation_alerts (kind, target_type, target_id) values ('crisis', 'reply', v_id);
  elsif v_status = 'published' then
    update public.community_members set approved_count = approved_count + 1 where user_id = v_uid;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', v_status, 'code', v_screen,
    'http', case when v_status = 'published' then 201 else 202 end);
end $$;

-- Sayaçlar
create function public.replies_counter() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_post uuid := coalesce(new.post_id, old.post_id);
begin
  update public.posts set reply_count = (
    select count(*) from public.replies where post_id = v_post and status = 'published' and deleted_at is null
  ) where id = v_post;
  return null;
end $$;
create trigger replies_count after insert or update of status, deleted_at or delete on public.replies
  for each row execute function public.replies_counter();

create function public.toggle_like(p_post uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_liked boolean;
begin
  if not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  if not exists (select 1 from public.posts where id = p_post and status = 'published' and deleted_at is null) then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;
  delete from public.post_likes where post_id = p_post and user_id = v_uid;
  if not found then
    insert into public.post_likes (post_id, user_id) values (p_post, v_uid);
    v_liked := true;
  else
    v_liked := false;
  end if;
  update public.posts set like_count = (select count(*) from public.post_likes where post_id = p_post) where id = p_post;
  return jsonb_build_object('ok', true, 'liked', v_liked);
end $$;

/** Yazar görünümü: anonimse takma ad gizlenir. */
create function public.author_json(p_author uuid, p_anonymous boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when p_author is null then null
    when p_anonymous then jsonb_build_object('anonymous', true)
    else (select jsonb_build_object(
            'anonymous', false,
            'alias', coalesce(m.alias, s.display_name),
            'avatar', p.avatar,
            'role', s.role,
            'title', s.title)
          from (select p_author as id) x
          left join public.community_members m on m.user_id = x.id
          left join public.profiles p on p.id = x.id
          left join public.staff s on s.user_id = x.id)
  end
$$;

/** C1 akış: herkes okur (misafir dahil). Kendi bekleyen gönderilerini de görür. */
create function public.get_feed(p_group uuid default null, p_before timestamptz default null, p_limit int default 20)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(row order by (row->>'created_at')::timestamptz desc), '[]') from (
    select jsonb_build_object(
      'id', p.id, 'group_id', p.group_id, 'body', p.body, 'status', p.status, 'created_at', p.created_at,
      'reply_count', p.reply_count, 'like_count', p.like_count,
      'author', public.author_json(p.author_id, p.anonymous),
      'mine', p.author_id = auth.uid(),
      'liked', exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid())
    ) as row
    from public.posts p
    where (p_group is null or p.group_id = p_group)
      and p.deleted_at is null
      and (p.status = 'published' or (p.author_id = auth.uid() and p.status in ('pending', 'held')))
      and (p_before is null or p.created_at < p_before)
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 50)
  ) t
$$;

/** C2 gönderi + yanıtlar. Silinmiş ama yanıtı olan gönderi "Bu gönderi silindi" olarak döner (PO Kararı 1). */
create function public.get_post(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.posts; v_uid uuid := auth.uid();
begin
  select * into p from public.posts where id = p_id;
  if p.id is null then return null; end if;
  if p.status <> 'published' and p.author_id is distinct from v_uid and p.deleted_at is null then return null; end if;
  return jsonb_build_object(
    'id', p.id, 'group_id', p.group_id, 'status', p.status, 'created_at', p.created_at,
    'deleted', p.deleted_at is not null,
    'body', case when p.deleted_at is null then p.body end,
    'author', case when p.deleted_at is null then public.author_json(p.author_id, p.anonymous) end,
    'like_count', p.like_count, 'reply_count', p.reply_count,
    'mine', p.author_id = v_uid,
    'liked', exists (select 1 from public.post_likes l where l.post_id = p.id and l.user_id = v_uid),
    'replies', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id, 'body', r.body, 'status', r.status, 'created_at', r.created_at,
        'author', public.author_json(r.author_id, r.anonymous), 'mine', r.author_id = v_uid
      ) order by r.created_at)
      from public.replies r
      where r.post_id = p.id and r.deleted_at is null
        and (r.status = 'published' or (r.author_id = v_uid and r.status in ('pending', 'held')))
    ), '[]')
  );
end $$;

create function public.delete_my_content(p_type text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if p_type = 'reply' then
    update public.replies set deleted_at = now(), body = '' where id = p_id and author_id = v_uid;
  elsif p_type = 'post' then
    if exists (select 1 from public.replies where post_id = p_id and author_id is distinct from v_uid and deleted_at is null) then
      update public.posts set deleted_at = now(), body = '' where id = p_id and author_id = v_uid;
    else
      delete from public.posts where id = p_id and author_id = v_uid;
    end if;
  end if;
end $$;

/** C8 şikâyet. 3 açık şikâyette içerik otomatik incelemeye alınır; kendine zarar şikâyeti alarm üretir. */
create function public.report_content(p_type text, p_id uuid, p_reason text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); n int;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'code', 'auth'); end if;
  insert into public.reports (target_type, target_id, reporter_id, reason, note)
  values (p_type, p_id, v_uid, p_reason, nullif(btrim(p_note), ''))
  on conflict (target_type, target_id, reporter_id) do nothing;
  select count(*) into n from public.reports where target_type = p_type and target_id = p_id and status = 'open';
  if p_reason = 'self_harm' and not exists (
    select 1 from public.moderation_alerts where target_type = p_type and target_id = p_id and kind = 'crisis' and ack_at is null) then
    insert into public.moderation_alerts (kind, target_type, target_id) values ('crisis', p_type, p_id);
  end if;
  if n >= 3 then
    if p_type = 'post' then update public.posts set status = 'held', review_reason = 'reports' where id = p_id and status = 'published';
    else update public.replies set status = 'held', review_reason = 'reports' where id = p_id and status = 'published'; end if;
    if found then insert into public.moderation_alerts (kind, target_type, target_id) values ('mass_report', p_type, p_id); end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.submit_appeal(p_sanction uuid, p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.sanctions set appeal = btrim(p_text), appeal_status = 'pending', appeal_at = now()
   where id = p_sanction and user_id = auth.uid() and appeal_status = 'none';
  return jsonb_build_object('ok', found);
end $$;

create function public.mark_sanctions_seen() returns void
language sql security definer set search_path = '' as $$
  update public.sanctions set seen_at = now() where user_id = auth.uid() and seen_at is null
$$;

-- Moderasyon (panel) --
create function public.mod_decide(p_type text, p_id uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_author uuid; v_prev public.post_status;
begin
  if not public.has_role('moderator') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_decision not in ('approve', 'remove') then raise exception 'bad decision'; end if;
  if p_type = 'post' then
    select author_id, status into v_author, v_prev from public.posts where id = p_id for update;
    update public.posts set status = case when p_decision = 'approve' then 'published' else 'removed' end::public.post_status,
                            review_reason = coalesce(p_note, review_reason) where id = p_id;
  else
    select author_id, status into v_author, v_prev from public.replies where id = p_id for update;
    update public.replies set status = case when p_decision = 'approve' then 'published' else 'removed' end::public.post_status,
                              review_reason = coalesce(p_note, review_reason) where id = p_id;
  end if;
  if p_decision = 'approve' and v_prev <> 'published' and v_author is not null then
    update public.community_members set approved_count = approved_count + 1 where user_id = v_author;
  end if;
  update public.reports set status = case when p_decision = 'remove' then 'resolved' else 'dismissed' end,
         resolved_by = auth.uid(), resolved_at = now()
   where target_type = p_type and target_id = p_id and status = 'open';
  update public.moderation_alerts set ack_by = auth.uid(), ack_at = now()
   where target_type = p_type and target_id = p_id and ack_at is null;
end $$;

/** Yaptırım merdiveni: 1 uyarı → 2 24 sa → 3 7 gün → 4 kalıcı. */
create function public.mod_sanction(p_user uuid, p_level int, p_reason text, p_type text default null, p_target uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_exp timestamptz;
begin
  if not public.has_role('moderator') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_level not between 1 and 4 then raise exception 'bad level'; end if;
  v_exp := case p_level when 2 then now() + interval '24 hours' when 3 then now() + interval '7 days' end;
  insert into public.sanctions (user_id, level, reason, target_type, target_id, created_by, expires_at)
  values (p_user, p_level, p_reason, p_type, p_target, auth.uid(), v_exp) returning id into v_id;
  insert into public.community_members (user_id, alias) values (p_user, 'user_' || substr(replace(p_user::text, '-', ''), 1, 10))
  on conflict (user_id) do nothing;
  update public.community_members set
    muted_until = case when p_level in (2, 3) then greatest(coalesce(muted_until, now()), v_exp) else muted_until end,
    banned = banned or p_level = 4
  where user_id = p_user;
  return v_id;
end $$;

create function public.mod_resolve_appeal(p_sanction uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.sanctions;
begin
  if not public.has_role('moderator') then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.sanctions set appeal_status = case when p_accept then 'accepted' else 'rejected' end
   where id = p_sanction and appeal_status = 'pending' returning * into s;
  if p_accept and s.id is not null then
    update public.community_members set
      muted_until = case when s.level in (2, 3) then null else muted_until end,
      banned = case when s.level = 4 then false else banned end
    where user_id = s.user_id;
  end if;
end $$;

create function public.mod_ack_alert(p_alert uuid) returns void
language sql security definer set search_path = '' as $$
  update public.moderation_alerts set ack_by = auth.uid(), ack_at = now()
   where id = p_alert and public.has_role('moderator')
$$;

alter table public.community_groups  enable row level security;
alter table public.community_members enable row level security;
alter table public.posts             enable row level security;
alter table public.replies           enable row level security;
alter table public.post_likes        enable row level security;
alter table public.reports           enable row level security;
alter table public.sanctions         enable row level security;
alter table public.moderation_alerts enable row level security;

create policy "groups: herkes okur" on public.community_groups for select to anon, authenticated using (active or public.has_role('moderator'));
create policy "groups: admin yönetir" on public.community_groups for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "members: moderatör okur" on public.community_members for select to authenticated using (public.has_role('moderator'));
create policy "posts: moderatör okur" on public.posts for select to authenticated using (public.has_role('moderator'));
create policy "replies: moderatör okur" on public.replies for select to authenticated using (public.has_role('moderator'));
create policy "reports: moderatör okur" on public.reports for select to authenticated using (public.has_role('moderator'));
create policy "sanctions: moderatör okur" on public.sanctions for select to authenticated using (public.has_role('moderator'));
create policy "alerts: moderatör okur" on public.moderation_alerts for select to authenticated using (public.has_role('moderator'));

grant select on public.community_groups to anon, authenticated;
grant insert, update, delete on public.community_groups to authenticated;
grant select on public.community_members, public.posts, public.replies, public.reports, public.sanctions, public.moderation_alerts to authenticated;
revoke all on public.community_members, public.posts, public.replies, public.post_likes, public.reports, public.sanctions, public.moderation_alerts from anon;

-- 5. Luna (Figma 16, 18, 21, 22) -----------------------------------------------------------
create table public.luna_messages (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  safety     boolean not null default false,
  created_at timestamptz not null default now()
);
create index luna_messages_user_idx on public.luna_messages (user_id, id desc);

create table public.luna_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  used    smallint not null default 0,
  bonus   smallint not null default 0,
  primary key (user_id, day)
);

create table public.luna_prompts (
  id      uuid primary key default gen_random_uuid(),
  locale  text not null check (locale in ('tr', 'en')),
  modes   public.tracking_mode[] not null default '{cycle,ttc,pregnancy,perimenopause}',
  text    text not null check (char_length(text) between 3 and 120),
  sort    smallint not null default 0,
  active  boolean not null default true
);
insert into public.luna_prompts (locale, modes, text, sort) values
  ('tr', '{cycle,ttc}', 'Reglim neden gecikmiş olabilir?', 1),
  ('tr', '{cycle,ttc}', 'PMS belirtilerimi nasıl hafifletebilirim?', 2),
  ('tr', '{ttc}', 'Doğurgan pencerem ne zaman?', 3),
  ('tr', '{pregnancy}', 'Bu hafta bebeğimde neler oluyor?', 4),
  ('tr', '{perimenopause}', 'Sıcak basmalarıyla nasıl baş ederim?', 5),
  ('en', '{cycle,ttc}', 'Why might my period be late?', 1),
  ('en', '{cycle,ttc}', 'How can I ease my PMS symptoms?', 2),
  ('en', '{ttc}', 'When is my fertile window?', 3),
  ('en', '{pregnancy}', 'What is happening with my baby this week?', 4),
  ('en', '{perimenopause}', 'How do I cope with hot flashes?', 5);

/** Bugünün Luna hakkı (00:00 yerel saat yerine Europe/Istanbul günü; PO Kararı 2). */
create function public.luna_day() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Istanbul')::date $$;

-- 6. PRO hakları (Figma 24) ----------------------------------------------------------------
create table public.entitlements (
  user_id     uuid not null references auth.users (id) on delete cascade,
  source      text not null check (source in ('revenuecat', 'grant')),
  product     text,
  expires_at  timestamptz,
  updated_at  timestamptz not null default now(),
  primary key (user_id, source)
);

-- 7. Partner (Figma: tek abonelik iki kişi, çift atkı) --------------------------------------
create table public.partner_links (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  partner_id     uuid not null unique references auth.users (id) on delete cascade,
  share_cycle    boolean not null default true,
  share_mood     boolean not null default false,
  share_symptoms boolean not null default false,
  created_at     timestamptz not null default now(),
  check (user_id <> partner_id)
);

create table public.partner_invites (
  code       text primary key,
  inviter_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '24 hours'
);

create function public.is_pro(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.entitlements e
     where (e.user_id = p_uid or e.user_id = (select partner_id from public.partner_links where user_id = p_uid))
       and (e.expires_at is null or e.expires_at > now())
  )
$$;

create function public.my_entitlements() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pro', public.is_pro(auth.uid()),
    'own', exists (select 1 from public.entitlements where user_id = auth.uid() and (expires_at is null or expires_at > now())),
    'expires_at', (select max(expires_at) from public.entitlements where user_id = auth.uid()),
    'partner', exists (select 1 from public.partner_links where user_id = auth.uid())
  )
$$;

create function public.luna_quota() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  cfg   jsonb := (select value from public.app_settings where key = 'luna_limits');
  u     public.luna_usage;
  v_pro boolean := public.is_pro(v_uid);
begin
  select * into u from public.luna_usage where user_id = v_uid and day = public.luna_day();
  return jsonb_build_object(
    'pro', v_pro,
    'limit', case when v_pro then null else (cfg->>'free_per_day')::int + coalesce(u.bonus, 0) end,
    'used', coalesce(u.used, 0),
    'bonus_available', not v_pro and coalesce(u.bonus, 0) < (cfg->>'video_bonus_per_day')::int,
    'max_chars', case when v_pro then 2000 else (cfg->>'max_chars')::int end
  );
end $$;

/** Ödüllü video (+1 soru, günde 1). */
create function public.luna_claim_bonus() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); cap int := (select (value->>'video_bonus_per_day')::int from public.app_settings where key = 'luna_limits');
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  insert into public.luna_usage (user_id, day, bonus) values (v_uid, public.luna_day(), 1)
  on conflict (user_id, day) do update set bonus = public.luna_usage.bonus + 1 where public.luna_usage.bonus < cap;
  return public.luna_quota();
end $$;

/** Edge Function (service role) çağırır: hak varsa 1 düşer. */
create function public.luna_consume(p_uid uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare cfg jsonb := (select value from public.app_settings where key = 'luna_limits'); ok boolean;
begin
  if public.is_pro(p_uid) then
    insert into public.luna_usage (user_id, day, used) values (p_uid, public.luna_day(), 1)
    on conflict (user_id, day) do update set used = public.luna_usage.used + 1;
    return true;
  end if;
  insert into public.luna_usage (user_id, day, used) values (p_uid, public.luna_day(), 0) on conflict do nothing;
  update public.luna_usage set used = used + 1
   where user_id = p_uid and day = public.luna_day() and used < (cfg->>'free_per_day')::int + bonus;
  ok := found;
  return ok;
end $$;

create function public.create_partner_invite() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_code text;
begin
  if not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  if exists (select 1 from public.partner_links where user_id = v_uid) then return jsonb_build_object('ok', false, 'code', 'already_linked'); end if;
  delete from public.partner_invites where inviter_id = v_uid or expires_at < now();
  loop
    -- 32 harfli alfabe (0/O, 1/I yok); uuid baytlarından eşit dağılımlı seçim.
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 32, 1), '')
      into v_code from (select uuid_send(gen_random_uuid()) as b) x, generate_series(0, 5) i;
    exit when not exists (select 1 from public.partner_invites where code = v_code);
  end loop;
  insert into public.partner_invites (code, inviter_id) values (v_code, v_uid);
  return jsonb_build_object('ok', true, 'code', v_code, 'expires_at', now() + interval '24 hours');
end $$;

create function public.accept_partner_invite(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_inviter uuid;
begin
  if not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  delete from public.partner_invites where code = upper(btrim(p_code)) and expires_at > now() returning inviter_id into v_inviter;
  if v_inviter is null then return jsonb_build_object('ok', false, 'code', 'invalid_or_expired'); end if;
  if v_inviter = v_uid then return jsonb_build_object('ok', false, 'code', 'self'); end if;
  if exists (select 1 from public.partner_links where user_id in (v_uid, v_inviter)) then
    return jsonb_build_object('ok', false, 'code', 'already_linked');
  end if;
  insert into public.partner_links (user_id, partner_id) values (v_uid, v_inviter), (v_inviter, v_uid);
  return jsonb_build_object('ok', true);
end $$;

create function public.unlink_partner() returns void
language sql security definer set search_path = '' as $$
  delete from public.partner_links
   where user_id = auth.uid() or partner_id = auth.uid()
$$;

create function public.set_partner_share(p_cycle boolean, p_mood boolean, p_symptoms boolean) returns void
language sql security definer set search_path = '' as $$
  update public.partner_links set share_cycle = p_cycle, share_mood = p_mood, share_symptoms = p_symptoms
   where user_id = auth.uid()
$$;

/** Partnerin paylaşmayı seçtiği veriler (paylaşım ayarı veri sahibinin satırından okunur). */
create function public.partner_snapshot() returns jsonb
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
         where (theirs.share_mood and k like 'mood.%') or (theirs.share_symptoms and k not like 'mood.%' and k not like 'sex.%')
      )) order by l.log_date desc)
      from public.daily_logs l where l.user_id = mine.partner_id and l.log_date > current_date - 3), '[]') end
  );
end $$;

-- 8. Gebelik / perimenopoz araçları + randevular -------------------------------------------
create table public.appointments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  starts_at  timestamptz not null,
  title      text not null check (char_length(title) between 1 and 80),
  place      text check (char_length(place) <= 120),
  note       text check (char_length(note) <= 500),
  remind_min smallint not null default 60 check (remind_min between 0 and 2880),
  created_at timestamptz not null default now()
);
create table public.kick_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  ended_at   timestamptz,
  kicks      smallint not null default 0 check (kicks between 0 and 500)
);
create table public.contractions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  ended_at   timestamptz check (ended_at is null or ended_at >= started_at)
);
create table public.peri_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  kind         text not null check (kind in ('hot_flash', 'night_sweat')),
  at           timestamptz not null,
  intensity    smallint not null default 2 check (intensity between 1 and 3),
  duration_sec int check (duration_sec between 1 and 7200),
  trigger_tag  text check (char_length(trigger_tag) <= 30)
);
create table public.user_badges (
  user_id   uuid not null references auth.users (id) on delete cascade,
  badge     text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge)
);
create index appointments_user_idx on public.appointments (user_id, starts_at);
create index kick_sessions_user_idx on public.kick_sessions (user_id, started_at desc);
create index contractions_user_idx on public.contractions (user_id, started_at desc);
create index peri_events_user_idx on public.peri_events (user_id, at desc);

do $$
declare t text;
begin
  foreach t in array array['appointments', 'kick_sessions', 'contractions', 'peri_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s: sahibi yönetir" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t, t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

alter table public.user_badges enable row level security;
create policy "badges: sahibi okur" on public.user_badges for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.user_badges to authenticated;

alter table public.luna_messages enable row level security;
alter table public.luna_usage enable row level security;
alter table public.luna_prompts enable row level security;
alter table public.entitlements enable row level security;
alter table public.partner_links enable row level security;
alter table public.partner_invites enable row level security;
create policy "luna_messages: sahibi okur" on public.luna_messages for select to authenticated using ((select auth.uid()) = user_id);
create policy "luna_messages: sahibi siler" on public.luna_messages for delete to authenticated using ((select auth.uid()) = user_id);
create policy "luna_usage: sahibi okur" on public.luna_usage for select to authenticated using ((select auth.uid()) = user_id);
create policy "luna_prompts: herkes okur" on public.luna_prompts for select to anon, authenticated using (active or public.has_role('editor'));
create policy "luna_prompts: editör yönetir" on public.luna_prompts for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
create policy "entitlements: sahibi okur" on public.entitlements for select to authenticated using ((select auth.uid()) = user_id);
create policy "entitlements: admin yönetir" on public.entitlements for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin') and source = 'grant');
create policy "partner_links: sahibi okur" on public.partner_links for select to authenticated using ((select auth.uid()) = user_id);
grant select, delete on public.luna_messages to authenticated;
grant select on public.luna_usage, public.partner_links to authenticated;
grant select on public.luna_prompts to anon, authenticated;
grant insert, update, delete on public.luna_prompts to authenticated;
grant select, insert, update, delete on public.entitlements to authenticated;
revoke all on public.luna_messages, public.luna_usage, public.entitlements, public.partner_links, public.partner_invites, public.user_badges from anon;
revoke all on public.partner_invites from authenticated;

/** LW ödülleri: sunucu tarafında hesaplanır, istemci yalnızca "kontrol et" der. */
create function public.check_badges() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_days int;
  v_streak int := 0;
  d date := current_date;
  v_new text[] := '{}';
  b text;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  select count(*) into v_days from public.daily_logs where user_id = v_uid;
  while exists (select 1 from public.daily_logs where user_id = v_uid and log_date = d) loop
    v_streak := v_streak + 1; d := d - 1;
  end loop;
  foreach b in array array[
    case when v_days >= 1 then 'first_log' end,
    case when v_streak >= 3 then 'streak_3' end,
    case when v_streak >= 7 then 'streak_7' end,
    case when v_days >= 30 then 'logs_30' end,
    case when (select count(*) from public.cycles where user_id = v_uid) >= 3 then 'cycles_3' end,
    case when exists (select 1 from public.partner_links where user_id = v_uid) then 'partner' end
  ] loop
    if b is not null then
      insert into public.user_badges (user_id, badge) values (v_uid, b) on conflict do nothing;
      if found then v_new := v_new || b; end if;
    end if;
  end loop;
  return jsonb_build_object('new', to_jsonb(v_new), 'streak', v_streak, 'days', v_days);
end $$;

-- 9. Hesap silme (PO Kararı 1) + birleştirme ------------------------------------------------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  -- Başkalarının yanıtladığı gönderi "Bu gönderi silindi" olarak kalır; geri kalan her şey silinir.
  update public.posts p set body = '', deleted_at = now(), author_id = null
   where p.author_id = v_uid
     and exists (select 1 from public.replies r where r.post_id = p.id and r.author_id is distinct from v_uid and r.deleted_at is null);
  delete from public.posts where author_id = v_uid;
  delete from public.replies where author_id = v_uid;
  delete from public.partner_links where partner_id = v_uid;
  delete from auth.users where id = v_uid;
end $$;

/** Anonim → hesap birleştirmede yeni tabloların taşınması. */
create function public.merge_user_extras(p_from uuid, p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.appointments  set user_id = p_to where user_id = p_from;
  update public.kick_sessions set user_id = p_to where user_id = p_from;
  update public.contractions  set user_id = p_to where user_id = p_from;
  update public.peri_events   set user_id = p_to where user_id = p_from;
  update public.luna_messages set user_id = p_to where user_id = p_from;
  insert into public.user_badges (user_id, badge, earned_at)
  select p_to, badge, earned_at from public.user_badges where user_id = p_from on conflict do nothing;
  insert into public.story_views (user_id, story_id, viewed_at)
  select p_to, story_id, viewed_at from public.story_views where user_id = p_from on conflict do nothing;
end $$;
revoke all on function public.merge_user_extras(uuid, uuid) from public, anon, authenticated;

create or replace function public.claim_merge_token(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_target uuid := auth.uid();
  v_anon   uuid;
  v_logs   int;
  v_cycles int;
begin
  if v_target is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from public.merge_tokens
   where token = p_token and expires_at > now()
   returning anon_user_id into v_anon;

  if v_anon is null then
    return jsonb_build_object('merged', false, 'reason', 'invalid_or_expired');
  end if;
  if v_anon = v_target or not exists (select 1 from auth.users where id = v_anon and is_anonymous) then
    return jsonb_build_object('merged', false, 'reason', 'not_anonymous_source');
  end if;

  insert into public.daily_logs (user_id, log_date, flow, entries, bbt, weight, water, intermenstrual, note, created_at)
  select v_target, log_date, flow, entries, bbt, weight, water, intermenstrual, note, created_at
    from public.daily_logs where user_id = v_anon
  on conflict (user_id, log_date) do nothing;
  get diagnostics v_logs = row_count;

  insert into public.cycles (user_id, start_date, end_date, created_at)
  select v_target, start_date, end_date, created_at
    from public.cycles where user_id = v_anon
  on conflict (user_id, start_date) do nothing;
  get diagnostics v_cycles = row_count;

  update public.profiles t set
    display_name            = coalesce(t.display_name, a.display_name),
    birth_year              = coalesce(t.birth_year, a.birth_year),
    avg_cycle_length        = coalesce(t.avg_cycle_length, a.avg_cycle_length),
    avg_period_length       = coalesce(t.avg_period_length, a.avg_period_length),
    onboarding_completed_at = coalesce(t.onboarding_completed_at, a.onboarding_completed_at),
    regularity              = coalesce(t.regularity, a.regularity),
    pregnancy_lmp           = coalesce(t.pregnancy_lmp, a.pregnancy_lmp),
    peri_last_period        = coalesce(t.peri_last_period, a.peri_last_period),
    avatar                  = coalesce(t.avatar, a.avatar),
    favorite_symptoms       = case when cardinality(t.favorite_symptoms) = 0 then a.favorite_symptoms else t.favorite_symptoms end
  from public.profiles a
  where t.id = v_target and a.id = v_anon;

  perform public.merge_user_extras(v_anon, v_target);

  delete from auth.users where id = v_anon;

  return jsonb_build_object('merged', true, 'daily_logs', v_logs, 'cycles', v_cycles);
end $$;

-- 10. Fonksiyon yetkileri --------------------------------------------------------------------
do $$
declare f text;
begin
  -- Varsayılan: hiçbir yeni fonksiyon public/anon'a açık değil.
  foreach f in array array[
    'public.is_account(uuid)', 'public.has_role(public.staff_role[])', 'public.my_staff()', 'public.claim_first_admin(text)',
    'public.admin_set_staff(text, public.staff_role, text, text)', 'public.admin_remove_staff(uuid)',
    'public.community_level(uuid)', 'public.community_gate(uuid, text)', 'public.accept_community_rules(text)',
    'public.my_community_status()', 'public.create_post(uuid, text, boolean)', 'public.create_reply(uuid, text, boolean)',
    'public.toggle_like(uuid)', 'public.author_json(uuid, boolean)', 'public.get_feed(uuid, timestamptz, int)', 'public.get_post(uuid)',
    'public.delete_my_content(text, uuid)', 'public.report_content(text, uuid, text, text)', 'public.submit_appeal(uuid, text)',
    'public.mark_sanctions_seen()', 'public.mod_decide(text, uuid, text, text)', 'public.mod_sanction(uuid, int, text, text, uuid)',
    'public.mod_resolve_appeal(uuid, boolean)', 'public.mod_ack_alert(uuid)', 'public.is_pro(uuid)', 'public.my_entitlements()',
    'public.luna_quota()', 'public.luna_claim_bonus()', 'public.luna_consume(uuid)', 'public.create_partner_invite()',
    'public.accept_partner_invite(text)', 'public.unlink_partner()', 'public.set_partner_share(boolean, boolean, boolean)',
    'public.partner_snapshot()', 'public.check_badges()', 'public.content_guard()', 'public.replies_counter()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
  end loop;
end $$;

grant execute on function
  public.has_role(public.staff_role[]), public.my_staff(), public.claim_first_admin(text),
  public.admin_set_staff(text, public.staff_role, text, text), public.admin_remove_staff(uuid),
  public.accept_community_rules(text), public.my_community_status(), public.create_post(uuid, text, boolean),
  public.create_reply(uuid, text, boolean), public.toggle_like(uuid), public.get_feed(uuid, timestamptz, int), public.get_post(uuid),
  public.delete_my_content(text, uuid), public.report_content(text, uuid, text, text), public.submit_appeal(uuid, text),
  public.mark_sanctions_seen(), public.mod_decide(text, uuid, text, text), public.mod_sanction(uuid, int, text, text, uuid),
  public.mod_resolve_appeal(uuid, boolean), public.mod_ack_alert(uuid), public.my_entitlements(), public.luna_quota(),
  public.luna_claim_bonus(), public.create_partner_invite(), public.accept_partner_invite(text), public.unlink_partner(),
  public.set_partner_share(boolean, boolean, boolean), public.partner_snapshot(), public.check_badges()
to authenticated;
-- Topluluk okuma misafire açık (CS: okuma herkese açık). has_role anon politikalarında değerlendirilir (false döner).
grant execute on function public.get_feed(uuid, timestamptz, int), public.get_post(uuid), public.has_role(public.staff_role[]) to anon;
-- luna_consume, is_pro, community_* yardımcıları yalnızca sunucu / diğer definer fonksiyonlar içindir.
grant execute on function public.luna_consume(uuid) to service_role;

/** Model hatasında düşülen Luna hakkı iade edilir (Edge Function). */
create function public.luna_refund(p_uid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.luna_usage set used = greatest(used - 1, 0) where user_id = p_uid and day = public.luna_day()
$$;
revoke all on function public.luna_refund(uuid) from public, anon, authenticated;
grant execute on function public.luna_refund(uuid) to service_role;

-- 11. Panel yardımcıları ----------------------------------------------------------------------
/** Admin: e-postaya süreli PRO ver (gün = null → süresiz); 0 gün → hakkı kaldırır. */
create function public.admin_grant_pro(p_email text, p_days int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  if not public.has_role('admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email)) and not coalesce(is_anonymous, false);
  if v_uid is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if p_days = 0 then
    delete from public.entitlements where user_id = v_uid and source = 'grant';
  else
    insert into public.entitlements (user_id, source, product, expires_at)
    values (v_uid, 'grant', 'panel', case when p_days is null then null else now() + make_interval(days => p_days) end)
    on conflict (user_id, source) do update set expires_at = excluded.expires_at, updated_at = now();
  end if;
  return jsonb_build_object('ok', true);
end $$;

/** Panel özeti (yalnızca sayılar; kişisel veri yok). */
create function public.admin_stats() returns jsonb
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
    'published', (select count(*) from public.articles where status = 'published')
  );
end $$;

/** Moderasyon kuyruğu: içerik + yazar takma adı + açık şikâyet sayısı. */
create function public.mod_queue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_role('moderator') then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x order by (x->>'priority')::int, x->>'created_at') from (
    select jsonb_build_object('type', 'post', 'id', p.id, 'body', p.body, 'status', p.status, 'reason', p.review_reason,
      'created_at', p.created_at, 'author_id', p.author_id, 'alias', m.alias, 'level', public.community_level(p.author_id),
      'group', g.slug, 'reports', (select count(*) from public.reports r where r.target_type = 'post' and r.target_id = p.id and r.status = 'open'),
      'priority', case p.status when 'crisis_hold' then 0 when 'held' then 1 else 2 end) x
    from public.posts p join public.community_groups g on g.id = p.group_id
    left join public.community_members m on m.user_id = p.author_id
    where p.status in ('pending', 'held', 'crisis_hold') and p.deleted_at is null
    union all
    select jsonb_build_object('type', 'reply', 'id', r.id, 'body', r.body, 'status', r.status, 'reason', r.review_reason,
      'created_at', r.created_at, 'author_id', r.author_id, 'alias', m.alias, 'level', public.community_level(r.author_id),
      'post_id', r.post_id, 'reports', (select count(*) from public.reports x where x.target_type = 'reply' and x.target_id = r.id and x.status = 'open'),
      'priority', case r.status when 'crisis_hold' then 0 when 'held' then 1 else 2 end)
    from public.replies r left join public.community_members m on m.user_id = r.author_id
    where r.status in ('pending', 'held', 'crisis_hold') and r.deleted_at is null
    union all
    -- Yayında olup şikâyet alan içerik
    select jsonb_build_object('type', 'post', 'id', p.id, 'body', p.body, 'status', p.status, 'reason', 'reports',
      'created_at', p.created_at, 'author_id', p.author_id, 'alias', m.alias, 'level', public.community_level(p.author_id),
      'reports', count(rp.id), 'priority', 3)
    from public.posts p join public.reports rp on rp.target_type = 'post' and rp.target_id = p.id and rp.status = 'open'
    left join public.community_members m on m.user_id = p.author_id
    where p.status = 'published' group by p.id, m.alias
  ) t), '[]');
end $$;

revoke all on function public.admin_grant_pro(text, int), public.admin_stats(), public.mod_queue() from public, anon;
grant execute on function public.admin_grant_pro(text, int), public.admin_stats(), public.mod_queue() to authenticated;
