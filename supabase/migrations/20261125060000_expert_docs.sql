-- E5/I2 uzmana tahlil ve ultrason belgesi ekleme. Özel bucket; yol: <user_id>/<question_id>/<dosya>.
-- ⚖️ Sağlık verisi: kullanıcı açık onay verir (istemcide onay kutusu), yalnızca soru sahibi ve uzman ekip görür.
alter table public.expert_questions
  add column attachments text[] not null default '{}' check (cardinality(attachments) <= 3),
  add column docs_consent boolean not null default false;

/** Yüklenen belge yollarını soruya bağlar; yol kullanıcının kendi klasörü ve bu soru olmalı. */
create function public.attach_expert_docs(p_id uuid, p_paths text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); p text;
begin
  if not exists (select 1 from public.expert_questions where id = p_id and user_id = v_uid and status = 'open') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  foreach p in array coalesce(p_paths, '{}') loop
    if p not like v_uid::text || '/' || p_id::text || '/%' then raise exception 'bad path' using errcode = '22023'; end if;
  end loop;
  update public.expert_questions set attachments = p_paths[1:3], docs_consent = true where id = p_id;
end $$;
revoke all on function public.attach_expert_docs(uuid, text[]) from public, anon;
grant execute on function public.attach_expert_docs(uuid, text[]) to authenticated;

-- Storage (yerel test ortamında storage şeması yoksa atlanır).
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('expert-docs', 'expert-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/heic'])
    on conflict (id) do nothing;
    execute $p$create policy "expert-docs: sahibi yükler" on storage.objects for insert to authenticated
      with check (bucket_id = 'expert-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    execute $p$create policy "expert-docs: sahibi okur" on storage.objects for select to authenticated
      using (bucket_id = 'expert-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    execute $p$create policy "expert-docs: sahibi siler" on storage.objects for delete to authenticated
      using (bucket_id = 'expert-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    execute $p$create policy "expert-docs: uzman okur" on storage.objects for select to authenticated
      using (bucket_id = 'expert-docs' and public.has_role('expert'))$p$;
  end if;
end $$;
