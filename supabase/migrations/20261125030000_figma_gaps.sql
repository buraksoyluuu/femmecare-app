-- Figma eksikleri (25 Kasım 2026):
--   C4/C5/C12/CS9 gruplar: üyelik, keşfet, grup detayı, son etkinlik, grup önerisi, hassas grup onayı
--   LB2 makale kütüphanesi: kaydettiklerim / okuduklarım
--   NT3/NT5 bildirim tercihleri: gizli mod + kategori bazlı kapatma

-- 1. Gruplar ---------------------------------------------------------------------------------
alter table public.community_groups
  add column description_tr text,
  add column description_en text;

update public.community_groups set
  description_tr = case slug
    when 'cycle' then 'Regl, döngü ve belirtiler üzerine deneyim paylaşımı.'
    when 'ttc' then 'Gebe kalmaya çalışanların birbirine destek olduğu alan.'
    when 'pregnancy' then 'Hafta hafta gebelik deneyimleri ve sorular.'
    when 'peri' then 'Perimenopoz döneminde yaşananları konuşalım.'
    when 'pcos' then 'PCOS ile yaşayan kadınların moderasyonlu destek grubu.'
    when 'loss' then 'Gebelik kaybı yaşayanlar için korunaklı, özel bir alan.'
    when 'wellbeing' then 'Ruh hali, stres ve iyi oluş üzerine nazik sohbetler.'
  end,
  description_en = case slug
    when 'cycle' then 'Sharing experiences about periods, cycles and symptoms.'
    when 'ttc' then 'A supportive space for people trying to conceive.'
    when 'pregnancy' then 'Week-by-week pregnancy experiences and questions.'
    when 'peri' then 'Let''s talk about life in perimenopause.'
    when 'pcos' then 'A moderated support group for people living with PCOS.'
    when 'loss' then 'A private, protected space for those who experienced pregnancy loss.'
    when 'wellbeing' then 'Gentle conversations about mood, stress and wellbeing.'
  end;

create table public.group_memberships (
  user_id      uuid not null references auth.users (id) on delete cascade,
  group_id     uuid not null references public.community_groups (id) on delete cascade,
  status       text not null check (status in ('member', 'pending')),
  notify       boolean not null default true,
  joined_at    timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
create index group_memberships_group_idx on public.group_memberships (group_id, status);
alter table public.group_memberships enable row level security;
create policy "memberships: sahibi okur" on public.group_memberships for select to authenticated using (user_id = auth.uid());
create policy "memberships: moderatör okur" on public.group_memberships for select to authenticated using (public.has_role('moderator'));
grant select on public.group_memberships to authenticated;

create table public.group_suggestions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users (id) on delete set null,
  title       text not null check (char_length(title) between 3 and 60),
  description text check (char_length(description) <= 300),
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at  timestamptz not null default now()
);
alter table public.group_suggestions enable row level security;
create policy "suggestions: moderatör okur" on public.group_suggestions for select to authenticated using (public.has_role('moderator'));
create policy "suggestions: moderatör günceller" on public.group_suggestions for update to authenticated
  using (public.has_role('moderator')) with check (public.has_role('moderator'));
grant select, update on public.group_suggestions to authenticated;

/** C4/C12: gruplar + üye/aktif sayısı + benim durumum + okunmamış sayısı. Anonim de okuyabilir. */
create function public.list_groups() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id, 'slug', g.slug, 'title_tr', g.title_tr, 'title_en', g.title_en, 'emoji', g.emoji,
    'description_tr', g.description_tr, 'description_en', g.description_en,
    'modes', g.modes, 'sensitive', g.sensitive, 'sort', g.sort,
    'member_count', (select count(*) from public.group_memberships m where m.group_id = g.id and m.status = 'member'),
    'active_count', (select count(distinct p.author_id) from public.posts p
                      where p.group_id = g.id and p.status = 'published' and p.created_at > now() - interval '7 days'),
    'my_status', (select m.status from public.group_memberships m where m.group_id = g.id and m.user_id = auth.uid()),
    'notify', (select m.notify from public.group_memberships m where m.group_id = g.id and m.user_id = auth.uid()),
    'new_count', (select count(*) from public.posts p
                   join public.group_memberships m on m.group_id = p.group_id and m.user_id = auth.uid() and m.status = 'member'
                  where p.group_id = g.id and p.status = 'published' and p.deleted_at is null
                    and p.created_at > m.last_seen_at and p.author_id is distinct from auth.uid())
  ) order by g.sort), '[]')
  from public.community_groups g where g.active
$$;

/** Katıl: hassas grup moderatör onayı ister (CS9). Hesap gerekir. */
create function public.join_group(p_group uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); g public.community_groups; v_status text;
begin
  if v_uid is null or not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  select * into g from public.community_groups where id = p_group and active;
  if g.id is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  v_status := case when g.sensitive then 'pending' else 'member' end;
  insert into public.group_memberships (user_id, group_id, status) values (v_uid, p_group, v_status)
  on conflict (user_id, group_id) do nothing;
  select status into v_status from public.group_memberships where user_id = v_uid and group_id = p_group;
  return jsonb_build_object('ok', true, 'status', v_status);
end $$;

create function public.leave_group(p_group uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.group_memberships where user_id = auth.uid() and group_id = p_group;
$$;

create function public.set_group_notify(p_group uuid, p_on boolean) returns void
language sql security definer set search_path = '' as $$
  update public.group_memberships set notify = p_on where user_id = auth.uid() and group_id = p_group;
$$;

create function public.mark_group_seen(p_group uuid) returns void
language sql security definer set search_path = '' as $$
  update public.group_memberships set last_seen_at = now() where user_id = auth.uid() and group_id = p_group;
$$;

/** C12 son etkinlik: gönderilerime gelen yanıt ve beğeniler (son 14 gün). */
create function public.my_activity(p_limit int default 20) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x order by (x->>'at')::timestamptz desc), '[]') from (
    select * from (
      select jsonb_build_object('kind', 'reply', 'post_id', r.post_id, 'at', r.created_at,
                                'who', (public.author_json(r.author_id, r.anonymous))->>'alias') as x
        from public.replies r join public.posts p on p.id = r.post_id
       where p.author_id = auth.uid() and r.author_id is distinct from auth.uid()
         and r.status = 'published' and r.deleted_at is null and r.created_at > now() - interval '14 days'
      union all
      select jsonb_build_object('kind', 'likes', 'post_id', p.id, 'at', max(l.created_at), 'count', count(*))
        from public.post_likes l join public.posts p on p.id = l.post_id
       where p.author_id = auth.uid() and l.user_id <> auth.uid() and l.created_at > now() - interval '14 days'
       group by p.id
    ) u order by (x->>'at')::timestamptz desc limit least(greatest(p_limit, 1), 50)
  ) t
$$;

create function public.suggest_group(p_title text, p_description text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.is_account(v_uid) then return jsonb_build_object('ok', false, 'code', 'account_required'); end if;
  if (select count(*) from public.group_suggestions where user_id = v_uid and created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('ok', false, 'code', 'rate');
  end if;
  insert into public.group_suggestions (user_id, title, description) values (v_uid, btrim(p_title), nullif(btrim(p_description), ''));
  return jsonb_build_object('ok', true);
end $$;

/** Panel: hassas grup katılım isteğini onayla / reddet. */
create function public.mod_decide_membership(p_user uuid, p_group uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('moderator') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_accept then
    update public.group_memberships set status = 'member', joined_at = now() where user_id = p_user and group_id = p_group and status = 'pending';
  else
    delete from public.group_memberships where user_id = p_user and group_id = p_group and status = 'pending';
  end if;
end $$;

create function public.mod_pending_memberships() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when public.has_role('moderator') then coalesce(jsonb_agg(jsonb_build_object(
    'user_id', m.user_id, 'group_id', m.group_id, 'group', g.title_tr, 'alias', cm.alias, 'requested_at', m.joined_at,
    'level', public.community_level(m.user_id)
  ) order by m.joined_at), '[]') end
  from public.group_memberships m
  join public.community_groups g on g.id = m.group_id
  left join public.community_members cm on cm.user_id = m.user_id
  where m.status = 'pending'
$$;

-- CS9: hassas grup içeriği genel akışta görünmez; grubun içini yalnızca hesabı olanlar okur ("Şimdilik sadece oku").
create or replace function public.get_feed(p_group uuid default null, p_before timestamptz default null, p_limit int default 20)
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
    join public.community_groups g on g.id = p.group_id
    where (p_group is null or p.group_id = p_group)
      and (not g.sensitive or (p_group is not null and public.is_account(auth.uid())))
      and p.deleted_at is null
      and (p.status = 'published' or (p.author_id = auth.uid() and p.status in ('pending', 'held')))
      and (p_before is null or p.created_at < p_before)
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 50)
  ) t
$$;

-- 2. Makale kütüphanesi (LB2) ------------------------------------------------------------------
create table public.article_saves (
  user_id    uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.articles (id) on delete cascade,
  saved_at   timestamptz not null default now(),
  primary key (user_id, article_id)
);
create table public.article_reads (
  user_id    uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.articles (id) on delete cascade,
  read_at    timestamptz not null default now(),
  primary key (user_id, article_id)
);
alter table public.article_saves enable row level security;
alter table public.article_reads enable row level security;
create policy "saves: sahibi" on public.article_saves for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reads: sahibi" on public.article_reads for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.article_saves, public.article_reads to authenticated;

-- 3. Bildirim tercihleri (NT3/NT5) -----------------------------------------------------------
alter table public.profiles
  add column notif_private boolean not null default false,
  add column notif_muted   text[]  not null default '{}';
grant update (notif_private, notif_muted) on public.profiles to authenticated;

-- 4. Hesap birleştirme yeni tabloları da taşır ------------------------------------------------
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
  insert into public.article_saves (user_id, article_id, saved_at)
  select p_to, article_id, saved_at from public.article_saves where user_id = p_from on conflict do nothing;
  insert into public.article_reads (user_id, article_id, read_at)
  select p_to, article_id, read_at from public.article_reads where user_id = p_from on conflict do nothing;
  insert into public.group_memberships (user_id, group_id, status, notify, joined_at, last_seen_at)
  select p_to, group_id, status, notify, joined_at, last_seen_at from public.group_memberships where user_id = p_from on conflict do nothing;
end $$;
revoke all on function public.merge_user_extras(uuid, uuid) from public, anon, authenticated;

grant execute on function public.list_groups() to anon, authenticated;
grant execute on function public.join_group(uuid), public.leave_group(uuid), public.set_group_notify(uuid, boolean),
  public.mark_group_seen(uuid), public.my_activity(int), public.suggest_group(text, text),
  public.mod_decide_membership(uuid, uuid, boolean), public.mod_pending_memberships() to authenticated;
