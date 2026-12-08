-- Reklam ilk günden açık (ürün kararı 2026-12-08): ücretsiz kullanıcıya günde ≤3, yalnızca bağlamsal/kişiselleştirilmemiş.
update public.app_settings
   set value = jsonb_build_object('enabled', true, 'first_days_free', 0, 'max_per_day', coalesce((value->>'max_per_day')::int, 3))
 where key = 'ads';
