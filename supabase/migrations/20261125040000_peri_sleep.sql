-- PM2 çoklu tetikleyici + PM4 sabah uyku kontrolü.
alter table public.peri_events drop constraint peri_events_kind_check;
alter table public.peri_events add constraint peri_events_kind_check check (kind in ('hot_flash', 'night_sweat', 'sleep_check'));
alter table public.peri_events drop constraint peri_events_trigger_tag_check;
alter table public.peri_events add constraint peri_events_trigger_tag_check check (char_length(trigger_tag) <= 80);
alter table public.peri_events
  add column wakeups smallint check (wakeups between 0 and 3),   -- 3 = 3+
  add column quality smallint check (quality between 1 and 5);  -- uyku kalitesi
comment on column public.peri_events.intensity is 'hot_flash/night_sweat: 1 hafif · 2 orta · 3 şiddetli; sleep_check: gece terlemesi 1 yok · 2 hafif · 3 çok';
comment on column public.peri_events.trigger_tag is 'Virgülle ayrılmış tetikleyiciler (ör. coffee,stress)';

-- L7 Luna sohbet geçmişi: mesajlar sohbetlere (thread) ayrılır. Eski mesajlar thread_id = null ("önceki sohbet").
alter table public.luna_messages add column thread_id uuid;
create index luna_messages_thread_idx on public.luna_messages (user_id, thread_id, id desc);
