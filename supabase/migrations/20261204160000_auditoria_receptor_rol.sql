-- =============================================================================
-- ChangAr · Rol real del receptor en auditoría
--
-- El primer backfill asumió que quien proponía una especialidad siempre era
-- trabajador. Los administradores también pueden crear especialidades, así que
-- el rol debe salir del perfil del receptor.
--
-- Se conserva la función anterior como helper interno y se envuelve para
-- corregir el rol/nombre de cualquier receptor que sea un usuario existente.
-- =============================================================================

alter function public.auditoria_objetivo(text, jsonb, uuid, jsonb, text)
  rename to auditoria_objetivo_base;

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

  if v_result->>'receptor_tipo' = 'usuario'
     and nullif(v_result->>'receptor_id', '') is not null then
    v_perfil := public.auditoria_perfil_datos(
      (v_result->>'receptor_id')::uuid
    );

    -- Si el perfil todavía existe, su rol es la fuente de verdad.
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

-- Corregir los eventos ya guardados con el rol actual del perfil receptor.
update public.auditoria a
set receptor_rol = p.rol::text,
    receptor_nombre = coalesce(
      nullif(btrim(concat_ws(' ', p.nombre, p.apellido)), ''),
      p.email,
      a.receptor_nombre
    )
from public.perfiles p
where a.receptor_tipo = 'usuario'
  and a.receptor_id = p.id
  and (
    a.receptor_rol is distinct from p.rol::text
    or a.receptor_nombre is null
    or a.receptor_nombre = ''
  );

revoke all on function public.auditoria_objetivo_base(text, jsonb, uuid, jsonb, text)
  from public, anon, authenticated;
revoke all on function public.auditoria_objetivo(text, jsonb, uuid, jsonb, text)
  from public, anon, authenticated;
