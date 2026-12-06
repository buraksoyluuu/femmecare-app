-- Mağaza inceleme hesabına kalıcı PRO (source = 'grant').
do $$
declare v_n int; v_diag text;
begin
  insert into public.entitlements (user_id, source, product, expires_at)
  select u.id, 'grant', 'store_review', null
    from auth.users u
   where lower(u.email) = 'buraksoyluu+review@gmail.com'
  on conflict (user_id, source) do update set product = excluded.product, expires_at = null, updated_at = now();
  get diagnostics v_n = row_count;
  if v_n = 0 then
    select format('email~review=%s, email_change~review=%s, identities~review=%s, gmail_burak=%s',
      (select count(*) from auth.users where email ilike '%review%'),
      (select count(*) from auth.users where email_change ilike '%review%'),
      (select count(*) from auth.identities where identity_data->>'email' ilike '%review%'),
      (select count(*) from auth.users where email ilike 'buraksoyluu%')) into v_diag;
    raise exception 'review hesabi bulunamadi: %', v_diag;
  end if;
end $$;
