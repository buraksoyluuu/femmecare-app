-- Yerel test: Supabase auth şeması ve rollerinin asgari taklidi.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  is_anonymous boolean not null default false,
  email text,
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  raw_app_meta_data jsonb not null default '{}'::jsonb,
  -- İçerik migration'larının (başlangıç sohbetleri) eklediği alanlar
  instance_id uuid, aud text, role text, encrypted_password text, updated_at timestamptz, raw_user_meta_data jsonb
);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
grant usage on schema public to anon, service_role;
