-- =============================================================================
-- ChangAr · Detalle legible en auditoría
--
-- Agrega una descripción humana por evento y guarda el email del actor como
-- respaldo. El detalle técnico (diff de campos) se mantiene en `detalle`.
--
-- Las imágenes de portfolio/avatar y los archivos de storage no exponen rutas:
-- se excluyen `avatar_path`, `storage_path`, `token` y campos derivados.
-- =============================================================================

alter table public.auditoria
  add column if not exists descripcion text not null default '',
  add column if not exists actor_email text;

comment on column public.auditoria.descripcion is
  'Texto legible del movimiento: entidad, nombre y contexto relacionado.';
comment on column public.auditoria.actor_email is
  'Email del actor al momento del evento, para conservar identificación.';

-- ---------------------------------------------------------------------------
-- Helpers de nombres legibles
-- ---------------------------------------------------------------------------
create or replace function public.auditoria_nombre_perfil(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select nullif(btrim(concat_ws(' ', p.nombre, p.apellido)), '')
       from public.perfiles p
      where p.id = p_id),
    (select p.email from public.perfiles p where p.id = p_id),
    'Usuario'
  );
$$;

create or replace function public.auditoria_nombre_oficio(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select o.nombre from public.oficios o where o.id = p_id),
    'Oficio eliminado'
  );
$$;

create or replace function public.auditoria_nombre_subarea(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select s.nombre from public.oficio_subareas s where s.id = p_id),
    'Especialidad eliminada'
  );
$$;

create or replace function public.auditoria_subarea_contexto(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select '«' || s.nombre || '» del oficio «' || o.nombre || '»'
       from public.oficio_subareas s
       join public.oficios o on o.id = s.oficio_id
      where s.id = p_id),
    '«Especialidad eliminada»'
  );
$$;

create or replace function public.auditoria_titulo_solicitud(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select s.titulo from public.solicitudes s where s.id = p_id),
    'Solicitud eliminada'
  );
$$;

create or replace function public.auditoria_titulo_contratacion(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select s.titulo
       from public.contrataciones c
       join public.propuestas pr on pr.id = c.propuesta_id
       join public.solicitudes s on s.id = pr.solicitud_id
      where c.id = p_id),
    'Contratación'
  );
$$;

create or replace function public.auditoria_descripcion(p_tabla text, p_fila jsonb)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_estado text;
begin
  v_id := nullif(p_fila->>'id', '')::uuid;

  case p_tabla
    when 'perfiles' then
      return 'Cuenta de «' || coalesce(
        nullif(btrim(concat_ws(' ', p_fila->>'nombre', p_fila->>'apellido')), ''),
        nullif(p_fila->>'email', ''),
        'Usuario'
      ) || '»';

    when 'perfiles_cliente' then
      return 'Perfil de cliente de «' || public.auditoria_nombre_perfil(v_id) || '»';

    when 'perfiles_trabajador' then
      return 'Perfil profesional de «' || public.auditoria_nombre_perfil(v_id) || '»';

    when 'perfil_contacto' then
      return 'Teléfono de «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'perfil_id', '')::uuid
      ) || '»';

    when 'oficios' then
      return 'Oficio «' || coalesce(nullif(p_fila->>'nombre', ''), 'Oficio eliminado') || '»';

    when 'oficio_subareas' then
      v_estado := nullif(p_fila->>'estado', '');
      return 'Especialidad «' || coalesce(nullif(p_fila->>'nombre', ''), 'Especialidad eliminada') ||
        '» del oficio «' || public.auditoria_nombre_oficio(
          nullif(p_fila->>'oficio_id', '')::uuid
        ) || '»' ||
        case v_estado
          when 'pendiente' then ' (pendiente)'
          when 'inactivo' then ' (inactiva)'
          else ''
        end;

    when 'trabajador_oficios' then
      return 'Oficio «' || public.auditoria_nombre_oficio(
        nullif(p_fila->>'oficio_id', '')::uuid
      ) || '» asignado a «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'trabajador_id', '')::uuid
      ) || '»';

    when 'trabajador_subareas' then
      v_estado := (
        select s.estado::text
          from public.oficio_subareas s
         where s.id = nullif(p_fila->>'subarea_id', '')::uuid
      );
      return 'Especialidad ' || public.auditoria_subarea_contexto(
        nullif(p_fila->>'subarea_id', '')::uuid
      ) || ' asignada a «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'trabajador_id', '')::uuid
      ) || '»' ||
        case v_estado
          when 'pendiente' then ' (pendiente)'
          when 'inactivo' then ' (inactiva)'
          else ''
        end;

    when 'portfolio_fotos' then
      return 'Foto de portfolio de «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'trabajador_id', '')::uuid
      ) || '»';

    when 'solicitudes' then
      return 'Solicitud «' || coalesce(nullif(p_fila->>'titulo', ''), 'Solicitud eliminada') ||
        '» de «' || public.auditoria_nombre_perfil(
          nullif(p_fila->>'cliente_id', '')::uuid
        ) || '» (' || public.auditoria_nombre_oficio(
          nullif(p_fila->>'oficio_id', '')::uuid
        ) || ')';

    when 'solicitud_fotos' then
      return 'Foto de la solicitud «' || public.auditoria_titulo_solicitud(
        nullif(p_fila->>'solicitud_id', '')::uuid
      ) || '»';

    when 'propuestas' then
      return 'Propuesta de «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'trabajador_id', '')::uuid
      ) || '» para «' || public.auditoria_titulo_solicitud(
        nullif(p_fila->>'solicitud_id', '')::uuid
      ) || '»';

    when 'contrataciones' then
      return 'Contratación de «' || public.auditoria_titulo_solicitud((
        select pr.solicitud_id
          from public.propuestas pr
         where pr.id = nullif(p_fila->>'propuesta_id', '')::uuid
      )) || '» entre «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'cliente_id', '')::uuid
      ) || '» y «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'trabajador_id', '')::uuid
      ) || '»';

    when 'contratacion_evidencias' then
      return 'Evidencia de la contratación «' || public.auditoria_titulo_contratacion(
        nullif(p_fila->>'contratacion_id', '')::uuid
      ) || '»';

    when 'valoraciones' then
      return 'Valoración de «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'autor_id', '')::uuid
      ) || '» a «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'destinatario_id', '')::uuid
      ) || '»';

    when 'reportes' then
      return 'Reporte de «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'reportante_id', '')::uuid
      ) || '» contra «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'perfil_id', '')::uuid
      ) || '»' ||
        case
          when coalesce(p_fila->>'motivo', '') <> '' then ' · ' || (p_fila->>'motivo')
          else ''
        end;

    when 'sanciones' then
      return 'Sanción a «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'perfil_id', '')::uuid
      ) || '»' ||
        case
          when coalesce(p_fila->>'tipo', '') <> '' then
            ' (' || (p_fila->>'tipo') ||
            coalesce(', ' || nullif(p_fila->>'dias', '') || ' días', '') || ')'
          else ''
        end;

    when 'marcas_advertencia' then
      return 'Advertencia a «' || public.auditoria_nombre_perfil(
        nullif(p_fila->>'perfil_id', '')::uuid
      ) || '»' ||
        case
          when coalesce(p_fila->>'motivo', '') <> '' then ' · ' || (p_fila->>'motivo')
          else ''
        end;

    when 'invitaciones_admin' then
      return 'Invitación para «' || coalesce(
        nullif(p_fila->>'email', ''),
        nullif(btrim(concat_ws(' ', p_fila->>'nombre', p_fila->>'apellido')), ''),
        'invitado'
      ) || '»';

    else
      return initcap(replace(p_tabla, '_', ' '));
  end case;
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
  v_fila        jsonb;
  v_actor       uuid;
  v_actor_email text;
  v_id          uuid;
  v_detalle     jsonb := '{}'::jsonb;
  v_descripcion text;
begin
  v_fila := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;

  v_actor := auth.uid();
  v_actor_email := nullif(auth.jwt()->>'email', '');

  -- El alta de perfil ocurre desde el trigger de auth.users, sin sesión:
  -- el actor es el usuario recién creado.
  if tg_op = 'INSERT' and tg_table_name = 'perfiles' then
    v_actor := nullif(v_fila->>'id', '')::uuid;
    v_actor_email := coalesce(v_actor_email, nullif(v_fila->>'email', ''));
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
    accion,
    tabla,
    registro_id,
    detalle,
    descripcion
  )
  values (
    v_actor,
    v_actor_email,
    case tg_op when 'INSERT' then 'alta' when 'UPDATE' then 'cambio' else 'baja' end,
    tg_table_name,
    v_id,
    v_detalle,
    v_descripcion
  );

  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- ---------------------------------------------------------------------------
-- Backfill de datos existentes
-- ---------------------------------------------------------------------------
update public.auditoria a
set actor_email = p.email
from public.perfiles p
where p.id = a.usuario_id
  and coalesce(a.actor_email, '') = '';

-- Los dos eventos de prueba de la validación E2E no aportan información real.
delete from public.auditoria
where id in (
  '28333f21-baf5-4167-8d91-210c5b58a58c',
  '0a34f584-3f39-45cc-8030-1624d74f7f9c'
);

update public.auditoria a
set descripcion = 'Especialidad «' || s.nombre || '» del oficio «' || o.nombre || '»'
from public.oficio_subareas s
join public.oficios o on o.id = s.oficio_id
where a.tabla = 'oficio_subareas'
  and a.registro_id = s.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Oficio «' || o.nombre || '»'
from public.oficios o
where a.tabla = 'oficios'
  and a.registro_id = o.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Cuenta de «' || coalesce(
  nullif(btrim(concat_ws(' ', p.nombre, p.apellido)), ''),
  p.email,
  'Usuario'
) || '»'
from public.perfiles p
where a.tabla = 'perfiles'
  and a.registro_id = p.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Perfil de cliente de «' || public.auditoria_nombre_perfil(p.id) || '»'
from public.perfiles p
where a.tabla = 'perfiles_cliente'
  and a.registro_id = p.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Perfil profesional de «' || public.auditoria_nombre_perfil(p.id) || '»'
from public.perfiles p
where a.tabla = 'perfiles_trabajador'
  and a.registro_id = p.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Solicitud «' || s.titulo || '» de «' ||
  public.auditoria_nombre_perfil(s.cliente_id) || '» (' ||
  public.auditoria_nombre_oficio(s.oficio_id) || ')'
from public.solicitudes s
where a.tabla = 'solicitudes'
  and a.registro_id = s.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Propuesta de «' || public.auditoria_nombre_perfil(pr.trabajador_id) ||
  '» para «' || public.auditoria_titulo_solicitud(pr.solicitud_id) || '»'
from public.propuestas pr
where a.tabla = 'propuestas'
  and a.registro_id = pr.id
  and a.descripcion = '';

update public.auditoria a
set descripcion = 'Invitación para «' || coalesce(nullif(i.email, ''), 'invitado') || '»'
from public.invitaciones_admin i
where a.tabla = 'invitaciones_admin'
  and a.registro_id = i.id
  and a.descripcion = '';

-- Los vínculos históricos no guardaron el id de la especialidad/oficio.
-- Se deja una descripción genérica; los eventos nuevos sí guardan detalle.
update public.auditoria
set descripcion = 'Movimiento de oficios del trabajador'
where tabla = 'trabajador_oficios'
  and descripcion = '';

update public.auditoria
set descripcion = 'Movimiento de especialidades del trabajador'
where tabla = 'trabajador_subareas'
  and descripcion = '';

update public.auditoria
set descripcion = 'Teléfono de perfil'
where tabla = 'perfil_contacto'
  and descripcion = '';

-- Eventos históricos de entidades ya eliminadas: no hay nombre recuperable.
update public.auditoria
set descripcion = case
  when tabla = 'oficios' then 'Oficio eliminado'
  else initcap(replace(tabla, '_', ' '))
end
where descripcion = '';

-- ---------------------------------------------------------------------------
-- Los helpers son internos del trigger; no se exponen a la API.
-- ---------------------------------------------------------------------------
revoke all on function public.auditoria_nombre_perfil(uuid) from public, anon, authenticated;
revoke all on function public.auditoria_nombre_oficio(uuid) from public, anon, authenticated;
revoke all on function public.auditoria_nombre_subarea(uuid) from public, anon, authenticated;
revoke all on function public.auditoria_subarea_contexto(uuid) from public, anon, authenticated;
revoke all on function public.auditoria_titulo_solicitud(uuid) from public, anon, authenticated;
revoke all on function public.auditoria_titulo_contratacion(uuid) from public, anon, authenticated;
revoke all on function public.auditoria_descripcion(text, jsonb) from public, anon, authenticated;
