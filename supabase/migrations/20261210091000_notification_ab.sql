-- B-19: bildirim A/B metin testi + açılma oranı panosu (yaklaşık: planlanan ve vakti geçmiş bildirimler payda).
alter table public.notification_opens add column if not exists variant text check (variant in ('a', 'b'));

create table if not exists public.notification_plan (
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  notif_id text not null check (char_length(notif_id) <= 80),
  kind     text not null check (char_length(kind) <= 60),
  variant  text check (variant in ('a', 'b')),
  fire_at  timestamptz not null,
  primary key (user_id, notif_id, fire_at)
);
create index if not exists notification_plan_kind_idx on public.notification_plan (kind, fire_at desc);
alter table public.notification_plan enable row level security;
create policy "notification_plan: sahibi yazar" on public.notification_plan for insert to authenticated with check (user_id = auth.uid());
create policy "notification_plan: sahibi okur" on public.notification_plan for select to authenticated using (user_id = auth.uid() or public.has_role('admin'));
grant insert, select on public.notification_plan to authenticated;

-- Admin panosu: tür × varyant için planlanan (vakti geçmiş), açılan, oran.
create or replace function public.notification_ab_stats(p_days int default 30)
returns table (kind text, variant text, planned bigint, opens bigint, open_rate numeric)
language sql stable security definer set search_path = '' as $$
  with pl as (
    select kind, coalesce(variant, 'a') v, count(*) n from public.notification_plan
     where fire_at < now() and fire_at > now() - make_interval(days => p_days) group by 1, 2
  ), op as (
    select split_part(kind, ':', 1) k, coalesce(variant, 'a') v, count(*) n from public.notification_opens
     where created_at > now() - make_interval(days => p_days) and source = 'local' group by 1, 2
  )
  select pl.kind, pl.v, pl.n, coalesce(op.n, 0), round(100.0 * coalesce(op.n, 0) / nullif(pl.n, 0), 1)
    from pl left join op on op.k = pl.kind and op.v = pl.v
   where public.has_role('admin')
   order by pl.kind, pl.v;
$$;
revoke all on function public.notification_ab_stats(int) from public, anon;
grant execute on function public.notification_ab_stats(int) to authenticated;

-- Kullanıcı silinince plan kaydı cascade ile gider; 90 günden eskiler temizlenebilir.
