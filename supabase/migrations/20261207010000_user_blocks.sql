-- Topluluk: kullanıcı engelleme (App Store 1.2 — kullanıcı tarafından oluşturulan içerik).
-- Engellenen yazarın gönderi ve yanıtları engelleyen kişiye artık gösterilmez.
-- Anonim gönderilerde yazar kimliği istemciye açılmaz; engelleme içerik üzerinden yapılır.

create table public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;
create policy "blocks: sahibi okur" on public.user_blocks for select to authenticated using (blocker_id = auth.uid());
grant select on public.user_blocks to authenticated;

create function public.is_blocked_by_me(p_author uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_author is not null and exists (
    select 1 from public.user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = p_author
  )
$$;

/** İçeriğin yazarını engeller. Dönüş: {ok, code?}. */
create function public.block_author(p_type text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_author uuid;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'code', 'auth'); end if;
  if p_type = 'post' then
    select author_id into v_author from public.posts where id = p_id;
  elsif p_type = 'reply' then
    select author_id into v_author from public.replies where id = p_id;
  else
    return jsonb_build_object('ok', false, 'code', 'type');
  end if;
  if v_author is null then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_author = v_uid then return jsonb_build_object('ok', false, 'code', 'self'); end if;
  insert into public.user_blocks (blocker_id, blocked_id) values (v_uid, v_author) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create function public.my_block_count() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.user_blocks where blocker_id = auth.uid()
$$;

create function public.unblock_all() returns void
language sql security definer set search_path = '' as $$
  delete from public.user_blocks where blocker_id = auth.uid()
$$;

revoke all on function public.is_blocked_by_me(uuid), public.block_author(text, uuid), public.my_block_count(), public.unblock_all() from public, anon;
grant execute on function public.is_blocked_by_me(uuid) to anon, authenticated;
grant execute on function public.block_author(text, uuid), public.my_block_count(), public.unblock_all() to authenticated;

-- Akış: engellenen yazarların gönderileri gizlenir.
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
      and not public.is_blocked_by_me(p.author_id)
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 50)
  ) t
$$;

-- Gönderi detayı: engellenen yazarın gönderisi açılmaz, yanıtları listelenmez.
create or replace function public.get_post(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.posts; v_uid uuid := auth.uid();
begin
  select * into p from public.posts where id = p_id;
  if p.id is null then return null; end if;
  if public.is_blocked_by_me(p.author_id) then return null; end if;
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
        and not public.is_blocked_by_me(r.author_id)
    ), '[]')
  );
end $$;
