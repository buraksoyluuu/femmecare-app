-- Figma C1/C6/C11: moda özel topluluk filtreleri (gebelikte trimester, perimenopozda konu, siklusta PMS/endometriozis).
insert into public.community_groups (slug, title_tr, title_en, emoji, modes, sensitive, sort, description_tr, description_en) values
  ('preg_t1',    '1. Trimester',          '1st trimester',      '🌱', '{pregnancy}', false, 10, 'İlk 13 hafta: bulantı, ilk muayeneler ve ilk heyecanlar.', 'Weeks 1–13: nausea, first appointments and first excitement.'),
  ('preg_t2',    '2. Trimester',          '2nd trimester',      '🍋', '{pregnancy}', false, 11, '14–27. haftalar: ilk tekmeler, detaylı ultrason ve şeker yükleme.', 'Weeks 14–27: first kicks, anatomy scan and glucose test.'),
  ('preg_t3',    '3. Trimester',          '3rd trimester',      '🍉', '{pregnancy}', false, 12, '28. haftadan doğuma: hastane çantası, sancılar ve doğum hazırlığı.', 'Week 28 to birth: hospital bag, contractions and birth prep.'),
  ('birth_prep', 'Doğuma hazırlık',       'Birth prep',         '🎒', '{pregnancy}', false, 13, 'Doğum planı, hastane çantası ve ilk günler üzerine.', 'Birth plans, hospital bags and the first days.'),
  ('peri_hot',   'Sıcak basması',         'Hot flashes',        '🔥', '{perimenopause}', false, 20, 'Sıcak basması ve gece terlemesiyle başa çıkma deneyimleri.', 'Coping with hot flashes and night sweats.'),
  ('peri_sleep', 'Uyku',                  'Sleep',              '🌙', '{perimenopause}', false, 21, 'Perimenopozda uyku sorunları ve işe yarayan alışkanlıklar.', 'Sleep problems in perimenopause and habits that help.'),
  ('peri_hrt',   'Hormon tedavisi',       'Hormone therapy',    '💊', '{perimenopause}', false, 22, 'HRT deneyimleri; tedavi kararı her zaman hekimle verilir.', 'HRT experiences; treatment decisions are always made with a doctor.'),
  ('pms',        'PMS',                   'PMS',                '🌙', '{cycle}', false, 30, 'Regl öncesi belirtiler ve rahatlatan yöntemler.', 'Premenstrual symptoms and what helps.'),
  ('endo',       'Endometriozis Destek',  'Endometriosis support', '🎗️', '{cycle,ttc}', false, 31, 'Endometriozis ile yaşayanlar için destek grubu.', 'A support group for people living with endometriosis.')
on conflict (slug) do nothing;
