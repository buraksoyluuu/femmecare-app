-- 1) Topluluktaki demo ("Örnek paylaşım · FemmeCare ekibi") içeriği kaldırılır (Burak, 12 Aralık).
--    Demo kullanıcılar app_metadata.demo = true; giriş yapamazlar. Gönderileri (yanıt/beğeniler cascade),
--    gerçek gönderilere yazdıkları yanıtlar ve topluluk üyelikleri silinir (giriş yapamayan auth kayıtları kalır).
create or replace view pg_temp._demo_users as
  select id from auth.users where coalesce((raw_app_meta_data->>'demo')::boolean, false);

delete from public.replies where author_id in (select id from pg_temp._demo_users);
delete from public.posts where author_id in (select id from pg_temp._demo_users);
delete from public.post_likes where user_id in (select id from pg_temp._demo_users);
delete from public.reports where target_id not in (select id from public.posts) and target_id not in (select id from public.replies);
delete from public.community_members where user_id in (select id from pg_temp._demo_users);

-- Kalan gönderilerin sayaçları yeniden hesaplanır.
update public.posts p set
  reply_count = (select count(*) from public.replies r where r.post_id = p.id and r.status = 'published' and r.deleted_at is null),
  like_count  = (select count(*) from public.post_likes l where l.post_id = p.id);

-- 2) ⚕️ İçerik onayı: genel "kılavuz" ibaresi yerine onaylayan hekim (Burak Soylu, 12 Aralık 2026).
update public.articles set approved_by = 'Dr. Burak Soylu', approved_at = coalesce(approved_at, now())
  where approved_by is null or approved_by = 'Klinik kılavuzlara göre gözden geçirildi';
update public.stories set approved_by = 'Dr. Burak Soylu', approved_at = coalesce(approved_at, now())
  where approved_by is null or approved_by = 'Klinik kılavuzlara göre gözden geçirildi';
