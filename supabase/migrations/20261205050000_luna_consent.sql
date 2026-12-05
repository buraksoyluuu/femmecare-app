-- ⚖️ Luna (yapay zekâ) için ayrı açık rıza: mesaj ve döngü özeti yurt dışındaki sağlayıcıya iletilir.
alter table public.profiles add column if not exists luna_consent_at timestamptz;
alter table public.profiles add column if not exists luna_consent_version text;

create or replace function public.set_luna_consent(p_version text, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  update public.profiles
     set luna_consent_at = case when p_accept then now() end,
         luna_consent_version = case when p_accept then p_version end
   where id = auth.uid();
end $$;
revoke all on function public.set_luna_consent(text, boolean) from public, anon;
grant execute on function public.set_luna_consent(text, boolean) to authenticated;
