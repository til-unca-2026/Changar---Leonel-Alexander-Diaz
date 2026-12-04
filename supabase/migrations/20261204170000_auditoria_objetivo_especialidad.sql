-- =============================================================================
-- ChangAr · Rol del receptor en especialidades
--
-- El wrapper anterior corregía el rol de cualquier receptor usuario. Eso podía
-- pisar el nombre nuevo de un perfil cuando el evento era una actualización de
-- cuenta. La única regla que necesita corrección es la de especialidades, donde
-- el rol del proponente puede ser trabajador o admin.
-- =============================================================================

create or replace function public.auditoria_objetivo(
  p_tabla text,
  p_fila jsonb,
  p_actor uuid,
  p_old jsonb default null,
  p_accion text default 'cambio'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
  v_perfil jsonb;
begin
  v_result := public.auditoria_objetivo_base(
    p_tabla,
    p_fila,
    p_actor,
    p_old,
    p_accion
  );

  if p_tabla = 'oficio_subareas'
     and v_result->>'receptor_tipo' = 'usuario'
     and nullif(v_result->>'receptor_id', '') is not null then
    v_perfil := public.auditoria_perfil_datos(
      (v_result->>'receptor_id')::uuid
    );

    if nullif(v_perfil->>'rol', '') is not null then
      v_result := jsonb_set(
        v_result,
        '{receptor_rol}',
        to_jsonb(v_perfil->>'rol'),
        true
      );
      v_result := jsonb_set(
        v_result,
        '{receptor_nombre}',
        to_jsonb(coalesce(v_perfil->>'nombre', v_result->>'receptor_nombre')),
        true
      );
    end if;
  end if;

  return v_result;
end $$;

revoke all on function public.auditoria_objetivo(text, jsonb, uuid, jsonb, text)
  from public, anon, authenticated;
