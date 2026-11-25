\set QUIET 1
\pset tuples_only on
\o /dev/null
\set ON_ERROR_STOP 1
create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; raise notice 'OK: %', msg; end $$;
insert into auth.users (id, email, email_confirmed_at) values
  ('e0000000-0000-0000-0000-000000000001', 'u@e.co', now()), ('e0000000-0000-0000-0000-000000000002', 'dr@e.co', now());
insert into public.staff (user_id, role, display_name, title) values ('e0000000-0000-0000-0000-000000000002', 'expert', 'Dr. Ece', 'Jinekolog');
set role authenticated;
select set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((public.ask_expert('cycle', 'Reglim neden bu ay 10 gün gecikti acaba?')->>'code') = 'pro_required', 'ücretsiz planda uzman sorusu yok');
reset role;
insert into public.entitlements (user_id, source) values ('e0000000-0000-0000-0000-000000000001', 'grant');
set role authenticated;
select pg_temp.ok((public.ask_expert('cycle', 'Reglim neden bu ay 10 gün gecikti acaba?')->>'ok')::boolean, 'PRO soru sorar');
select pg_temp.ok((public.ask_expert('cycle', 'Beni şu numaradan arayın 0532 111 22 33 lütfen')->>'code') = 'pii', 'kişisel bilgi engellenir');
select public.ask_expert('symptom', 'Regl öncesi göğüs hassasiyeti normal mi?');
select pg_temp.ok((public.ask_expert('other', 'Üçüncü soru bu ay için sınırı aşmalı')->>'code') = 'limit', 'ayda 2');
select set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-000000000002', false);
select public.expert_answer((select id from public.expert_questions order by created_at limit 1), 'Stres, kilo değişimi ve gebelik gibi nedenler olabilir; test yapın ve hekime başvurun.');
select set_config('request.jwt.claim.sub', 'e0000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((select count(*) = 1 from public.expert_questions where status = 'answered' and answered_by = 'Dr. Ece, Jinekolog'), 'uzman yanıtı kullanıcıya görünür');
