-- B-52: Profili düzenle — topluluk takma adını değiştirme (7 günde bir) + avatar seçenekleri.
alter table public.community_members add column if not exists alias_changed_at timestamptz;

create or replace function public.update_community_alias(p_alias text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.community_members; a text := btrim(p_alias);
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'code', 'auth'); end if;
  select * into m from public.community_members where user_id = auth.uid();
  if m.user_id is null then return jsonb_build_object('ok', false, 'code', 'not_member'); end if;
  if a !~ '^[[:alnum:]_.]{3,20}$' then return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  if lower(a) = lower(m.alias) then return jsonb_build_object('ok', true); end if;
  if m.alias_changed_at is not null and m.alias_changed_at > now() - interval '7 days' then
    return jsonb_build_object('ok', false, 'code', 'too_soon', 'next', m.alias_changed_at + interval '7 days');
  end if;
  if exists (select 1 from public.community_members where lower(alias) = lower(a) and user_id <> auth.uid()) then
    return jsonb_build_object('ok', false, 'code', 'taken');
  end if;
  update public.community_members set alias = a, alias_changed_at = now() where user_id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.update_community_alias(text) from public, anon;
grant execute on function public.update_community_alias(text) to authenticated;

-- Avatar: emoji (≤40) ya da 'luna'. Mevcut kısıt yeterli; açıklama:
comment on column public.profiles.avatar is 'Profil/topluluk avatarı: emoji ya da "luna" (dolaptaki Luna). null = baş harf.';
