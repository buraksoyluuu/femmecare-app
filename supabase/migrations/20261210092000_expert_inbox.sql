-- B-24: uzman gelen kutusu — uzmanın rolünü öğrenmesi (istemci girişini göstermek için).
create or replace function public.my_staff_role() returns text
language sql stable security definer set search_path = '' as $$
  select role::text from public.staff where user_id = auth.uid();
$$;
revoke all on function public.my_staff_role() from public, anon;
grant execute on function public.my_staff_role() to authenticated;
