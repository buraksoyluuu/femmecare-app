-- Platform: roller, içerik onayı, topluluk kalkanı, Luna kotası, partner, hesap silme.
\set QUIET 1
\pset tuples_only on
\o /dev/null
\set ON_ERROR_STOP 1
create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', msg; end if; raise notice 'OK: %', msg; end $$;
create function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), false); end $$;

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('a0000000-0000-0000-0000-000000000001', 'admin@x.co', now(), now() - interval '60 days'),
  ('a0000000-0000-0000-0000-000000000002', 'expert@x.co', now(), now()),
  ('a0000000-0000-0000-0000-000000000003', 'member@x.co', now(), now() - interval '40 days'),
  ('a0000000-0000-0000-0000-000000000004', 'new@x.co', now(), now()),
  ('a0000000-0000-0000-0000-000000000005', 'unverified@x.co', null, now());
insert into auth.users (id, is_anonymous) values ('a0000000-0000-0000-0000-000000000009', true);

set role authenticated;

-- Roller
select pg_temp.as_user('a0000000-0000-0000-0000-000000000005');
do $$ begin perform public.claim_first_admin('X'); raise exception 'FAIL'; exception when insufficient_privilege then raise notice 'OK: doğrulanmamış e-posta admin olamaz'; end $$;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
select public.claim_first_admin('Burak');
select pg_temp.ok((public.my_staff()->>'role') = 'admin', 'ilk admin');
select public.admin_set_staff('expert@x.co', 'expert', 'Ayşe Yılmaz', 'Op. Dr.');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000002');
do $$ begin perform public.claim_first_admin('Y'); raise exception 'FAIL'; exception when insufficient_privilege then raise notice 'OK: ikinci claim reddedilir'; end $$;
do $$ begin perform public.admin_set_staff('new@x.co', 'admin', 'Z', null); raise exception 'FAIL'; exception when insufficient_privilege then raise notice 'OK: uzman rol veremez'; end $$;

-- İçerik: admin (editör yetkisi) yazar, uzman onaylar, admin yayınlar
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
insert into public.articles (slug, locale, category, title, body, approved_by, approved_at) values ('kramp', 'tr', 'relief', 'Kramp rehberi', 'gövde', 'Sahte', now());
select pg_temp.ok((select approved_by is null from public.articles where slug = 'kramp'), 'istemci onay yazamaz');
do $$ begin update public.articles set status = 'published' where slug = 'kramp'; raise exception 'FAIL'; exception when check_violation then raise notice 'OK: onaysız yayın engellenir'; end $$;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000002');
update public.articles set approved_at = now() where slug = 'kramp';
select pg_temp.ok((select approved_by = 'Ayşe Yılmaz, Op. Dr.' and approver_id is not null from public.articles where slug = 'kramp'), 'uzman onayı kimlikten yazılır');
do $$ begin insert into public.articles (slug, locale, category, title, body) values ('u', 'tr', 'c', 'Uzman yazısı', 'b'); raise exception 'FAIL'; exception when insufficient_privilege then raise notice 'OK: uzman yeni içerik ekleyemez'; end $$;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
update public.articles set status = 'published' where slug = 'kramp';
select pg_temp.ok((select published_at is not null from public.articles where slug = 'kramp'), 'yayın tarihi otomatik');
update public.articles set body = 'değişti' where slug = 'kramp';
select pg_temp.ok((select status = 'review' and approved_at is null from public.articles where slug = 'kramp'), 'metin değişince onay düşer, yayından çekilir');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
do $$ begin update public.articles set status = 'draft' where slug = 'kramp'; if found then raise exception 'FAIL'; end if; raise notice 'OK: üye içerik güncelleyemez'; end $$;
do $$ begin update public.profiles set display_name = 'Üye' where id = auth.uid(); raise notice 'OK: profil ayarı güncellenir'; end $$;
do $$ begin update public.profiles set consent_version = 'x' where id = auth.uid(); raise exception 'FAIL'; exception when insufficient_privilege then raise notice 'OK: rıza sütunu istemciye kapalı'; end $$;
do $$ begin update public.app_settings set value = '{}' where key = 'donation'; if found then raise exception 'FAIL'; end if; raise notice 'OK: üye ayar değiştiremez'; end $$;

-- Topluluk
select pg_temp.as_user('a0000000-0000-0000-0000-000000000009');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Merhaba herkese nasılsınız')->>'code') = 'account_required', 'misafir yazamaz');
select pg_temp.ok(jsonb_typeof(public.get_feed()) = 'array', 'misafir okur');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000005');
select pg_temp.ok((public.create_reply(gen_random_uuid(), 'merhaba')->>'code') = 'verify_email', 'e-posta doğrulaması gerekir');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Merhaba herkese nasılsınız')->>'code') = 'rules', 'önce kural onayı');
select pg_temp.ok((public.accept_community_rules('ye')->>'code') = 'alias_invalid', 'takma ad doğrulanır');
select pg_temp.ok((public.accept_community_rules('yeni_uye')->>'ok')::boolean, 'kural onayı');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Merhaba herkese nasılsınız')->>'status') = 'pending', 'L1 konusu ön-moderasyona düşer');

-- Üye L2 (eski hesap, 3 onaylı yazı)
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select public.accept_community_rules('deneyimli');
reset role;
update public.community_members set created_at = now() - interval '40 days', approved_count = 5 where alias = 'deneyimli';
set role authenticated;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select pg_temp.ok((public.my_community_status()->>'level')::int = 2, 'seviye 2');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Beni ara 0532 123 45 67')->>'code') = 'pii', 'telefon engellenir');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Dr. Mehmet çok iyiydi tavsiye ederim')->>'status') = 'pending', 'doktor adı incelemeye');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Artık yaşamak istemiyorum bazen')->>'status') = 'crisis_hold', 'kriz içeriği yayınlanmaz');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Regl ağrısı için ne yapıyorsunuz?')->>'status') = 'published', 'normal gönderi yayında');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'cycle'), 'Bugün de bir soru sormak istiyorum')->>'code') = 'rate', 'L2 günde 3 konu');
select pg_temp.ok((public.create_post((select id from public.community_groups where slug = 'loss'), 'Paylaşmak istediğim bir şey var')->>'code') = 'rate', 'hassas grup da sınırlı');
reset role;
select pg_temp.ok((select count(*) = 1 from public.moderation_alerts where kind = 'crisis'), 'kriz alarmı');
\o
\pset tuples_only on
select id as regl from public.posts where body like 'Regl ağrısı%' \gset
\o /dev/null
set role authenticated;

-- Yeni üye yanıtı ön moderasyona
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.create_reply(:'regl', 'Sıcak su torbası iyi geliyor')->>'status') = 'pending', 'ilk 3 yanıt incelemede');
select pg_temp.ok(jsonb_array_length(public.get_post(:'regl')->'replies') = 1, 'yazar kendi bekleyen yanıtını görür');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select pg_temp.ok(jsonb_array_length(public.get_post(:'regl')->'replies') = 0, 'başkası göremez');
do $$ begin perform 1 from public.posts; if found then raise exception 'FAIL'; end if; raise notice 'OK: üye tabloyu doğrudan okuyamaz'; end $$;
select pg_temp.ok((public.toggle_like(:'regl')->>'liked')::boolean, 'beğeni');

-- Moderatör (admin)
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
select public.mod_decide('reply', (select id from public.replies where status = 'pending' order by created_at desc limit 1), 'approve');
reset role;
select pg_temp.ok((select reply_count = 1 from public.posts where body like 'Regl ağrısı%'), 'onay sonrası sayaç');
set role authenticated;
select public.mod_sanction('a0000000-0000-0000-0000-000000000004', 2, 'Kaba dil');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.create_reply(:'regl', 'Tekrar merhaba')->>'code') = 'muted', '24 sa susturma');
select pg_temp.ok((public.submit_appeal((public.my_community_status()->'sanctions'->0->>'id')::uuid, 'Yanlış anlaşıldı')->>'ok')::boolean, 'itiraz');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
select public.mod_resolve_appeal((select id from public.sanctions limit 1), true);
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.my_community_status()->>'muted_until') is null, 'kabul edilen itiraz susturmayı kaldırır');

-- Şikâyet: 3 şikâyet → incelemeye
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004'); select public.report_content('post', :'regl', 'spam');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000002'); select public.report_content('post', :'regl', 'spam');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000005'); select public.report_content('post', :'regl', 'spam');
reset role;
select pg_temp.ok((select status = 'held' from public.posts where body like 'Regl ağrısı%'), '3 şikâyet incelemeye alır');
set role authenticated;

-- Luna kotası
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select pg_temp.ok((public.luna_quota()->>'limit')::int = 2, 'ücretsiz 2 soru');
reset role;
select pg_temp.ok(public.luna_consume('a0000000-0000-0000-0000-000000000003') and public.luna_consume('a0000000-0000-0000-0000-000000000003'), 'iki soru');
select pg_temp.ok(not public.luna_consume('a0000000-0000-0000-0000-000000000003'), 'üçüncü soru reddedilir');
set role authenticated;
select public.luna_claim_bonus(); select public.luna_claim_bonus();
select pg_temp.ok((public.luna_quota()->>'limit')::int = 3, 'video bonusu günde 1');
reset role;
select pg_temp.ok(public.luna_consume('a0000000-0000-0000-0000-000000000003'), 'bonus soru');

-- Partner + PRO paylaşımı
set role authenticated;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000009');
select pg_temp.ok((public.create_partner_invite()->>'code') = 'account_required', 'partner hesap ister');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
create temp table inv as select public.create_partner_invite()->>'code' as code;
select pg_temp.ok((select char_length(code) = 6 from inv), 'davet kodu');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.accept_partner_invite((select lower(code) from inv))->>'ok')::boolean, 'davet kabul (büyük/küçük harf duyarsız)');
reset role;
insert into public.entitlements (user_id, source, expires_at) values ('a0000000-0000-0000-0000-000000000003', 'revenuecat', now() + interval '30 days');
insert into public.daily_logs (user_id, log_date, entries) values ('a0000000-0000-0000-0000-000000000003', current_date, '{"mood.happy":1,"cramp":2,"sex.protected":1}');
set role authenticated;
select pg_temp.ok((public.my_entitlements()->>'pro')::boolean, 'tek abonelik iki kişi');
select pg_temp.ok(public.partner_snapshot()->'recent' = 'null'::jsonb, 'varsayılan: ruh hali paylaşılmaz');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select public.set_partner_share(true, true, true);
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.partner_snapshot()->'recent'->0->'entries') = '{"mood.happy":1,"cramp":2}'::jsonb, 'cinsel kayıtlar asla paylaşılmaz');
select public.unlink_partner();
select pg_temp.ok(not (public.my_entitlements()->>'pro')::boolean, 'ayrılınca PRO düşer');

-- Rozetler
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select pg_temp.ok(public.check_badges()->'new' ? 'first_log', 'ilk kayıt rozeti');
reset role;
insert into public.stories (id, topic, locale, title, slides)
select gen_random_uuid(), 'forYou', 'tr', 'h' || g, '[{"text":"x"}]'::jsonb from generate_series(1, 5) g;
insert into public.story_views (user_id, story_id) select 'a0000000-0000-0000-0000-000000000003', id from public.stories where title ~ '^h[0-9]$';
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select pg_temp.ok((select (r->'new' ? 'stories_5') and not (r->'new' ? 'stories_20') and (r->>'stories')::int >= 5 from (select public.check_badges() r) x), '5 hikâye rozeti');
insert into public.notification_opens (kind, deeplink, source, cold_start) values ('exerciseKegel', '/tools/kegel', 'local', true);
reset role;
select pg_temp.ok((select count(*) = 1 from public.notification_opens) and not exists (select 1 from information_schema.columns where table_name = 'notification_opens' and column_name = 'user_id'), 'bildirim açılışı kaydedilir, kullanıcıya bağlanmaz');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select pg_temp.ok((select count(*) = 0 from public.notification_open_stats()), 'özet yalnızca admin');

-- Hesap silme: yanıtlanmış gönderi "silindi" olarak kalır
select pg_temp.as_user('a0000000-0000-0000-0000-000000000003');
select public.delete_my_account();
reset role;
select pg_temp.ok((select count(*) = 1 and bool_and(deleted_at is not null and author_id is null and body = '') from public.posts p where reply_count > 0 and not exists (select 1 from auth.users u where u.id = p.author_id and (u.raw_app_meta_data->>'demo')::boolean)), 'yanıtlı gönderi iz bırakır');
select pg_temp.ok((select count(*) = 0 from public.posts where author_id = 'a0000000-0000-0000-0000-000000000003'), 'diğer gönderiler silinir');
select pg_temp.ok((select count(*) = 0 from public.entitlements), 'haklar silinir');

-- Panel
set role authenticated;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000001');
select pg_temp.ok((public.admin_stats()->>'crisis_open')::int >= 1, 'panel özeti');
select pg_temp.ok(jsonb_typeof(public.mod_queue()) = 'array', 'moderasyon kuyruğu');
select pg_temp.ok((public.admin_grant_pro('new@x.co', 30)->>'ok')::boolean, 'PRO hediye');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok((public.my_entitlements()->>'pro')::boolean, 'hediye PRO aktif');
do $$ begin perform public.admin_stats(); raise exception 'FAIL'; exception when insufficient_privilege then raise notice 'OK: üye panel özetini göremez'; end $$;

-- Engelleme: engellenen yazarın gönderisi akışta ve detayda görünmez
reset role;
insert into public.posts (id, group_id, author_id, body, status)
values ('b0000000-0000-0000-0000-0000000000b1', (select id from public.community_groups where not sensitive limit 1), 'a0000000-0000-0000-0000-000000000002', 'engel testi', 'published');
set role authenticated;
select pg_temp.as_user('a0000000-0000-0000-0000-000000000004');
select pg_temp.ok(public.get_post('b0000000-0000-0000-0000-0000000000b1') is not null, 'engellemeden önce görünür');
select pg_temp.ok((public.block_author('post', 'b0000000-0000-0000-0000-0000000000b1')->>'ok')::boolean, 'yazar engellenir');
select pg_temp.ok(public.get_post('b0000000-0000-0000-0000-0000000000b1') is null, 'engellenen gönderi açılmaz');
select pg_temp.ok(not public.get_feed() @> '[{"id":"b0000000-0000-0000-0000-0000000000b1"}]', 'engellenen gönderi akışta yok');
select pg_temp.ok(public.my_block_count() = 1, 'engel sayısı');
select public.unblock_all();
select pg_temp.ok(public.get_post('b0000000-0000-0000-0000-0000000000b1') is not null, 'engel kaldırılınca geri gelir');
select pg_temp.as_user('a0000000-0000-0000-0000-000000000002');
select pg_temp.ok((public.block_author('post', 'b0000000-0000-0000-0000-0000000000b1')->>'code') = 'self', 'kendini engelleyemez');

-- B-35: örnek (demo) yazar 'sample' bayrağıyla döner
reset role;
do $$
declare v uuid := gen_random_uuid();
begin
  insert into auth.users (id, raw_app_meta_data) values (v, '{"demo":true}');
  if not (public.author_json(v, false)->>'sample')::boolean then raise exception 'sample flag missing'; end if;
  if (public.author_json(gen_random_uuid(), false)->>'sample')::boolean then raise exception 'sample flag wrong'; end if;
end $$;
