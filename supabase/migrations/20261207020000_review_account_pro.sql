-- Mağaza inceleme hesabına kalıcı PRO (source = 'grant'). Hesap panelden oluşturuldu; yoksa hiçbir satır eklenmez.
do $$
declare v_n int;
begin
  insert into public.entitlements (user_id, source, product, expires_at)
  select u.id, 'grant', 'store_review', null
    from auth.users u
   where u.email = 'buraksoyluu+review@gmail.com'
  on conflict (user_id, source) do update set product = excluded.product, expires_at = null, updated_at = now();
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'review hesabi bulunamadi (buraksoyluu+review@gmail.com)'; end if;
end $$;
