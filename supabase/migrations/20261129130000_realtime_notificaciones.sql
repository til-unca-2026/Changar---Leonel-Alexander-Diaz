-- Habilita Realtime para notificaciones in-app.
-- La tabla ya tiene RLS por usuario_id = auth.uid(), por lo que postgres_changes
-- solo entrega filas visibles para el usuario autenticado.
-- REPLICA IDENTITY FULL permite recibir el valor anterior en UPDATE (p.ej. leida).

alter table public.notificaciones replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
         from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'notificaciones'
     ) then
    alter publication supabase_realtime add table public.notificaciones;
  end if;
end $$;
