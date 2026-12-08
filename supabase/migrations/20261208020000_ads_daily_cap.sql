-- Reklam artık Bugün + makale + topluluk akışında: günlük üst sınır 6 (ürün kararı 2026-12-08).
update public.app_settings set value = value || '{"max_per_day": 6}'::jsonb where key = 'ads';
