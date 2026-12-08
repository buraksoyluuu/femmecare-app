-- AdMob tam ekran (Geçiş) birimleri: iOS ve Android (gizli değil).
update public.app_settings
   set value = jsonb_set(jsonb_set(value, '{interstitial,unit_ios}', '"ca-app-pub-4872066441384078/9664538228"'),
                         '{interstitial,unit_android}', '"ca-app-pub-4872066441384078/5401859589"')
 where key = 'ads';
