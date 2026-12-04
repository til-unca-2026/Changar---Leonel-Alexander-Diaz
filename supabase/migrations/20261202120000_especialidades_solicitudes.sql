-- =============================================================================
-- ChangAr · Especialidades en solicitudes y búsqueda de profesionales
-- Conecta el catálogo de oficio_subareas con la publicación de solicitudes y
-- con la búsqueda de trabajadores. La especialidad es opcional: si no se elige,
-- la solicitud sigue funcionando igual que antes.
-- =============================================================================

alter table public.solicitudes
  add column if not exists subarea_id uuid
  references public.oficio_subareas(id) on delete set null;

create index if not exists solicitudes_subarea_estado_idx
  on public.solicitudes (subarea_id, estado, created_at desc);

comment on column public.solicitudes.subarea_id is
  'Especialidad opcional dentro del oficio. Debe pertenecer al oficio de la solicitud.';

-- Evita que una solicitud quede asociada a una especialidad de otro oficio.
create or replace function public.tg_validar_subarea_solicitud()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_oficio_id uuid;
begin
  if new.subarea_id is null then
    return new;
  end if;

  select s.oficio_id
    into v_oficio_id
    from public.oficio_subareas s
   where s.id = new.subarea_id;

  if not found then
    raise exception 'subarea_no_encontrada';
  end if;

  if v_oficio_id <> new.oficio_id then
    raise exception 'subarea_no_corresponde_al_oficio';
  end if;

  return new;
end $$;

comment on function public.tg_validar_subarea_solicitud() is
  'Valida que solicitudes.subarea_id pertenezca al oficio elegido.';

drop trigger if exists tr_validar_subarea_solicitud on public.solicitudes;
create trigger tr_validar_subarea_solicitud
  before insert or update of oficio_id, subarea_id on public.solicitudes
  for each row execute function public.tg_validar_subarea_solicitud();

-- Reemplaza la búsqueda anterior para aceptar especialidad y devolver las
-- especialidades activas de cada profesional.
drop function if exists public.buscar_trabajadores(
  text, uuid, text, integer, double precision, double precision, numeric
);

create or replace function public.buscar_trabajadores(
  p_query text default null,
  p_oficio_id uuid default null,
  p_subarea_id uuid default null,
  p_zona text default null,
  p_min_rating integer default 0,
  p_lat double precision default null,
  p_lng double precision default null,
  p_radio_km numeric default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if p_subarea_id is not null and p_oficio_id is not null and not exists (
    select 1
      from public.oficio_subareas s
     where s.id = p_subarea_id
       and s.oficio_id = p_oficio_id
       and s.estado = 'activo'
  ) then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(item), '[]'::jsonb) into v_result
  from (
    select jsonb_build_object(
      'id', b.id,
      'nombre', b.nombre,
      'apellido', b.apellido,
      'avatar_path', b.avatar_path,
      'zona', b.ubicacion,
      'descripcion', b.descripcion,
      'experiencia', b.experiencia,
      'latitud', b.latitud,
      'longitud', b.longitud,
      'radio_km', b.radio_km,
      'distancia_km', case
        when b.distancia_km is null then null
        else round(b.distancia_km::numeric, 1)
      end,
      'suspendido', (b.baneado_hasta is not null and b.baneado_hasta > now()),
      'oficios', (
        select coalesce(jsonb_agg(o.nombre order by o.nombre), '[]'::jsonb)
        from public.trabajador_oficios t
        join public.oficios o on o.id = t.oficio_id
        where t.trabajador_id = b.id and o.estado = 'activo'
      ),
      'subareas', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', s.id,
              'nombre', s.nombre,
              'oficio', o.nombre
            )
            order by o.nombre, s.nombre
          ),
          '[]'::jsonb
        )
        from public.trabajador_subareas ts
        join public.oficio_subareas s
          on s.id = ts.subarea_id and s.estado = 'activo'
        join public.oficios o
          on o.id = s.oficio_id and o.estado = 'activo'
        where ts.trabajador_id = b.id
      ),
      'total_valoraciones', (
        select count(*)::int from public.valoraciones v where v.destinatario_id = b.id
      ),
      'promedio', (
        select coalesce(round(avg(v.puntuacion)::numeric, 1), 0)
        from public.valoraciones v where v.destinatario_id = b.id
      ),
      'bajas', (
        select count(*)::int from public.valoraciones v
        where v.destinatario_id = b.id and v.puntuacion <= 2
      ),
      'reportes', (
        select count(*)::int from public.contrataciones c
        where c.estado = 'reportado'
          and (c.cliente_id = b.id or c.trabajador_id = b.id)
      )
    ) as item
    from (
      select
        p.id,
        p.nombre,
        p.apellido,
        p.avatar_path,
        p.baneado_hasta,
        pt.ubicacion,
        pt.descripcion,
        pt.experiencia,
        pt.latitud,
        pt.longitud,
        pt.radio_km,
        case
          when p_lat is not null
            and p_lng is not null
            and pt.latitud is not null
            and pt.longitud is not null
          then 6371 * 2 * asin(sqrt(
            power(sin(radians((pt.latitud - p_lat) / 2)), 2)
            + cos(radians(p_lat)) * cos(radians(pt.latitud))
              * power(sin(radians((pt.longitud - p_lng) / 2)), 2)
          ))
        end as distancia_km
      from public.perfiles p
      join public.perfiles_trabajador pt on pt.id = p.id
      where p.rol = 'trabajador'
        and p.activo = true
        and coalesce(btrim(pt.descripcion), '') <> ''
        and coalesce(btrim(pt.ubicacion), '') <> ''
        and exists (
          select 1 from public.trabajador_oficios t
          join public.oficios o on o.id = t.oficio_id
          where t.trabajador_id = p.id and o.estado = 'activo'
        )
        and (
          p_query is null or btrim(p_query) = ''
          or p.nombre ilike '%' || p_query || '%'
          or p.apellido ilike '%' || p_query || '%'
          or pt.ubicacion ilike '%' || p_query || '%'
          or exists (
            select 1 from public.trabajador_oficios t
            join public.oficios o on o.id = t.oficio_id
            where t.trabajador_id = p.id and o.nombre ilike '%' || p_query || '%'
          )
          or exists (
            select 1
              from public.trabajador_subareas ts
              join public.oficio_subareas s
                on s.id = ts.subarea_id and s.estado = 'activo'
             where ts.trabajador_id = p.id
               and s.nombre ilike '%' || p_query || '%'
          )
        )
        and (
          p_oficio_id is null
          or exists (
            select 1 from public.trabajador_oficios t
            where t.trabajador_id = p.id and t.oficio_id = p_oficio_id
          )
        )
        and (
          p_subarea_id is null
          or exists (
            select 1 from public.trabajador_subareas ts
            where ts.trabajador_id = p.id and ts.subarea_id = p_subarea_id
          )
        )
        and (
          p_zona is null or btrim(p_zona) = '' or pt.ubicacion ilike '%' || p_zona || '%'
        )
        and (
          p_min_rating is null or p_min_rating <= 0
          or coalesce(
               (select avg(v.puntuacion) from public.valoraciones v where v.destinatario_id = p.id),
               0
             ) >= p_min_rating
        )
    ) b
    where (
      p_lat is null
      or p_lng is null
      or p_radio_km is null
      or b.distancia_km is null
      or (
        b.distancia_km <= p_radio_km
        and b.distancia_km <= coalesce(b.radio_km, 10)
      )
    )
    order by
      case when p_lat is not null and p_lng is not null then b.distancia_km end nulls last,
      (select count(*) from public.valoraciones v where v.destinatario_id = b.id) desc,
      b.nombre asc
  ) t;

  return v_result;
end $$;

grant execute on function public.buscar_trabajadores(
  text, uuid, uuid, text, integer, double precision, double precision, numeric
) to authenticated;
