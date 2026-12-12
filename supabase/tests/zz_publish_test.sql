do $$ begin
  if exists (select 1 from public.articles where slug in ('pmdd','kaygi-ve-nefes') and status <> 'published') then raise exception 'FAIL: yayında değil'; end if;
  if exists (select 1 from public.stories where title in ('Regl gecikmesi','Late period') and (status <> 'published' or approved_by is null)) then raise exception 'FAIL: hikâye yayında değil'; end if;
  raise notice 'OK: içerik yayında';
end $$;
