-- Uçtan uca testte bulunan şema kaymaları (5 Ara 2026):
-- 1) luna_messages.thread_id, daha önce uygulanmış bir migration dosyasına sonradan eklendiği için veritabanına hiç gelmedi.
--    Sonuç: Luna yanıt veriyor ama sohbet kaydedilemiyor/okunamıyor (ekranda hiçbir şey görünmüyor, soru hakkı düşüyor).
-- 2) notifications / push_tokens tablolarına authenticated için SELECT yetkisi verilmemişti (RLS politikası tek başına yetmez).
--    Sonuç: Bildirim Merkezi boş/hatalı.
alter table public.luna_messages add column if not exists thread_id uuid;
create index if not exists luna_messages_thread_idx on public.luna_messages (user_id, thread_id, id desc);

grant select on public.notifications to authenticated;
grant select on public.push_tokens to authenticated;
