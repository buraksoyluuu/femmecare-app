-- Saat dilimi: sunucu UTC'de, kullanıcılar UTC+3 (ve ötesi). Gece yarısından sonra "bugün" işaretlenen regl
-- 'future period' sayılıp reddediliyordu; seri de bir gün geride hesaplanıyordu. Bir günlük tolerans.

create or replace function public.save_periods(p_from date, p_to date, p_periods jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_p   jsonb;
  v_s   date;
  v_e   date;
  -- En ileri saat dilimi UTC+14: kullanıcının "bugün"ü sunucuda en fazla yarın olabilir.
  v_today date := (now() at time zone 'UTC')::date + 1;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  if p_from > p_to then raise exception 'invalid range' using errcode = '22023'; end if;

  delete from public.cycles
   where user_id = v_uid
     and start_date <= p_to
     and coalesce(end_date, start_date) >= p_from;

  for v_p in select * from jsonb_array_elements(coalesce(p_periods, '[]'::jsonb)) loop
    v_s := (v_p->>'start')::date;
    v_e := (v_p->>'end')::date;
    if v_s is null or v_e is null or v_e < v_s then raise exception 'invalid period' using errcode = '22023'; end if;
    if v_e > v_today then raise exception 'future period' using errcode = '22023'; end if;
    if v_e - v_s > 14 then raise exception 'period too long' using errcode = '22023'; end if;
    insert into public.cycles (user_id, start_date, end_date) values (v_uid, v_s, v_e)
    on conflict (user_id, start_date) do update set end_date = excluded.end_date;
  end loop;
end $$;
revoke all on function public.save_periods(date, date, jsonb) from public, anon;
grant execute on function public.save_periods(date, date, jsonb) to authenticated;

create or replace function public.check_badges() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_days int;
  v_streak int := 0;
  v_stories int;
  -- Seri, kullanıcının bugünü (sunucuda en fazla yarın) ya da dünü kayıtlıysa sürer (istemcideki hesapla aynı).
  d date := current_date + 1;
  v_new text[] := '{}';
  b text;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  select count(*) into v_days from public.daily_logs where user_id = v_uid;
  select count(*) into v_stories from public.story_views where user_id = v_uid;
  while d >= current_date - 1 and not exists (select 1 from public.daily_logs where user_id = v_uid and log_date = d) loop
    d := d - 1;
  end loop;
  while exists (select 1 from public.daily_logs where user_id = v_uid and log_date = d) loop
    v_streak := v_streak + 1; d := d - 1;
  end loop;
  foreach b in array array[
    case when v_days >= 1 then 'first_log' end,
    case when v_streak >= 3 then 'streak_3' end,
    case when v_streak >= 7 then 'streak_7' end,
    case when v_days >= 30 then 'logs_30' end,
    case when (select count(*) from public.cycles where user_id = v_uid) >= 3 then 'cycles_3' end,
    case when exists (select 1 from public.partner_links where user_id = v_uid) then 'partner' end,
    case when v_stories >= 5 then 'stories_5' end,
    case when v_stories >= 20 then 'stories_20' end
  ] loop
    if b is not null then
      insert into public.user_badges (user_id, badge) values (v_uid, b) on conflict do nothing;
      if found then v_new := v_new || b; end if;
    end if;
  end loop;
  return jsonb_build_object('new', to_jsonb(v_new), 'streak', v_streak, 'days', v_days, 'stories', v_stories);
end $$;

-- Kurulumda bugün seçilen son regl/SAT gece yarısından sonra reddediliyordu.
create or replace function public.complete_onboarding(payload jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_mode  public.tracking_mode := coalesce(payload->>'mode', 'cycle')::public.tracking_mode;
  v_name  text := nullif(btrim(payload->>'displayName'), '');
  v_last  date := (payload->>'lastPeriodStart')::date;
  v_lmp   date := (payload->>'lmpDate')::date;
  v_c     jsonb := payload->'consent';
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;

  if v_c is null or (v_c->>'healthData')::boolean is not true or (v_c->>'age18Plus')::boolean is not true then
    raise exception 'consent required' using errcode = '22023';
  end if;
  if v_name is not null and char_length(v_name) > 30 then raise exception 'name too long' using errcode = '22023'; end if;
  if v_last is not null and (v_last > current_date + 1 or v_last < current_date - 365) then
    raise exception 'invalid last period' using errcode = '22023';
  end if;
  if v_lmp is not null and (v_lmp > current_date + 1 or v_lmp < current_date - 42 * 7) then
    raise exception 'invalid lmp' using errcode = '22023';
  end if;
  if v_mode = 'pregnancy' and v_lmp is null then raise exception 'lmp required' using errcode = '22023'; end if;

  insert into public.consents (user_id, version, health_data, age_18_plus)
  values (v_uid, v_c->>'version', true, true);

  update public.profiles set
    display_name        = v_name,
    mode                = v_mode,
    regularity          = (payload->>'regularity')::public.cycle_regularity,
    avg_cycle_length    = (payload->>'cycleLength')::smallint,
    avg_period_length   = (payload->>'periodLength')::smallint,
    lengths_estimated   = coalesce((payload->>'lengthsEstimated')::boolean, false),
    last_period_unknown = (v_mode in ('cycle', 'ttc') and v_last is null),
    pregnancy_lmp       = case when v_mode = 'pregnancy' then v_lmp end,
    peri_last_period    = case when v_mode = 'perimenopause' then (payload->>'lastPeriodRange')::public.peri_last_period end,
    favorite_symptoms   = coalesce((select array_agg(x) from jsonb_array_elements_text(payload->'favoriteSymptoms') x), '{}'),
    notif_enabled       = coalesce((payload->'notification'->>'enabled')::boolean, false),
    notif_slot          = coalesce((payload->'notification'->>'slot')::public.notif_slot, 'morning'),
    notif_lead_days     = coalesce((payload->'notification'->>'leadDays')::smallint, 2),
    consent_version     = v_c->>'version',
    consent_accepted_at = now(),
    age_confirmed       = true,
    onboarding_completed_at = now()
  where id = v_uid;

  if v_mode in ('cycle', 'ttc') and v_last is not null then
    insert into public.cycles (user_id, start_date) values (v_uid, v_last)
    on conflict (user_id, start_date) do nothing;
  end if;
end $$;
