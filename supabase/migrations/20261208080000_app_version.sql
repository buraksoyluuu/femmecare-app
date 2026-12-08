-- Zorunlu / isteğe bağlı güncelleme eşikleri (admin panelden ya da SQL ile değiştirilir).
insert into public.app_settings (key, value) values ('app_version', jsonb_build_object(
  'ios', jsonb_build_object('min', '1.0', 'latest', '1.0', 'store_url', 'https://apps.apple.com/app/id6819404717'),
  'android', jsonb_build_object('min', '1.0', 'latest', '1.0', 'store_url', 'https://play.google.com/store/apps/details?id=app.femmecare.pair')))
on conflict (key) do nothing;
