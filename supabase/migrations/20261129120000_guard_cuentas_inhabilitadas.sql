-- =============================================================================
-- ChangAr · Guardia de cuentas inhabilitadas
-- Capa defensiva: impide que una cuenta bloqueada/suspendida realice escrituras
-- aunque tenga un access token todavía válido. La fuente de verdad sigue siendo
-- perfiles.activo / perfiles.baneado_hasta; la Edge Function admin-bloquear-usuario
-- sincroniza el ban de Supabase Auth.
-- =============================================================================

create or replace function public.tg_cuenta_habilitada()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_activo boolean;
  v_baneado_hasta timestamptz;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return coalesce(new, old);
  end if;

  select p.activo, p.baneado_hasta
    into v_activo, v_baneado_hasta
    from public.perfiles p
   where p.id = v_uid;

  if not found then
    return coalesce(new, old);
  end if;

  if not v_activo then
    raise exception 'cuenta_bloqueada';
  end if;

  if v_baneado_hasta is not null and v_baneado_hasta > now() then
    raise exception 'cuenta_suspendida';
  end if;

  return coalesce(new, old);
end $$;

comment on function public.tg_cuenta_habilitada() is
  'Rechaza escrituras de cuentas bloqueadas o suspendidas. Permite service_role/operaciones sin auth.uid().';

do $$
declare
  v_tabla text;
  v_tablas text[] := array[
    'solicitudes',
    'solicitud_fotos',
    'propuestas',
    'contrataciones',
    'contratacion_evidencias',
    'valoraciones',
    'valoracion_fotos',
    'portfolio_fotos',
    'perfiles',
    'perfil_contacto',
    'perfiles_trabajador',
    'perfiles_cliente',
    'trabajador_oficios',
    'trabajador_subareas',
    'reportes',
    'notificaciones',
    'oficios'
  ];
begin
  foreach v_tabla in array v_tablas loop
    if to_regclass('public.' || v_tabla) is null then
      continue;
    end if;

    execute format(
      'drop trigger if exists trg_cuenta_habilitada on public.%I',
      v_tabla
    );
    execute format(
      'create trigger trg_cuenta_habilitada
         before insert or update or delete on public.%I
         for each row execute function public.tg_cuenta_habilitada()',
      v_tabla
    );
  end loop;
end $$;
