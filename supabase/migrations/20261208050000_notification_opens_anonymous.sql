-- App Privacy beyanıyla uyum: "Product Interaction — kimliğe bağlı değil". Bildirim açılışları kullanıcıya bağlanmadan tutulur.
drop policy "notification_opens: sahibi yazar" on public.notification_opens;
drop policy "notification_opens: sahibi ya da admin okur" on public.notification_opens;
alter table public.notification_opens drop column user_id;
create policy "notification_opens: oturumlu kullanıcı yazar" on public.notification_opens for insert to authenticated with check (true);
create policy "notification_opens: admin okur" on public.notification_opens for select to authenticated using (public.has_role('admin'));
