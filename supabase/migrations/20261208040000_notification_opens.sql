-- B-16: bildirim açılma analitiği (tip + hedef ekran). Sağlık içeriği yazılmaz; yalnızca bildirim anahtarı ve rota.
create table public.notification_opens (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (char_length(kind) <= 60),
  deeplink   text check (char_length(deeplink) <= 200),
  source     text not null check (source in ('local', 'remote')),
  cold_start boolean not null default false,
  created_at timestamptz not null default now()
);
create index notification_opens_kind_idx on public.notification_opens (kind, created_at desc);
alter table public.notification_opens enable row level security;
create policy "notification_opens: sahibi yazar" on public.notification_opens for insert to authenticated with check (user_id = auth.uid());
create policy "notification_opens: sahibi ya da admin okur" on public.notification_opens for select to authenticated using (user_id = auth.uid() or public.has_role('admin'));
grant insert on public.notification_opens to authenticated;
grant select on public.notification_opens to authenticated;

-- Admin özeti: son 30 gün tür bazında açılma sayısı.
create function public.notification_open_stats(p_days int default 30) returns table (kind text, opens bigint, cold_starts bigint)
language sql stable security definer set search_path = '' as $$
  select kind, count(*), count(*) filter (where cold_start) from public.notification_opens
   where public.has_role('admin') and created_at > now() - make_interval(days => p_days)
   group by kind order by 2 desc;
$$;
