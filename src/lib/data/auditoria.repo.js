import { supabase } from '@/lib/supabase.js'

const SELECT =
  '*, actor:perfiles!auditoria_usuario_id_fkey(id, nombre, apellido, rol, es_superadmin)'

const POR_PAGINA = 50

const ENTIDADES = {
  prioritarias: ['publicacion', 'postulacion', 'cuenta'],
  publicaciones: ['publicacion'],
  postulaciones: ['postulacion'],
  cuentas: ['cuenta'],
  oficios: ['oficio', 'especialidad'],
  contrataciones: ['contratacion', 'valoracion'],
  moderacion: ['reporte', 'sancion', 'advertencia'],
  administracion: ['invitacion'],
}

/**
 * Eventos de auditoría visibles según la RLS:
 * admin → acciones de clientes/trabajadores (como actor o receptor);
 * superadmin → todas.
 */
export async function listar({
  actorId = '',
  actorRol = '',
  receptorId = '',
  receptorTipo = '',
  entidad = 'prioritarias',
  desde = '',
  hasta = '',
  soloTerceros = false,
  offset = 0,
} = {}) {
  let query = supabase
    .from('auditoria')
    .select(SELECT)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + POR_PAGINA - 1)

  if (actorId) query = query.eq('usuario_id', actorId)
  if (actorRol === 'sistema') {
    query = query.is('actor_rol', null)
  } else if (actorRol) {
    query = query.eq('actor_rol', actorRol)
  }

  if (receptorId) query = query.eq('receptor_id', receptorId)
  if (receptorTipo === 'oficio' || receptorTipo === 'sistema') {
    query = query.eq('receptor_tipo', receptorTipo)
  } else if (receptorTipo === 'usuario') {
    query = query.eq('receptor_tipo', 'usuario')
  } else if (receptorTipo) {
    query = query.eq('receptor_tipo', 'usuario').eq('receptor_rol', receptorTipo)
  }

  if (soloTerceros && receptorId) query = query.neq('usuario_id', receptorId)

  const entidades = ENTIDADES[entidad]
  if (entidades?.length) query = query.in('entidad_tipo', entidades)

  if (desde) query = query.gte('created_at', `${desde}T00:00:00`)
  if (hasta) query = query.lte('created_at', `${hasta}T23:59:59.999`)

  const { data, error } = await query
  if (error) throw error

  return (data ?? []).map((e) => {
    const nombreJoin = `${e.actor?.nombre ?? ''} ${e.actor?.apellido ?? ''}`.trim()
    return {
      id: e.id,
      actorId: e.usuario_id,
      actorNombre: e.actor_nombre || nombreJoin,
      actorEmail: e.actor_email ?? '',
      actorRol: e.actor_rol || e.actor?.rol || '',
      esSuperadmin: Boolean(e.actor?.es_superadmin),
      accion: e.accion,
      tabla: e.tabla,
      entidadTipo: e.entidad_tipo ?? '',
      registroId: e.registro_id,
      receptorTipo: e.receptor_tipo ?? '',
      receptorId: e.receptor_id ?? '',
      receptorRol: e.receptor_rol ?? '',
      receptorNombre: e.receptor_nombre ?? '',
      detalle: e.detalle ?? {},
      descripcion: e.descripcion ?? '',
      createdAt: e.created_at,
    }
  })
}

/**
 * Usuarios que aparecen como actores o receptores en la auditoría visible.
 * Permite filtrar por una persona concreta sin exponer cuentas fuera de
 * los movimientos que el admin puede ver.
 */
export async function listarUsuarios() {
  const { data, error } = await supabase.rpc('admin_auditoria_usuarios')
  if (error) throw error

  return (Array.isArray(data) ? data : []).map((u) => ({
    id: u.id,
    nombre: u.nombre ?? '',
    apellido: u.apellido ?? '',
    email: u.email ?? '',
    rol: u.rol ?? '',
  }))
}

export { POR_PAGINA }
