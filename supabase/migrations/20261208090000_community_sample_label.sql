-- B-35: Demo (örnek) gönderiler gerçek kullanıcı gibi görünmesin. Yazar JSON'una 'sample' bayrağı eklenir;
-- uygulama bu gönderileri "Örnek paylaşım · FemmeCare ekibi" etiketiyle gösterir.
create or replace function public.author_json(p_author uuid, p_anonymous boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when p_author is null then null
    when p_anonymous then jsonb_build_object('anonymous', true)
    else (select jsonb_build_object(
            'anonymous', false,
            'alias', coalesce(m.alias, s.display_name),
            'avatar', p.avatar,
            'role', s.role,
            'title', s.title,
            'sample', coalesce((u.raw_app_meta_data->>'demo')::boolean, false))
          from (select p_author as id) x
          left join public.community_members m on m.user_id = x.id
          left join public.profiles p on p.id = x.id
          left join public.staff s on s.user_id = x.id
          left join auth.users u on u.id = x.id)
  end
$$;
