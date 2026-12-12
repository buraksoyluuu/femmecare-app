-- Hata izleme: aynı hatalar gruplanır (panel "Hatalar" + günlük GitHub özeti). Kişisel/sağlık verisi yok.
create or replace function public.error_groups(p_hours int default 24)
returns table (sig text, sample text, screen text, n bigint, users bigint, fatal bigint, versions text[], platforms text[], first_seen timestamptz, last_seen timestamptz)
language sql stable security definer set search_path = public as $$
  select left(regexp_replace(e.message, '[0-9a-f]{8}-[0-9a-f-]{27}|\d+', '#', 'g'), 160) as sig,
         (array_agg(e.message order by e.created_at desc))[1],
         (array_agg(e.screen order by e.created_at desc))[1],
         count(*), count(distinct e.user_id), count(*) filter (where e.fatal),
         array_agg(distinct e.app_version), array_agg(distinct e.platform),
         min(e.created_at), max(e.created_at)
    from public.client_errors e
   where e.created_at > now() - make_interval(hours => greatest(1, least(p_hours, 24 * 90)))
     and (public.has_role('admin') or coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role')
   group by 1
   order by count(*) desc
   limit 100;
$$;
revoke all on function public.error_groups(int) from public, anon;
grant execute on function public.error_groups(int) to authenticated, service_role;
