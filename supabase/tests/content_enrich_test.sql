-- 12 Aralık içerik paketi: her topluluk grubunda en az 3 başlangıç sohbeti; yeni makale/hikâyeler taslak.
do $$ declare n int; begin
  select count(*) into n from public.community_groups g
   where (select count(*) from public.posts p join auth.users u on u.id = p.author_id
          where p.group_id = g.id and (u.raw_app_meta_data->>'demo')::boolean) < 3
     and g.slug in ('cycle','ttc','pregnancy','preg_t1','preg_t2','preg_t3','birth_prep','loss','pcos','pms','endo','peri','peri_hot','peri_sleep','peri_hrt','wellbeing');
  if n > 0 then raise exception 'FAIL: % grupta 3''ten az sohbet', n; end if;
  if (select count(*) from public.articles where slug in ('regl-gecikmesi','late-period') and status = 'draft') <> 2 then raise exception 'FAIL: makale taslak değil'; end if;
  if (select count(*) from public.stories where title = 'Regl gecikmesi' and article_id is not null) <> 1 then raise exception 'FAIL: hikâye-makale bağı'; end if;
  raise notice 'OK: içerik paketi';
end $$;
