-- =============================================================================
-- ChangAr · Ficha de cuenta para administración
--
-- Devuelve los datos de perfil, el email real de autenticación, metadatos de
-- acceso y un resumen de actividad. Mantiene la jerarquía vigente:
--   - admin normal: solo clientes y trabajadores.
--   - superadmin: todos, incluidos administradores.
-- =============================================================================

create or replace function public.admin_obtener_usuario(p_perfil_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_perfil perfiles%rowtype;
  v_auth   auth.users%rowtype;
begin
  if not es_admin() then raise exception 'sin_permiso'; end if;

  select * into v_perfil from perfiles where id = p_perfil_id;
  if not found then raise exception 'usuario_no_encontrado'; end if;

  if v_perfil.rol = 'admin' and not es_superadmin() then
    raise exception 'sin_permiso';
  end if;

  select * into v_auth from auth.users where id = p_perfil_id;

  return jsonb_build_object(
    'id', v_perfil.id,
    'nombre', v_perfil.nombre,
    'apellido', v_perfil.apellido,
    'email', coalesce(v_auth.email, v_perfil.email),
    'email_perfil', v_perfil.email,
    'rol', v_perfil.rol,
    'activo', v_perfil.activo,
    'baneado_hasta', v_perfil.baneado_hasta,
    'es_superadmin', v_perfil.es_superadmin,
    'created_at', v_perfil.created_at,
    'auth_created_at', v_auth.created_at,
    'last_sign_in_at', v_auth.last_sign_in_at,
    'email_confirmed_at', v_auth.email_confirmed_at,
    'phone', v_auth.phone,
    'provider', v_auth.raw_app_meta_data->>'provider',
    'marcas', (
      select count(*) from marcas_advertencia m where m.perfil_id = p_perfil_id
    ),
    'reportes_pendientes', (
      select count(*) from reportes r
      where r.perfil_id = p_perfil_id and r.estado = 'pendiente'
    ),
    'solicitudes_cliente', (
      select count(*) from solicitudes s where s.cliente_id = p_perfil_id
    ),
    'solicitudes_directas_recibidas', (
      select count(*) from solicitudes s where s.trabajador_destino_id = p_perfil_id
    ),
    'propuestas_enviadas', (
      select count(*) from propuestas p where p.trabajador_id = p_perfil_id
    ),
    'contrataciones_cliente', (
      select count(*) from contrataciones c where c.cliente_id = p_perfil_id
    ),
    'contrataciones_trabajador', (
      select count(*) from contrataciones c where c.trabajador_id = p_perfil_id
    ),
    'portfolio_fotos', (
      select count(*) from portfolio_fotos f where f.trabajador_id = p_perfil_id
    ),
    'oficios', coalesce((
      select jsonb_agg(o.nombre order by o.nombre)
      from trabajador_oficios t
      join oficios o on o.id = t.oficio_id
      where t.trabajador_id = p_perfil_id
    ), '[]'::jsonb),
    'especialidades', coalesce((
      select jsonb_agg(s.nombre order by s.nombre)
      from trabajador_subareas ts
      join oficio_subareas s on s.id = ts.subarea_id
      where ts.trabajador_id = p_perfil_id and s.estado = 'activo'
    ), '[]'::jsonb)
  );
end $$;

revoke execute on function public.admin_obtener_usuario(uuid) from public;
revoke execute on function public.admin_obtener_usuario(uuid) from anon;
grant execute on function public.admin_obtener_usuario(uuid) to authenticated;
