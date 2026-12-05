-- Topluluk: yeni üyeler konu açabilir; ilk 3 onaylı katkıya kadar gönderileri ön-moderasyondan geçer.
create or replace function public.community_gate(p_uid uuid, p_kind text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  u   record;
  m   public.community_members;
  lvl smallint;
  n   int;
begin
  if p_uid is null then return jsonb_build_object('ok', false, 'code', 'auth', 'http', 401); end if;
  select is_anonymous, email, email_confirmed_at into u from auth.users where id = p_uid;
  if coalesce(u.is_anonymous, true) then return jsonb_build_object('ok', false, 'code', 'account_required', 'http', 401); end if;
  if u.email is not null and u.email_confirmed_at is null then return jsonb_build_object('ok', false, 'code', 'verify_email', 'http', 403); end if;
  select * into m from public.community_members where user_id = p_uid;
  lvl := public.community_level(p_uid);
  if lvl < 9 then
    if m.user_id is null then return jsonb_build_object('ok', false, 'code', 'rules', 'http', 428); end if;
    if m.banned then return jsonb_build_object('ok', false, 'code', 'banned', 'http', 423); end if;
    if m.muted_until > now() then return jsonb_build_object('ok', false, 'code', 'muted', 'http', 423, 'until', m.muted_until); end if;
  end if;
  if p_kind = 'post' then
    -- Yeni üye artık engellenmez: konusu yayından önce moderasyona düşer (create_post → pending).
    select count(*) into n from public.posts where author_id = p_uid and created_at > now() - interval '1 day';
    if n >= (case when lvl = 2 then 3 when lvl = 3 then 10 else 50 end) then
      return jsonb_build_object('ok', false, 'code', 'rate', 'http', 429);
    end if;
  else
    select count(*) into n from public.replies where author_id = p_uid and created_at > now() - interval '1 day';
    if n >= (case when lvl = 1 then 5 when lvl = 2 then 30 else 100 end) then
      return jsonb_build_object('ok', false, 'code', 'rate', 'http', 429);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'level', lvl, 'approved', coalesce(m.approved_count, 0));
end $$;
