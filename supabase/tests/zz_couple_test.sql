\set QUIET 1
\pset tuples_only on
\o /dev/null
\set ON_ERROR_STOP 1
create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; raise notice 'OK: %', msg; end $$;
insert into auth.users (id, email, email_confirmed_at) values
  ('c1000000-0000-0000-0000-000000000001', 'a@c.co', now()), ('c1000000-0000-0000-0000-000000000002', 'b@c.co', now());
insert into public.partner_links (user_id, partner_id) values
  ('c1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000002'),
  ('c1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001');
set role authenticated;
select set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((public.couple_games_optin(false, true)->>'code') = 'consent_required', '18+ beyanı zorunlu');
select pg_temp.ok((public.couple_games_optin(true, true)->>'ok')::boolean, 'katılım');
select pg_temp.ok((public.send_couple_card('romance', 'massage')->>'code') = 'consent_required', 'partner katılmadan kart gitmez');
select set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000002', false);
select public.couple_games_optin(true, true);
select set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((public.send_couple_card('romance', 'massage')->>'ok')::boolean, 'kart gönderildi');
select pg_temp.ok((public.guess_partner_mood('tired')->>'ok')::boolean, 'tahmin');
select set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000002', false);
select pg_temp.ok(jsonb_array_length(public.couple_games_status()->'inbox') = 1, 'partner kartı görür');
select public.answer_my_mood('tired');
select public.react_couple_card((public.couple_games_status()->'inbox'->0->>'id')::uuid, 'love');
select set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000001', false);
select pg_temp.ok((public.couple_games_status()->'guess_today'->>'actual') = 'tired', 'tahmin sonucu görünür');
select pg_temp.ok((public.couple_games_status()->'sent'->0->>'reaction') = 'love', 'tepki görünür');
select pg_temp.ok(not has_table_privilege('authenticated', 'public.couple_cards', 'select'), 'tabloya doğrudan erişim yok');
reset role;
delete from public.partner_links where user_id = 'c1000000-0000-0000-0000-000000000001';
select pg_temp.ok(not exists (select 1 from public.couple_cards), 'bağlantı kalkınca kartlar silinir');
