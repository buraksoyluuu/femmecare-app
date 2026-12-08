-- Luna'nın dolabı v2: renk, arka plan ve "ana ekranda göster" tercihi (Figma M3). Kozmetik; sağlık verisi değildir.
alter table public.profiles
  add column if not exists luna_style jsonb not null default '{}'::jsonb
  check (jsonb_typeof(luna_style) = 'object' and pg_column_size(luna_style) < 512);
grant update (luna_style) on public.profiles to authenticated;
