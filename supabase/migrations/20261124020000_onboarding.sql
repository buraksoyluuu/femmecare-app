-- Onboarding 2.0 veri eşleme (Figma OB-KURAL "Veri eşleme").

alter type public.tracking_mode add value if not exists 'ttc' after 'cycle';

create type public.cycle_regularity as enum ('regular', 'irregular', 'unsure', 'pcos');
create type public.peri_last_period as enum ('lt1m', '1to3m', '3to12m', 'gt12m');
create type public.notif_slot as enum ('morning', 'noon', 'evening');

alter table public.profiles
  add column regularity          public.cycle_regularity,
  add column last_period_unknown boolean not null default false,
  add column lengths_estimated   boolean not null default false,
  add column pregnancy_lmp       date,
  add column peri_last_period    public.peri_last_period,
  add column favorite_symptoms   text[] not null default '{}',
  add column notif_enabled       boolean not null default false,
  add column notif_slot          public.notif_slot not null default 'morning',
  add column notif_lead_days     smallint not null default 2 check (notif_lead_days between 1 and 3),
  add column consent_version     text,
  add column consent_accepted_at timestamptz,
  add column age_confirmed       boolean not null default false;

-- Rıza geçmişi (denetim izi): her kabul ayrı satır, silinmez.
create table public.consents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  version      text not null,
  health_data  boolean not null,
  age_18_plus  boolean not null,
  accepted_at  timestamptz not null default now()
);
alter table public.consents enable row level security;
create policy "consents: sahibi okur" on public.consents for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.consents to authenticated;
revoke all on public.consents from anon;

/**
 * Onboarding'i tek işlemde kaydeder. Sunucu tarafı doğrulama istemciyle aynı kurallar.
 * payload: { displayName, mode, lastPeriodStart, regularity, cycleLength, periodLength,
 *            lengthsEstimated, lmpDate, lastPeriodRange, favoriteSymptoms[],
 *            notification{enabled,slot,leadDays}, consent{version,healthData,age18Plus} }
 */
create function public.complete_onboarding(payload jsonb) returns void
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
  if v_last is not null and (v_last > current_date or v_last < current_date - 365) then
    raise exception 'invalid last period' using errcode = '22023';
  end if;
  if v_lmp is not null and (v_lmp > current_date or v_lmp < current_date - 42 * 7) then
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

revoke all on function public.complete_onboarding(jsonb) from public, anon;
grant execute on function public.complete_onboarding(jsonb) to authenticated;
