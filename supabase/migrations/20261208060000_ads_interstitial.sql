-- Tam ekran reklam (ürün kararı 2026-12-08): doğal geçiş anları, en az 3 dk arayla, günde ≤4, ilk oturumda yok.
-- Birim kimlikleri (unit_ios / unit_android) AdMob'da oluşturulunca bu ayara eklenir; boşken prod'da tam ekran reklam gösterilmez.
update public.app_settings
   set value = value || jsonb_build_object('interstitial', jsonb_build_object(
     'enabled', true, 'min_gap_sec', 180, 'max_per_day', 4, 'skip_first_session', true,
     'placements', jsonb_build_array('log_saved', 'story_done', 'article_done', 'exercise_done')))
 where key = 'ads';
