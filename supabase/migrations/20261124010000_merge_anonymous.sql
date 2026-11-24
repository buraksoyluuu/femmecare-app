-- Anonim kullanıcının verisini, sonradan giriş yaptığı MEVCUT hesaba birleştirme.
-- Akış (uygulama):
--   1) Anonim oturumdayken: token := create_merge_token()
--   2) Mevcut hesapla giriş yap
--   3) Yeni oturumla: claim_merge_token(token)
-- Token, anonim hesabın sahibi olduğunun kanıtıdır; 15 dk geçerli, tek kullanımlık.
-- Çakışmada (aynı gün / aynı döngü başlangıcı) hesabın mevcut kaydı korunur.

create table public.merge_tokens (
  token         uuid primary key default gen_random_uuid(),
  anon_user_id  uuid not null references auth.users (id) on delete cascade,
  expires_at    timestamptz not null default now() + interval '15 minutes'
);
alter table public.merge_tokens enable row level security;
-- Politika yok: tabloya yalnızca aşağıdaki fonksiyonlar erişir.

create function public.create_merge_token() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_token uuid;
begin
  if v_uid is null or not exists (select 1 from auth.users where id = v_uid and is_anonymous) then
    raise exception 'only anonymous users can create a merge token' using errcode = '42501';
  end if;

  delete from public.merge_tokens where anon_user_id = v_uid;
  insert into public.merge_tokens (anon_user_id) values (v_uid) returning token into v_token;
  return v_token;
end $$;

create function public.claim_merge_token(p_token uuid) returns jsonb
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

  insert into public.daily_logs (user_id, log_date, flow, symptoms, moods, note, created_at)
  select v_target, log_date, flow, symptoms, moods, note, created_at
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
    onboarding_completed_at = coalesce(t.onboarding_completed_at, a.onboarding_completed_at)
  from public.profiles a
  where t.id = v_target and a.id = v_anon;

  -- Anonim hesap ve kalan verisi (cascade) silinir.
  delete from auth.users where id = v_anon;

  return jsonb_build_object('merged', true, 'daily_logs', v_logs, 'cycles', v_cycles);
end $$;

revoke all on function public.create_merge_token()      from public, anon;
revoke all on function public.claim_merge_token(uuid)   from public, anon;
grant execute on function public.create_merge_token()    to authenticated;
grant execute on function public.claim_merge_token(uuid) to authenticated;
revoke all on public.merge_tokens from anon, authenticated;
