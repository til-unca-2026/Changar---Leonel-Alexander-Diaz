-- =============================================================================
-- ChangAr · Vínculo de especialidades pendientes
-- El trabajador puede asociarse a una especialidad propia mientras está
-- pendiente de aprobación. Sigue oculta en el perfil público y en búsquedas
-- hasta que el admin la apruebe.
-- =============================================================================

create or replace function public.tg_validar_subarea_trabajador()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
      from public.trabajador_oficios t
      join public.oficios o
        on o.id = t.oficio_id
       and o.estado = 'activo'
      join public.oficio_subareas s
        on s.oficio_id = t.oficio_id
       and (
         s.estado = 'activo'
         or (s.estado = 'pendiente' and s.creado_por = new.trabajador_id)
       )
     where t.trabajador_id = new.trabajador_id
       and s.id = new.subarea_id
  ) then
    raise exception 'subarea_no_disponible';
  end if;

  return new;
end $$;
