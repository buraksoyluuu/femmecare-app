-- FemmeCare — ilk şema: profil, döngü, günlük kayıt
-- İlke: sağlık verisi yalnızca sahibine görünür (RLS). Yeni tablolar API'ye otomatik açılmaz,
-- erişim burada açıkça verilir. Anonim kullanıcılar da "authenticated" rolündedir.

create type public.tracking_mode as enum ('cycle', 'pregnancy', 'perimenopause');
create type public.flow_level as enum ('none', 'spotting', 'light', 'medium', 'heavy');

-- PROFİL ---------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) <= 40),
  language      text not null default 'tr' check (language in ('tr', 'en')),
  mode          public.tracking_mode not null default 'cycle',
  birth_year    smallint check (birth_year between 1940 and 2100),
  avg_cycle_length  smallint check (avg_cycle_length between 15 and 90),
  avg_period_length smallint check (avg_period_length between 1 and 15),
  onboarding_completed_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- DÖNGÜ (regl başlangıç/bitiş) -----------------------------------------
create table public.cycles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  start_date  date not null,
  end_date    date check (end_date is null or end_date >= start_date),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, start_date)
);
create index cycles_user_start_idx on public.cycles (user_id, start_date desc);

-- GÜNLÜK KAYIT (K1–K6) -------------------------------------------------
create table public.daily_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  log_date    date not null,
  flow        public.flow_level,
  symptoms    text[] not null default '{}',
  moods       text[] not null default '{}',
  note        text check (char_length(note) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, log_date)
);
create index daily_logs_user_date_idx on public.daily_logs (user_id, log_date desc);

-- updated_at tetikleyicisi ---------------------------------------------
create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_updated_at   before update on public.profiles   for each row execute function public.set_updated_at();
create trigger cycles_updated_at     before update on public.cycles     for each row execute function public.set_updated_at();
create trigger daily_logs_updated_at before update on public.daily_logs for each row execute function public.set_updated_at();

-- Yeni kullanıcı (anonim dahil) için profil satırı ----------------------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS ------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.cycles     enable row level security;
alter table public.daily_logs enable row level security;

create policy "profiles: sahibi okur"     on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: sahibi günceller" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "cycles: sahibi yönetir" on public.cycles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "daily_logs: sahibi yönetir" on public.daily_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- API erişimi (yalnızca authenticated; anon rolüne tablo erişimi yok) ----
grant usage on schema public to authenticated;
grant select, update                 on public.profiles   to authenticated;
grant select, insert, update, delete on public.cycles     to authenticated;
grant select, insert, update, delete on public.daily_logs to authenticated;

-- Varsayılan yetkilere güvenme: giriş yapmamış (anon) role tablo erişimi yok.
revoke all on public.profiles, public.cycles, public.daily_logs from anon;
revoke insert, delete on public.profiles from authenticated;
