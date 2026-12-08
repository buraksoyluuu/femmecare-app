-- B-12: hikâye izleme ödülü. 5 hikâye → "stories_5" (Luna'ya okuma gözlüğü), 20 hikâye → "stories_20".
create or replace function public.check_badges() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_days int;
  v_streak int := 0;
  v_stories int;
  d date := current_date;
  v_new text[] := '{}';
  b text;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  select count(*) into v_days from public.daily_logs where user_id = v_uid;
  select count(*) into v_stories from public.story_views where user_id = v_uid;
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
