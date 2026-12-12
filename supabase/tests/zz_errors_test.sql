-- error_groups: aynı mesaj sayıları farklı olsa da tek grupta; admin olmayan göremez.
do $$ declare c int; begin
  insert into public.client_errors (message, screen, platform, app_version) values ('TypeError: x 12', '/today', 'ios', '1.0 (26)'), ('TypeError: x 13', '/today', 'ios', '1.0 (26)');
  select count(*) into c from public.error_groups(24);
  if c <> 0 then raise exception 'FAIL: yetkisiz kullanıcı hataları gördü'; end if;
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  select g.n into c from public.error_groups(24) g where sig = 'TypeError: x #';
  if c <> 2 then raise exception 'FAIL: gruplama (%).', c; end if;
  raise notice 'OK: hata grupları';
end $$;
