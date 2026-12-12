-- 3. içerik paketi: 19 makale × TR/EN eklendi, kategori ve modlar geçerli.
do $$ begin
  if (select count(*) from public.articles where slug in ('pkos-ve-gebelik','pcos-and-pregnancy','dogum-sonrasi-dogurganlik','fertility-after-birth','erken-menopoz','early-menopause')) <> 6 then raise exception 'FAIL: gap makaleleri yok'; end if;
  if (select count(*) from public.articles where slug = 'pelvik-taban-egzersizleri' and modes @> '{cycle,ttc,pregnancy,perimenopause}') <> 1 then raise exception 'FAIL: modlar'; end if;
  raise notice 'OK: boş kategori paketi';
end $$;
