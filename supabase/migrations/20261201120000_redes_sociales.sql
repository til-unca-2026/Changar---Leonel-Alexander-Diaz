-- =============================================================================
-- ChangAr · Redes sociales del perfil
-- Permite que cada cliente o trabajador publique enlaces a sus redes y sitio
-- web. Los enlaces son visibles para usuarios autenticados en el perfil
-- público y solo la persona dueña puede editarlos.
-- =============================================================================

create table public.perfil_redes (
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,
  plataforma text not null check (
    plataforma in (
      'instagram',
      'facebook',
      'tiktok',
      'youtube',
      'linkedin',
      'whatsapp',
      'sitio'
    )
  ),
  url        text not null check (
    url ~ '^https://[^[:space:]]+$'
    and char_length(url) <= 500
  ),
  updated_at timestamptz not null default now(),
  primary key (perfil_id, plataforma)
);

comment on table public.perfil_redes is
  'Enlaces públicos de redes sociales y sitio web de cada perfil.';
comment on column public.perfil_redes.plataforma is
  'Red o sitio: instagram, facebook, tiktok, youtube, linkedin, whatsapp o sitio.';
comment on column public.perfil_redes.url is
  'URL completa y normalizada. Solo se aceptan enlaces https.';

alter table public.perfil_redes enable row level security;

create policy "redes lectura" on public.perfil_redes
  for select to authenticated using (true);

create policy "redes alta propia" on public.perfil_redes
  for insert to authenticated with check (perfil_id = auth.uid());

create policy "redes edicion propia" on public.perfil_redes
  for update to authenticated
  using (perfil_id = auth.uid())
  with check (perfil_id = auth.uid());

create policy "redes borrado propia o admin" on public.perfil_redes
  for delete to authenticated using (perfil_id = auth.uid() or public.es_admin());

grant select, insert, update, delete on public.perfil_redes to authenticated;

-- Mantiene la misma defensa que el resto de las tablas: una cuenta bloqueada
-- o suspendida no puede editar sus redes aunque conserve un token válido.
do $$
begin
  if to_regprocedure('public.tg_cuenta_habilitada()') is not null then
    execute 'drop trigger if exists trg_cuenta_habilitada on public.perfil_redes';
    execute 'create trigger trg_cuenta_habilitada
      before insert or update or delete on public.perfil_redes
      for each row execute function public.tg_cuenta_habilitada()';
  end if;
end $$;
