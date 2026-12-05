-- Gebelikte PMS / Regl 101 hikâyeleri gösterilmez; yeni hikâyelerin varsayılan modu döngü ailesidir.
update public.stories
   set modes = array_remove(modes, 'pregnancy'::public.tracking_mode)
 where topic in ('pms', 'period101') and 'pregnancy' = any(modes);

alter table public.stories alter column modes set default '{cycle,ttc}';
