-- Demo topluluk temizliği migration'ı yeniden uygulanınca: demo içerik gider, gerçek içerik kalır.
insert into auth.users (id, raw_app_meta_data) values ('dddddddd-0000-0000-0000-000000000001', '{"demo":true}'), ('dddddddd-0000-0000-0000-000000000002', '{}');
insert into public.community_members (user_id, alias) values ('dddddddd-0000-0000-0000-000000000001', 'demo_uye'), ('dddddddd-0000-0000-0000-000000000002', 'gercek_uye');
insert into public.posts (id, group_id, author_id, body, status) select 'dddddddd-1111-0000-0000-000000000001', id, 'dddddddd-0000-0000-0000-000000000001', 'demo', 'published' from public.community_groups limit 1;
insert into public.posts (id, group_id, author_id, body, status) select 'dddddddd-1111-0000-0000-000000000002', id, 'dddddddd-0000-0000-0000-000000000002', 'gerçek', 'published' from public.community_groups limit 1;
insert into public.replies (post_id, author_id, body, status) values ('dddddddd-1111-0000-0000-000000000002', 'dddddddd-0000-0000-0000-000000000001', 'demo yanıt', 'published');
\i migrations/20261212120000_remove_demo_community_and_approvals.sql
do $$ begin
  if exists (select 1 from public.posts where author_id = 'dddddddd-0000-0000-0000-000000000001') then raise exception 'FAIL: demo post kaldı'; end if;
  if not exists (select 1 from public.posts where id = 'dddddddd-1111-0000-0000-000000000002' and reply_count = 0) then raise exception 'FAIL: gerçek post/sayacı'; end if;
  if exists (select 1 from public.community_members where user_id = 'dddddddd-0000-0000-0000-000000000001') then raise exception 'FAIL: demo üye kaldı'; end if;
  raise notice 'OK: demo temizliği';
end $$;
