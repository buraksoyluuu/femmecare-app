-- Uygulama içi hata kaydı (TestFlight/APK teşhisi). Kişisel/sağlık verisi gönderilmez: yalnızca hata mesajı, yığın, ekran, sürüm.
create table public.client_errors (
  id          bigint generated always as identity primary key,
  user_id     uuid default auth.uid() references auth.users (id) on delete set null,
  message     text not null check (char_length(message) <= 2000),
  stack       text check (char_length(stack) <= 8000),
  screen      text check (char_length(screen) <= 200),
  fatal       boolean not null default false,
  app_version text check (char_length(app_version) <= 40),
  platform    text check (platform in ('ios', 'android', 'web')),
  created_at  timestamptz not null default now()
);
create index client_errors_created_idx on public.client_errors (created_at desc);
alter table public.client_errors enable row level security;
create policy "client_errors: herkes yazar" on public.client_errors for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
create policy "client_errors: admin okur" on public.client_errors for select to authenticated using (public.has_role('admin'));
grant insert on public.client_errors to anon, authenticated;
grant select on public.client_errors to authenticated;
