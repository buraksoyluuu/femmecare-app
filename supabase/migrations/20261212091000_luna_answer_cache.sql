-- Luna hazır soru önbelleği: öneri şablonlarının (ör. "Regl kramplarına evde ne iyi gelir?") yanıtı
-- mod + dil başına BİR KEZ üretilir ve saklanır; sonraki sorularda yapay zekâya istek atılmaz (maliyet 0).
-- Yalnızca kişisel veri içermeyen genel yanıtlar saklanır (sistem istemine kullanıcı bağlamı eklenmez).
-- ⚕️ Saklanan yanıtlar hekim tarafından gözden geçirilebilir (reviewed_at / reviewed_by); 'disabled' ile geri çekilir.
create table if not exists public.luna_answer_cache (
  cache_key   text primary key,            -- sha256(sürüm|dil|mod|soru metni)
  locale      text not null check (locale in ('tr', 'en')),
  mode        text not null,
  template    text not null,               -- istemcideki şablon kimliği (ör. cramp, srv-12)
  question    text not null,
  answer      text not null,
  hits        integer not null default 0,
  disabled    boolean not null default false,
  reviewed_at timestamptz,
  reviewed_by text,
  created_at  timestamptz not null default now()
);
alter table public.luna_answer_cache enable row level security;
-- Politika yok: yalnızca service role (luna-chat fonksiyonu) okur/yazar.

create or replace function public.luna_cache_hit(p_key text) returns void
language sql security definer set search_path = '' as $$
  update public.luna_answer_cache set hits = hits + 1 where cache_key = p_key;
$$;
revoke all on function public.luna_cache_hit(text) from public, anon, authenticated;
