insert into auth.users values ('eeeeeeee-0000-0000-0000-000000000000', true), ('ffffffff-0000-0000-0000-000000000000', true);
set role authenticated;
set request.jwt.claim.sub = 'eeeeeeee-0000-0000-0000-000000000000';
insert into public.cycles (user_id, start_date, end_date) values ('eeeeeeee-0000-0000-0000-000000000000', current_date - 40, current_date - 36), ('eeeeeeee-0000-0000-0000-000000000000', current_date - 12, current_date - 8);
select public.save_periods(current_date - 20, current_date, jsonb_build_array(jsonb_build_object('start', current_date - 13, 'end', current_date - 9)));
select start_date - current_date as s, end_date - current_date as e from public.cycles order by 1;
-- Saat dilimi toleransı: kullanıcının "bugün"ü sunucuda (UTC) yarın olabilir → +1 kabul, +2 red.
select public.save_periods(current_date - 3, current_date + 1, jsonb_build_array(jsonb_build_object('start', current_date - 3, 'end', current_date + 1)));
do $$ begin perform public.save_periods(current_date - 5, current_date + 5, jsonb_build_array(jsonb_build_object('start', current_date, 'end', current_date + 2))); raise exception 'FAIL'; exception when invalid_parameter_value then raise notice 'OK: future rejected'; end $$;
select public.save_periods(current_date - 3, current_date + 1, '[]');
do $$ begin perform public.save_periods(current_date - 30, current_date, jsonb_build_array(jsonb_build_object('start', current_date - 25, 'end', current_date - 5))); raise exception 'FAIL'; exception when invalid_parameter_value then raise notice 'OK: >15 days rejected'; end $$;
insert into public.daily_logs (user_id, log_date, flow, entries, bbt) values ('eeeeeeee-0000-0000-0000-000000000000', current_date, 'very_heavy', '{"cramp":2,"mood.sensitive":1}', 36.6);
do $$ begin insert into public.daily_logs (user_id, log_date, entries) values ('eeeeeeee-0000-0000-0000-000000000000', current_date - 1, '[1,2]'); raise exception 'FAIL'; exception when check_violation then raise notice 'OK: entries must be object'; end $$;
set request.jwt.claim.sub = 'ffffffff-0000-0000-0000-000000000000';
select public.save_periods(current_date - 400, current_date, '[]');
reset role;
select count(*) as other_users_cycles_left from public.cycles where user_id = 'eeeeeeee-0000-0000-0000-000000000000';
