-- =============================================================================
-- ChangAr · Objetivos y filtros de auditoría
--
-- Agrega una foto del actor y del receptor de cada movimiento para poder
-- mostrar una tabla clara (ejecutor, acción, receptor, fecha) y filtrar por
-- tipo de usuario, usuario específico y entidad.
--
-- Reglas de receptor:
--   - solicitud / publicación       → cliente dueño
--   - propuesta / postulación       → cliente si la envía el trabajador;
--                                     trabajador si la acepta/rechaza el cliente
--   - cuenta / perfil               → la cuenta afectada
--   - oficio                        → el oficio
--   - especialidad                  → el oficio; al aprobar/rechazar, el
--                                     trabajador que la propuso
--   - contratación / valoración     → la contraparte
--   - reporte / sanción / advertencia → la cuenta reportada/sancionada
--   - invitación                    → la invitación
--
-- Visibilidad:
--   - admin normal: eventos cuyo actor o receptor sea cliente/trabajador.
--   - superadmin: todos los eventos.
-- =============================================================================

alter table public.auditoria
  add column if not exists actor_rol        text,
  add column if not exists actor_nombre     text,
  add column if not exists entidad_tipo     text,
  add column if not exists receptor_tipo    text,
  add column if not exists receptor_id      uuid,
  add column if not exists receptor_rol     text,
  add column if not exists receptor_nombre  text;

comment on column public.auditoria.actor_rol is
  'Rol del actor al momento del evento (cliente, trabajador o admin).';
comment on column public.auditoria.actor_nombre is
  'Nombre legible del actor al momento del evento.';
comment on column public.auditoria.entidad_tipo is
  'Grupo de la entidad afectada: cuenta, publicación, postulación, oficio, etc.';
comment on column public.auditoria.receptor_tipo is
  'Tipo de receptor: usuario, oficio, invitacion o sistema.';
comment on column public.auditoria.receptor_id is
  'Id del usuario o del oficio que recibe el movimiento.';
comment on column public.auditoria.receptor_rol is
  'Rol del receptor cuando es un usuario.';
comment on column public.auditoria.receptor_nombre is
  'Nombre legible del receptor al momento del evento.';

create index if not exists auditoria_actor_rol_fecha_idx
  on public.auditoria (actor_rol, created_at desc);
create index if not exists auditoria_receptor_tipo_fecha_idx
  on public.auditoria (receptor_tipo, created_at desc);
create index if not exists auditoria_receptor_rol_fecha_idx
  on public.auditoria (receptor_rol, created_at desc);
create index if not exists auditoria_receptor_id_fecha_idx
  on public.auditoria (receptor_id, created_at desc);
create index if not exists auditoria_entidad_fecha_idx
  on public.auditoria (entidad_tipo, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers internos
-- ---------------------------------------------------------------------------
create or replace function public.auditoria_entidad_tipo(p_tabla text)
returns text
language sql
immutable
as $$
  select case p_tabla
    when 'perfiles' then 'cuenta'
    when 'perfiles_cliente' then 'cuenta'
    when 'perfiles_trabajador' then 'cuenta'
    when 'perfil_contacto' then 'cuenta'
    when 'trabajador_oficios' then 'cuenta'
    when 'trabajador_subareas' then 'cuenta'
    when 'portfolio_fotos' then 'cuenta'
    when 'solicitudes' then 'publicacion'
    when 'solicitud_fotos' then 'publicacion'
    when 'propuestas' then 'postulacion'
    when 'oficios' then 'oficio'
    when 'oficio_subareas' then 'especialidad'
    when 'contrataciones' then 'contratacion'
    when 'contratacion_evidencias' then 'contratacion'
    when 'valoraciones' then 'valoracion'
    when 'reportes' then 'reporte'
    when 'sanciones' then 'sancion'
    when 'marcas_advertencia' then 'advertencia'
    when 'invitaciones_admin' then 'invitacion'
    else 'sistema'
  end;
$$;

create or replace function public.auditoria_perfil_datos(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select jsonb_build_object(
       'nombre', coalesce(
         nullif(btrim(concat_ws(' ', p.nombre, p.apellido)), ''),
         p.email,
         'Usuario'
       ),
       'rol', p.rol::text
     )
       from public.perfiles p
      where p.id = p_id),
    jsonb_build_object('nombre', 'Usuario', 'rol', null)
  );
$$;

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
  v_tipo              text := 'sistema';
  v_id                uuid;
  v_rol               text;
  v_nombre            text := 'Sistema';
  v_perfil            jsonb;
  v_cliente_id        uuid;
  v_trabajador_id     uuid;
  v_sancionado        uuid;
  v_solicitud_id      uuid;
  v_creado_por        uuid;
  v_oficio_id         uuid;
  v_estado_anterior   text;
  v_estado_nuevo      text;
begin
  case p_tabla
    when 'perfiles' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'id', '')::uuid;
      v_nombre := coalesce(
        nullif(btrim(concat_ws(' ', p_fila->>'nombre', p_fila->>'apellido')), ''),
        nullif(p_fila->>'email', ''),
        'Usuario'
      );
      v_rol := nullif(p_fila->>'rol', '');

    when 'perfiles_cliente' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'id', '')::uuid;
      v_rol := 'cliente';
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Cliente');

    when 'perfiles_trabajador' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'id', '')::uuid;
      v_rol := 'trabajador';
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Trabajador');

    when 'perfil_contacto' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'perfil_id', '')::uuid;
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      v_rol := nullif(v_perfil->>'rol', '');

    when 'solicitudes' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'cliente_id', '')::uuid;
      v_rol := 'cliente';
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Cliente');

    when 'solicitud_fotos' then
      v_solicitud_id := nullif(p_fila->>'solicitud_id', '')::uuid;
      select s.cliente_id into v_cliente_id
        from public.solicitudes s
       where s.id = v_solicitud_id;
      if v_cliente_id is not null then
        v_tipo := 'usuario';
        v_id := v_cliente_id;
        v_rol := 'cliente';
        v_perfil := public.auditoria_perfil_datos(v_cliente_id);
        v_nombre := coalesce(v_perfil->>'nombre', 'Cliente');
      end if;

    when 'propuestas' then
      v_solicitud_id := nullif(p_fila->>'solicitud_id', '')::uuid;
      v_trabajador_id := nullif(p_fila->>'trabajador_id', '')::uuid;
      select s.cliente_id into v_cliente_id
        from public.solicitudes s
       where s.id = v_solicitud_id;
      if p_actor = v_trabajador_id then
        v_id := v_cliente_id;
        v_rol := 'cliente';
      else
        v_id := v_trabajador_id;
        v_rol := 'trabajador';
      end if;
      if v_id is not null then
        v_tipo := 'usuario';
        v_perfil := public.auditoria_perfil_datos(v_id);
        v_nombre := coalesce(
          v_perfil->>'nombre',
          case when v_rol = 'cliente' then 'Cliente' else 'Trabajador' end
        );
      end if;

    when 'contrataciones' then
      v_cliente_id := nullif(p_fila->>'cliente_id', '')::uuid;
      v_trabajador_id := nullif(p_fila->>'trabajador_id', '')::uuid;
      v_sancionado := nullif(p_fila->>'sancionado', '')::uuid;
      if p_actor = v_cliente_id then
        v_id := v_trabajador_id;
        v_rol := 'trabajador';
      elsif p_actor = v_trabajador_id then
        v_id := v_cliente_id;
        v_rol := 'cliente';
      else
        v_id := coalesce(v_sancionado, v_cliente_id);
      end if;
      if v_id is not null then
        v_tipo := 'usuario';
        v_perfil := public.auditoria_perfil_datos(v_id);
        v_rol := coalesce(nullif(v_perfil->>'rol', ''), v_rol);
        v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      end if;

    when 'contratacion_evidencias' then
      select c.cliente_id, c.trabajador_id, c.sancionado
        into v_cliente_id, v_trabajador_id, v_sancionado
        from public.contrataciones c
       where c.id = nullif(p_fila->>'contratacion_id', '')::uuid;
      if p_actor = v_cliente_id then
        v_id := v_trabajador_id;
        v_rol := 'trabajador';
      elsif p_actor = v_trabajador_id then
        v_id := v_cliente_id;
        v_rol := 'cliente';
      else
        v_id := coalesce(v_sancionado, v_cliente_id);
      end if;
      if v_id is not null then
        v_tipo := 'usuario';
        v_perfil := public.auditoria_perfil_datos(v_id);
        v_rol := coalesce(nullif(v_perfil->>'rol', ''), v_rol);
        v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      end if;

    when 'valoraciones' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'destinatario_id', '')::uuid;
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      v_rol := nullif(v_perfil->>'rol', '');

    when 'reportes' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'perfil_id', '')::uuid;
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      v_rol := nullif(v_perfil->>'rol', '');

    when 'sanciones' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'perfil_id', '')::uuid;
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      v_rol := nullif(v_perfil->>'rol', '');

    when 'marcas_advertencia' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'perfil_id', '')::uuid;
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Usuario');
      v_rol := nullif(v_perfil->>'rol', '');

    when 'oficios' then
      v_tipo := 'oficio';
      v_id := nullif(p_fila->>'id', '')::uuid;
      v_nombre := coalesce(nullif(p_fila->>'nombre', ''), 'Oficio');

    when 'oficio_subareas' then
      v_creado_por := nullif(p_fila->>'creado_por', '')::uuid;
      v_oficio_id := nullif(p_fila->>'oficio_id', '')::uuid;
      v_estado_anterior := nullif(p_old->>'estado', '');
      v_estado_nuevo := nullif(p_fila->>'estado', '');
      if v_creado_por is not null and (
        p_accion = 'baja'
        or (
          p_accion = 'cambio'
          and p_old is not null
          and jsonb_exists(p_old, 'estado')
          and v_estado_anterior is distinct from v_estado_nuevo
          and v_estado_nuevo in ('activo', 'inactivo')
        )
      ) then
        v_tipo := 'usuario';
        v_id := v_creado_por;
        v_rol := 'trabajador';
        v_perfil := public.auditoria_perfil_datos(v_creado_por);
        v_nombre := coalesce(v_perfil->>'nombre', 'Trabajador');
      else
        v_tipo := 'oficio';
        v_id := v_oficio_id;
        v_nombre := public.auditoria_nombre_oficio(v_oficio_id);
      end if;

    when 'trabajador_oficios' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'trabajador_id', '')::uuid;
      v_rol := 'trabajador';
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Trabajador');

    when 'trabajador_subareas' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'trabajador_id', '')::uuid;
      v_rol := 'trabajador';
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Trabajador');

    when 'portfolio_fotos' then
      v_tipo := 'usuario';
      v_id := nullif(p_fila->>'trabajador_id', '')::uuid;
      v_rol := 'trabajador';
      v_perfil := public.auditoria_perfil_datos(v_id);
      v_nombre := coalesce(v_perfil->>'nombre', 'Trabajador');

    when 'invitaciones_admin' then
      v_tipo := 'invitacion';
      v_nombre := coalesce(nullif(p_fila->>'email', ''), 'Invitación');

    else
      v_tipo := 'sistema';
      v_nombre := 'Sistema';
  end case;

  if v_nombre is null or btrim(v_nombre) = '' then
    v_nombre := case v_tipo
      when 'oficio' then 'Oficio'
      when 'invitacion' then 'Invitación'
      when 'usuario' then 'Usuario'
      else 'Sistema'
    end;
  end if;

  return jsonb_build_object(
    'receptor_tipo', v_tipo,
    'receptor_id', v_id,
    'receptor_rol', v_rol,
    'receptor_nombre', v_nombre
  );
end $$;

-- ---------------------------------------------------------------------------
-- Trigger genérico enriquecido
-- ---------------------------------------------------------------------------
create or replace function public.tg_auditar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_fila         jsonb;
  v_old          jsonb;
  v_actor        uuid;
  v_actor_email  text;
  v_actor_rol    text;
  v_actor_nombre text;
  v_perfil       jsonb;
  v_id           uuid;
  v_accion       text;
  v_entidad_tipo text;
  v_objetivo     jsonb;
  v_detalle      jsonb := '{}'::jsonb;
  v_descripcion  text;
begin
  v_fila := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_old := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  v_accion := case tg_op when 'INSERT' then 'alta' when 'UPDATE' then 'cambio' else 'baja' end;

  v_actor := auth.uid();
  v_actor_email := nullif(auth.jwt()->>'email', '');

  -- El alta de perfil ocurre desde el trigger de auth.users, sin sesión:
  -- el actor es el usuario recién creado.
  if tg_op = 'INSERT' and tg_table_name = 'perfiles' then
    v_actor := nullif(v_fila->>'id', '')::uuid;
    v_actor_email := coalesce(v_actor_email, nullif(v_fila->>'email', ''));
  end if;

  if v_actor is not null then
    v_perfil := public.auditoria_perfil_datos(v_actor);
    v_actor_nombre := nullif(v_perfil->>'nombre', '');
    v_actor_rol := nullif(v_perfil->>'rol', '');
  end if;

  if tg_op = 'INSERT' and tg_table_name = 'perfiles' then
    v_actor_nombre := coalesce(
      nullif(btrim(concat_ws(' ', v_fila->>'nombre', v_fila->>'apellido')), ''),
      nullif(v_fila->>'email', ''),
      'Usuario'
    );
    v_actor_rol := nullif(v_fila->>'rol', '');
  end if;

  if v_actor_email is null and v_actor is not null then
    select email into v_actor_email from public.perfiles where id = v_actor;
  end if;

  v_id := nullif(v_fila->>'id', '')::uuid;
  if v_id is null then
    v_id := nullif(v_fila->>'perfil_id', '')::uuid;
  end if;
  if v_id is null and tg_table_name = 'trabajador_subareas' then
    v_id := nullif(v_fila->>'subarea_id', '')::uuid;
  end if;
  if v_id is null and tg_table_name = 'trabajador_oficios' then
    v_id := nullif(v_fila->>'oficio_id', '')::uuid;
  end if;
  if v_id is null and tg_table_name = 'solicitud_fotos' then
    v_id := nullif(v_fila->>'solicitud_id', '')::uuid;
  end if;

  v_entidad_tipo := public.auditoria_entidad_tipo(tg_table_name);
  v_objetivo := public.auditoria_objetivo(tg_table_name, v_fila, v_actor, v_old, v_accion);
  v_descripcion := public.auditoria_descripcion(tg_table_name, v_fila);

  if tg_op = 'UPDATE' then
    select coalesce(
      jsonb_object_agg(n.key, jsonb_build_object('antes', o.value, 'despues', n.value)),
      '{}'::jsonb
    )
      into v_detalle
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o on o.key = n.key
     where n.value is distinct from o.value
       and n.key not in (
         'created_at',
         'updated_at',
         'avatar_path',
         'storage_path',
         'token',
         'nombre_normalizado'
       );
  end if;

  insert into public.auditoria (
    usuario_id,
    actor_email,
    actor_rol,
    actor_nombre,
    accion,
    tabla,
    entidad_tipo,
    registro_id,
    receptor_tipo,
    receptor_id,
    receptor_rol,
    receptor_nombre,
    detalle,
    descripcion
  )
  values (
    v_actor,
    v_actor_email,
    v_actor_rol,
    v_actor_nombre,
    v_accion,
    tg_table_name,
    v_entidad_tipo,
    v_id,
    v_objetivo->>'receptor_tipo',
    nullif(v_objetivo->>'receptor_id', '')::uuid,
    nullif(v_objetivo->>'receptor_rol', ''),
    v_objetivo->>'receptor_nombre',
    v_detalle,
    v_descripcion
  );

  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- ---------------------------------------------------------------------------
-- Backfill de datos existentes
-- ---------------------------------------------------------------------------
update public.auditoria a
set actor_rol = p.rol::text,
    actor_nombre = coalesce(
      nullif(btrim(concat_ws(' ', p.nombre, p.apellido)), ''),
      p.email,
      'Usuario'
    )
from public.perfiles p
where p.id = a.usuario_id
  and (a.actor_rol is null or a.actor_nombre is null or a.actor_nombre = '');

update public.auditoria
set entidad_tipo = public.auditoria_entidad_tipo(tabla)
where entidad_tipo is null;

do $$
declare
  v_row  record;
  v_fila jsonb;
  v_old  jsonb;
  v_obj  jsonb;
begin
  for v_row in
    select id, tabla, registro_id, usuario_id, accion, detalle
      from public.auditoria
     where receptor_tipo is null
     order by created_at
  loop
    v_fila := null;
    v_old := null;

    -- Entidades con id propio.
    if v_row.tabla in (
      'perfiles',
      'perfiles_cliente',
      'perfiles_trabajador',
      'solicitudes',
      'propuestas',
      'oficios',
      'oficio_subareas',
      'contrataciones',
      'contratacion_evidencias',
      'valoraciones',
      'reportes',
      'sanciones',
      'marcas_advertencia',
      'invitaciones_admin',
      'portfolio_fotos',
      'solicitud_fotos'
    ) and v_row.registro_id is not null then
      begin
        execute format(
          'select to_jsonb(t) from public.%I t where t.id = $1',
          v_row.tabla
        )
          into v_fila
          using v_row.registro_id;
      exception
        when undefined_column or undefined_table then
          v_fila := null;
      end;
    end if;

    -- perfil_contacto no tiene id propio: su registro_id es el perfil.
    if v_fila is null and v_row.tabla = 'perfil_contacto' and v_row.registro_id is not null then
      v_fila := jsonb_build_object('perfil_id', v_row.registro_id);
    end if;

    -- Los vínculos históricos no guardaron el id de la fila.
    if v_fila is null and v_row.tabla in ('trabajador_oficios', 'trabajador_subareas') then
      if v_row.usuario_id is not null and exists (
        select 1
          from public.perfiles p
         where p.id = v_row.usuario_id
           and p.rol = 'trabajador'
      ) then
        v_fila := jsonb_build_object('trabajador_id', v_row.usuario_id);
      end if;
    end if;

    if v_fila is not null then
      if v_row.tabla = 'oficio_subareas'
         and v_row.accion = 'cambio'
         and jsonb_exists(v_row.detalle, 'estado') then
        v_old := jsonb_build_object(
          'estado', v_row.detalle->'estado'->>'antes'
        );
      end if;

      v_obj := public.auditoria_objetivo(
        v_row.tabla,
        v_fila,
        v_row.usuario_id,
        v_old,
        v_row.accion
      );

      update public.auditoria
      set receptor_tipo = v_obj->>'receptor_tipo',
          receptor_id = nullif(v_obj->>'receptor_id', '')::uuid,
          receptor_rol = nullif(v_obj->>'receptor_rol', ''),
          receptor_nombre = v_obj->>'receptor_nombre'
      where id = v_row.id;
    end if;
  end loop;
end $$;

-- Entidades eliminadas: recuperar el nombre desde la descripción histórica.
update public.auditoria
set receptor_tipo = 'oficio',
    receptor_nombre = coalesce(
      substring(descripcion from '^Oficio «(.*)»$'),
      'Oficio eliminado'
    )
where tabla = 'oficios'
  and receptor_tipo is null;

update public.auditoria
set receptor_tipo = 'usuario',
    receptor_nombre = coalesce(
      substring(descripcion from '^Cuenta de «(.*)»$'),
      'Cuenta eliminada'
    )
where tabla = 'perfiles'
  and receptor_tipo is null;

update public.auditoria
set receptor_tipo = 'oficio',
    receptor_nombre = coalesce(
      substring(descripcion from 'del oficio «(.*)»'),
      'Oficio eliminado'
    )
where tabla = 'oficio_subareas'
  and receptor_tipo is null;

update public.auditoria
set receptor_tipo = coalesce(receptor_tipo, 'sistema'),
    receptor_nombre = coalesce(
      receptor_nombre,
      case when receptor_tipo is null then 'Sistema' else 'Sin destinatario identificado' end
    )
where receptor_tipo is null
   or receptor_nombre is null;

-- ---------------------------------------------------------------------------
-- Lectura: admin normal ve movimientos de clientes/trabajadores (como actor
-- o receptor); superadmin ve todo.
-- ---------------------------------------------------------------------------
drop policy if exists "auditoria lectura" on public.auditoria;

create policy "auditoria lectura" on public.auditoria
  for select to authenticated using (
    es_admin()
    and (
      es_superadmin()
      or actor_rol in ('cliente', 'trabajador')
      or receptor_rol in ('cliente', 'trabajador')
      or exists (
        select 1
          from public.perfiles p
         where p.id = auditoria.usuario_id
           and p.rol in ('cliente', 'trabajador')
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Usuarios disponibles para los filtros de auditoría
-- ---------------------------------------------------------------------------
create or replace function public.admin_auditoria_usuarios()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not es_admin() then
    raise exception 'sin_permiso';
  end if;

  with visibles as (
    select a.*
      from public.auditoria a
     where es_superadmin()
        or a.actor_rol in ('cliente', 'trabajador')
        or a.receptor_rol in ('cliente', 'trabajador')
  ),
  usuarios as (
    select p.id, p.nombre, p.apellido, p.email, p.rol::text as rol
      from visibles v
      join public.perfiles p on p.id = v.usuario_id
    union
    select p.id, p.nombre, p.apellido, p.email, p.rol::text as rol
      from visibles v
      join public.perfiles p on p.id = v.receptor_id
     where v.receptor_tipo = 'usuario'
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', u.id,
        'nombre', u.nombre,
        'apellido', u.apellido,
        'email', u.email,
        'rol', u.rol
      )
      order by u.nombre, u.apellido, u.email
    ),
    '[]'::jsonb
  )
    into v_result
    from usuarios u;

  return v_result;
end $$;

-- ---------------------------------------------------------------------------
-- Los helpers son internos del trigger; no se exponen a la API.
-- ---------------------------------------------------------------------------
revoke all on function public.auditoria_entidad_tipo(text)
  from public, anon, authenticated;
revoke all on function public.auditoria_perfil_datos(uuid)
  from public, anon, authenticated;
revoke all on function public.auditoria_objetivo(text, jsonb, uuid, jsonb, text)
  from public, anon, authenticated;

revoke all on function public.admin_auditoria_usuarios()
  from public, anon;
grant execute on function public.admin_auditoria_usuarios()
  to authenticated;
