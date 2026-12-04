import { supabase } from '@/lib/supabase.js'
import { estaHabilitado } from '@/lib/cuentas.js'
import { urlPublica } from './almacenamiento.js'

/**
 * Repositorio de propuestas contra Supabase.
 * La creación pasa por la RPC `enviar_propuesta`, que valida el estado de la
 * solicitud y la completitud del perfil del trabajador.
 */
export async function enviar({ solicitudId, descripcion, presupuesto }) {
  const { data, error } = await supabase.rpc('enviar_propuesta', {
    p_solicitud_id: solicitudId,
    p_descripcion: descripcion,
    p_presupuesto: presupuesto,
  })
  if (error) throw error
  return data
}

export async function listarPorTrabajador(trabajadorId) {
  const { data, error } = await supabase
    .from('propuestas')
    .select(
      'id, solicitud_id, descripcion, presupuesto, estado, created_at, solicitudes(titulo, ubicacion, estado, oficios(nombre), subarea:oficio_subareas!solicitudes_subarea_id_fkey(nombre), cliente:perfiles!solicitudes_cliente_id_fkey(nombre, apellido, avatar_path, activo, baneado_hasta))',
    )
    .eq('trabajador_id', trabajadorId)
    .order('created_at', { ascending: false })
  if (error) throw error

  return (data ?? [])
    // Las solicitudes de clientes sancionados no se muestran al trabajador.
    .filter((p) => estaHabilitado(p.solicitudes?.cliente))
    .map((p) => ({
      id: p.id,
      solicitudId: p.solicitud_id,
      descripcion: p.descripcion,
      presupuesto: p.presupuesto,
      estado: p.estado,
      createdAt: p.created_at,
      solicitudTitulo: p.solicitudes?.titulo ?? '',
      solicitudUbicacion: p.solicitudes?.ubicacion ?? '',
      solicitudEstado: p.solicitudes?.estado ?? '',
      oficioNombre: p.solicitudes?.oficios?.nombre ?? '',
      solicitudSubareaNombre: p.solicitudes?.subarea?.nombre ?? '',
      clienteNombre: p.solicitudes?.cliente?.nombre ?? '',
      clienteApellido: p.solicitudes?.cliente?.apellido ?? '',
      clienteAvatar: p.solicitudes?.cliente?.avatar_path
        ? urlPublica('avatares', p.solicitudes.cliente.avatar_path)
        : null,
    }))
}

export async function listarPorSolicitud(solicitudId) {
  const { data, error } = await supabase
    .from('propuestas')
    .select(
      'id, descripcion, presupuesto, estado, created_at, trabajador_id, trabajador:perfiles!propuestas_trabajador_id_fkey(nombre, apellido, avatar_path, activo, baneado_hasta, trabajador_oficios(oficio_id))',
    )
    .eq('solicitud_id', solicitudId)
    .order('created_at', { ascending: false })
  if (error) throw error

  return (data ?? [])
    .map((p) => ({
      id: p.id,
      descripcion: p.descripcion,
      presupuesto: p.presupuesto,
      estado: p.estado,
      createdAt: p.created_at,
      trabajadorId: p.trabajador_id,
      trabajadorNombre: p.trabajador?.nombre ?? '',
      trabajadorApellido: p.trabajador?.apellido ?? '',
      trabajadorAvatar: p.trabajador?.avatar_path
        ? urlPublica('avatares', p.trabajador.avatar_path)
        : null,
      trabajadorOficios: (p.trabajador?.trabajador_oficios ?? []).map((r) => r.oficio_id),
      trabajadorHabilitado: estaHabilitado(p.trabajador),
    }))
    // Las propuestas enviadas por cuentas sancionadas quedan ocultas al cliente.
    .filter((p) => p.estado !== 'enviada' || p.trabajadorHabilitado)
}

/** Cantidad de propuestas que recibió una solicitud (público). */
export async function postulantesDe(solicitudId) {
  const { data, error } = await supabase.rpc('postulantes_de', { p_solicitud_id: solicitudId })
  if (error) throw error
  return data ?? 0
}

/** Retira la propuesta (pasa a 'retirada') mientras esté 'enviada'. */
export async function retirar(id) {
  const { error } = await supabase
    .from('propuestas')
    .update({ estado: 'retirada', updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('estado', 'enviada')
  if (error) throw error
}

/** Edita la descripción y presupuesto de una propuesta 'enviada'. */
export async function editar(id, { descripcion, presupuesto }) {
  const { error } = await supabase.rpc('editar_propuesta', {
    p_propuesta_id: id,
    p_descripcion: descripcion,
    p_presupuesto: presupuesto,
  })
  if (error) throw error
}

/** Propuesta del trabajador para una solicitud, si existe. */
export async function miPropuesta(solicitudId, trabajadorId) {
  const { data, error } = await supabase
    .from('propuestas')
    .select('id, descripcion, presupuesto, estado, created_at')
    .eq('solicitud_id', solicitudId)
    .eq('trabajador_id', trabajadorId)
    .maybeSingle()
  if (error) throw error
  return data
}
