-- Edge function (service_role) Luna sohbetini yazabilsin; varsayılan yetkiler projede daraltılmış olabilir.
grant select, insert, delete on public.luna_messages to service_role;
grant select, insert, update on public.luna_usage to service_role;
