-- Takvim (T1–T14) ve Günlük kayıt 2.0 (K1–K6).

alter type public.flow_level add value if not exists 'very_heavy' after 'heavy';

-- Günlük kayıt: kategori bağımsız öğeler + şiddet (1–3), ölçümler.
alter table public.daily_logs
  drop column symptoms,
  drop column moods,
  add column entries jsonb not null default '{}'::jsonb
    check (jsonb_typeof(entries) = 'object'),
  add column bbt    numeric(4,2) check (bbt between 34 and 42),
  add column weight numeric(5,2) check (weight between 25 and 300),
  add column water  smallint check (water between 0 and 20),
  add column intermenstrual boolean not null default false; -- ara kanama / lekelenme (T11)

/**
 * Regl dönemlerini kaydeder (T7 "Regli düzenle").
 * İstemci, düzenlenen aralıktaki (p_from..p_to) tüm regl dönemlerini gönderir;
 * bu aralıkla kesişen eski dönemler silinir, yenileri eklenir. Tek işlem.
 */
create function public.save_periods(p_from date, p_to date, p_periods jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_p   jsonb;
  v_s   date;
  v_e   date;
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
    if v_e > current_date then raise exception 'future period' using errcode = '22023'; end if;
    if v_e - v_s > 14 then raise exception 'period too long' using errcode = '22023'; end if;
    insert into public.cycles (user_id, start_date, end_date) values (v_uid, v_s, v_e)
    on conflict (user_id, start_date) do update set end_date = excluded.end_date;
  end loop;
end $$;

revoke all on function public.save_periods(date, date, jsonb) from public, anon;
grant execute on function public.save_periods(date, date, jsonb) to authenticated;

-- Birleştirme: daily_logs yeni sütunları + onboarding profil alanları.
create or replace function public.claim_merge_token(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_target uuid := auth.uid();
  v_anon   uuid;
  v_logs   int;
  v_cycles int;
begin
  if v_target is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from public.merge_tokens
   where token = p_token and expires_at > now()
   returning anon_user_id into v_anon;

  if v_anon is null then
    return jsonb_build_object('merged', false, 'reason', 'invalid_or_expired');
  end if;
  if v_anon = v_target or not exists (select 1 from auth.users where id = v_anon and is_anonymous) then
    return jsonb_build_object('merged', false, 'reason', 'not_anonymous_source');
  end if;

  insert into public.daily_logs (user_id, log_date, flow, entries, bbt, weight, water, intermenstrual, note, created_at)
  select v_target, log_date, flow, entries, bbt, weight, water, intermenstrual, note, created_at
    from public.daily_logs where user_id = v_anon
  on conflict (user_id, log_date) do nothing;
  get diagnostics v_logs = row_count;

  insert into public.cycles (user_id, start_date, end_date, created_at)
  select v_target, start_date, end_date, created_at
    from public.cycles where user_id = v_anon
  on conflict (user_id, start_date) do nothing;
  get diagnostics v_cycles = row_count;

  -- Profilde yalnızca hesabın boş alanları anonim profilden doldurulur.
  update public.profiles t set
    display_name            = coalesce(t.display_name, a.display_name),
    birth_year              = coalesce(t.birth_year, a.birth_year),
    avg_cycle_length        = coalesce(t.avg_cycle_length, a.avg_cycle_length),
    avg_period_length       = coalesce(t.avg_period_length, a.avg_period_length),
    onboarding_completed_at = coalesce(t.onboarding_completed_at, a.onboarding_completed_at),
    regularity              = coalesce(t.regularity, a.regularity),
    pregnancy_lmp           = coalesce(t.pregnancy_lmp, a.pregnancy_lmp),
    peri_last_period        = coalesce(t.peri_last_period, a.peri_last_period),
    favorite_symptoms       = case when cardinality(t.favorite_symptoms) = 0 then a.favorite_symptoms else t.favorite_symptoms end
  from public.profiles a
  where t.id = v_target and a.id = v_anon;

  -- Anonim hesap ve kalan verisi (cascade) silinir.
  delete from auth.users where id = v_anon;

  return jsonb_build_object('merged', true, 'daily_logs', v_logs, 'cycles', v_cycles);
end $$;
