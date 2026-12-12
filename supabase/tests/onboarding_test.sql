insert into auth.users values ('dddddddd-0000-0000-0000-000000000000', true);
set role authenticated;
set request.jwt.claim.sub = 'dddddddd-0000-0000-0000-000000000000';
do $$ begin perform public.complete_onboarding('{"mode":"cycle"}'); raise exception 'FAIL'; exception when invalid_parameter_value then raise notice 'OK: consent required'; end $$;
do $$ begin perform public.complete_onboarding(jsonb_build_object('mode','cycle','lastPeriodStart',(current_date+2)::text,'consent',jsonb_build_object('version','v1','healthData',true,'age18Plus',true))); raise exception 'FAIL'; exception when invalid_parameter_value then raise notice 'OK: future date rejected'; end $$;
do $$ begin perform public.complete_onboarding('{"mode":"pregnancy","consent":{"version":"v1","healthData":true,"age18Plus":true}}'); raise exception 'FAIL'; exception when invalid_parameter_value then raise notice 'OK: pregnancy needs lmp'; end $$;
select public.complete_onboarding(jsonb_build_object(
  'displayName','  Ayşe ','mode','ttc','lastPeriodStart',(current_date-10)::text,'regularity','pcos',
  'cycleLength',35,'periodLength',6,'favoriteSymptoms',jsonb_build_array('cramp','sleep'),
  'notification',jsonb_build_object('enabled',true,'slot','evening','leadDays',3),
  'consent',jsonb_build_object('version','v1','healthData',true,'age18Plus',true)));
select display_name, mode, regularity, avg_cycle_length, favorite_symptoms, notif_slot, notif_lead_days, age_confirmed, onboarding_completed_at is not null as done from public.profiles;
select count(*) as cycles from public.cycles;
select version, health_data from public.consents;
