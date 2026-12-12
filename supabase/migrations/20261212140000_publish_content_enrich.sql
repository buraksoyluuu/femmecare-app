-- ⚕️ 12 Aralık içerik paketi hekim onayıyla yayına alınır (Dr. Burak Soylu, 12.12.2026).
update public.articles set status = 'published', approved_by = 'Dr. Burak Soylu', approved_at = now(), published_at = coalesce(published_at, now())
 where status = 'draft' and slug in (
  'regl-gecikmesi','late-period','agir-regl-kanamasi','heavy-periods','endometriozis-nedir','what-is-endometriosis','pmdd',
  'folik-asit','folic-acid','ovulasyon-testleri','ovulation-tests','ikinci-trimester','second-trimester','ucuncu-trimester','third-trimester',
  'gebelikte-tarama-testleri','pregnancy-screening','dogum-sonrasi-ilk-haftalar','first-weeks-after-birth',
  'perimenopozda-ruh-hali','perimenopause-mood','perimenopozda-kemik-sagligi','bone-health-perimenopause',
  'hormon-tedavisi-sorular','hrt-questions','kaygi-ve-nefes','anxiety-and-breathing');
update public.stories s set status = 'published', approved_by = 'Dr. Burak Soylu', approved_at = now(), published_at = coalesce(s.published_at, now())
 where s.status = 'draft' and s.article_id in (select id from public.articles where approved_by = 'Dr. Burak Soylu' and status = 'published');
