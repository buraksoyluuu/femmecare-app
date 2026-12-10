-- Madde 9: "Gebe kalma ihtimali" göstergesi kullanıcı tercihi (null = yaşa göre otomatik: ≤19 gizli).
alter table public.profiles add column if not exists show_fertility_chance boolean;
