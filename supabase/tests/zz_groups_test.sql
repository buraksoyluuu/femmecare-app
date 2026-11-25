\set QUIET 1
\pset tuples_only on
\o /dev/null
\set ON_ERROR_STOP 1
create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; raise notice 'OK: %', msg; end $$;

insert into auth.users (id, email, email_confirmed_at) values
  ('f0000000-0000-0000-0000-000000000001', 'g1@e.co', now()),
  ('f0000000-0000-0000-0000-000000000002', 'g2@e.co', now()),
  ('f0000000-0000-0000-0000-000000000003', 'mod@e.co', now());
insert into public.staff (user_id, role, display_name) values ('f0000000-0000-0000-0000-000000000003', 'moderator', 'Mod');
insert into public.community_members (user_id, alias) values ('f0000000-0000-0000-0000-000000000002', 'yazar_iki');
select id as pcos from public.community_groups where slug = 'pcos' \gset
select id as loss from public.community_groups where slug = 'loss' \gset
insert into public.posts (group_id, author_id, body, status) values
  (:'pcos', 'f0000000-0000-0000-0000-000000000002', 'İnositol deneyen var mı?', 'published'),
  (:'loss', 'f0000000-0000-0000-0000-000000000002', 'Hassas grup gönderisi', 'published');
select id as p1 from public.posts where body like 'İnositol%' \gset

set role authenticated;
select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((public.join_group(:'pcos')->>'status') = 'member', 'normal gruba doğrudan katılım');
select pg_temp.ok((public.join_group(:'loss')->>'status') = 'pending', 'hassas grup onay bekler');
select pg_temp.ok((select (g->>'my_status') = 'member' and (g->>'member_count')::int = 1 and (g->>'active_count')::int = 1
                     from jsonb_array_elements(public.list_groups()) g where g->>'slug' = 'pcos'), 'list_groups durum ve sayılar');
select pg_temp.ok(not exists (select 1 from jsonb_array_elements(public.get_feed()) p where p->>'body' = 'Hassas grup gönderisi'), 'hassas içerik genel akışta yok');
select pg_temp.ok(jsonb_array_length(public.get_feed(:'loss')) = 1, 'hesabı olan hassas grubu okuyabilir');
reset role; set role anon; select set_config('request.jwt.claim.sub', '', false);
select pg_temp.ok(jsonb_array_length(public.get_feed(:'loss')) = 0, 'misafir hassas grubu okuyamaz');
reset role; set role authenticated; select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((select (g->>'new_count')::int from jsonb_array_elements(public.list_groups()) g where g->>'slug' = 'pcos') = 0, 'katılmadan önceki gönderiler yeni sayılmaz');
select pg_temp.ok((public.suggest_group('Emzirme', 'Emziren anneler için')->>'ok')::boolean, 'grup önerisi');

select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000003', false);
select pg_temp.ok(jsonb_array_length(public.mod_pending_memberships()) = 1, 'moderatör bekleyen isteği görür');
select public.mod_decide_membership('f0000000-0000-0000-0000-000000000001', :'loss', true);

select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000001', false);
select pg_temp.ok(jsonb_array_length(public.get_feed(:'loss')) = 1, 'onaylı üye hassas grubu okur');
insert into public.article_saves (user_id, article_id)
  select 'f0000000-0000-0000-0000-000000000001', id from public.articles limit 0;
select public.toggle_like(:'p1');

select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000002', false);
select pg_temp.ok((select x->>'kind' = 'likes' from jsonb_array_elements(public.my_activity()) x limit 1), 'son etkinlik: beğeni');

select set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000001', false);
select public.leave_group(:'pcos');
select pg_temp.ok((select g->>'my_status' is null from jsonb_array_elements(public.list_groups()) g where g->>'slug' = 'pcos'), 'gruptan ayrıl');
reset role;
