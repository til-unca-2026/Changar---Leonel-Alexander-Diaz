import { supabase } from '@/lib/supabase.js'
import { estaHabilitado } from '@/lib/cuentas.js'
import { urlPublica } from './almacenamiento.js'
import * as redesRepo from './redes.repo.js'

/**
 * Perfiles públicos: consulta la información visible de un usuario
 * (trabajador o cliente) y sus antecedentes de contratos reportados.
 */

export async function obtenerBase(id) {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id, nombre, apellido, avatar_path, rol, activo, baneado_hasta, es_superadmin, created_at')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    id: data.id,
    nombre: data.nombre,
    apellido: data.apellido,
    rol: data.rol,
    avatarUrl: data.avatar_path ? urlPublica('avatares', data.avatar_path) : null,
    createdAt: data.created_at,
    activo: data.activo,
    suspendidoHasta: data.baneado_hasta ?? null,
    esSuperadmin: Boolean(data.es_superadmin),
    habilitado: estaHabilitado(data),
  }
}

export async function obtenerTrabajador(id) {
  const [base, pt, relaciones, subareas, portfolio, redes] = await Promise.all([
    obtenerBase(id),
    supabase
      .from('perfiles_trabajador')
      .select('descripcion, experiencia, ubicacion, latitud, longitud, radio_km')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('trabajador_oficios')
      .select('oficio_id, oficios(nombre, estado)')
      .eq('trabajador_id', id),
    supabase
      .from('trabajador_subareas')
      .select('subarea_id, oficio_subareas(nombre, estado, oficios(nombre, estado))')
      .eq('trabajador_id', id),
    supabase
      .from('portfolio_fotos')
      .select('storage_path, descripcion')
      .eq('trabajador_id', id)
      .order('created_at', { ascending: false }),
    redesRepo.obtener(id),
  ])

  return {
    ...base,
    descripcion: pt.data?.descripcion ?? '',
    experiencia: pt.data?.experiencia ?? '',
    ubicacion: pt.data?.ubicacion ?? '',
    latitud: pt.data?.latitud ?? null,
    longitud: pt.data?.longitud ?? null,
    radioKm: pt.data?.radio_km ?? 10,
    oficios: (relaciones.data ?? [])
      .filter((r) => r.oficios?.estado === 'activo')
      .map((r) => r.oficios.nombre),
    subareas: (subareas.data ?? [])
      .filter((s) => s.oficio_subareas?.estado === 'activo')
      .filter((s) => s.oficio_subareas?.oficios?.estado === 'activo')
      .map((s) => ({
        id: s.subarea_id,
        nombre: s.oficio_subareas?.nombre ?? '',
        oficioNombre: s.oficio_subareas?.oficios?.nombre ?? '',
      })),
    portfolio: (portfolio.data ?? []).map((p) => ({
      url: urlPublica('portfolio-fotos', p.storage_path),
      descripcion: p.descripcion ?? '',
    })),
    redes,
  }
}

export async function obtenerCliente(id) {
  const [base, pc, redes] = await Promise.all([
    obtenerBase(id),
    supabase
      .from('perfiles_cliente')
      .select('zona, descripcion, latitud, longitud')
      .eq('id', id)
      .maybeSingle(),
    redesRepo.obtener(id),
  ])
  return {
    ...base,
    zona: pc.data?.zona ?? '',
    descripcion: pc.data?.descripcion ?? '',
    latitud: pc.data?.latitud ?? null,
    longitud: pc.data?.longitud ?? null,
    redes,
  }
}

/** Cantidad de contratos reportados donde participa el perfil. */
export async function reportadosDe(perfilId) {
  const { data, error } = await supabase.rpc('reportados_de', { p_perfil_id: perfilId })
  if (error) throw error
  return data ?? 0
}

/** Expediente público de contratos reportados. */
export async function reportesDe(perfilId) {
  const { data, error } = await supabase.rpc('reportes_de', { p_perfil_id: perfilId })
  if (error) throw error
  return (data ?? []).map((r) => ({
    contratacionId: r.contratacion_id,
    oficio: r.oficio,
    solicitudTitulo: r.solicitud_titulo,
    contraparteNombre: r.contraparte_nombre,
    contraparteApellido: r.contraparte_apellido,
    contraparteAvatar: r.contraparte_avatar
      ? urlPublica('avatares', r.contraparte_avatar)
      : null,
    createdAt: r.created_at,
    resuelto: Boolean(r.resuelto),
    resueltoAFavorNombre: r.resuelto_a_favor_nombre ?? null,
    reporte: r.reporte
      ? {
          comentario: r.reporte.comentario ?? '',
          fotos: (r.reporte.fotos ?? []).map((p) =>
            urlPublica('contratacion-evidencias', p),
          ),
        }
      : null,
    descargo: r.descargo
      ? {
          comentario: r.descargo.comentario ?? '',
          fotos: (r.descargo.fotos ?? []).map((p) =>
            urlPublica('contratacion-evidencias', p),
          ),
        }
      : null,
  }))
}

/** Denuncia un perfil como sospechoso/fraudulento. */
export async function reportar(perfilId, reportanteId, motivo) {
  const { error } = await supabase.from('reportes').insert({
    perfil_id: perfilId,
    reportante_id: reportanteId,
    motivo,
  })
  if (error) throw error
}

/** Historial público de contratos cancelados. */
export async function canceladosDe(perfilId) {
  const { data, error } = await supabase.rpc('cancelados_de', { p_perfil_id: perfilId })
  if (error) throw error
  return (data ?? []).map((r) => ({
    contratacionId: r.contratacion_id,
    oficio: r.oficio,
    solicitudTitulo: r.solicitud_titulo,
    contraparteNombre: r.contraparte_nombre,
    contraparteApellido: r.contraparte_apellido,
    contraparteAvatar: r.contraparte_avatar
      ? urlPublica('avatares', r.contraparte_avatar)
      : null,
    createdAt: r.created_at,
    motivo: r.motivo ?? '',
    canceladoPorPerfil: Boolean(r.cancelado_por_perfil),
    respuesta: r.respuesta
      ? {
          comentario: r.respuesta.comentario ?? '',
          fotos: (r.respuesta.fotos ?? []).map((p) =>
            urlPublica('contratacion-evidencias', p),
          ),
        }
      : null,
  }))
}

/** Miniatura del portfolio de un trabajador (hasta 3) para listados. */
export async function portfolioMini(trabajadorId) {
  const { data, error } = await supabase
    .from('portfolio_fotos')
    .select('storage_path')
    .eq('trabajador_id', trabajadorId)
    .order('created_at', { ascending: false })
    .limit(3)
  if (error) throw error
  return (data ?? []).map((p) => urlPublica('portfolio-fotos', p.storage_path))
}

/** Oficios activos declarados por un trabajador. */
export async function oficiosDe(trabajadorId) {
  const { data, error } = await supabase
    .from('trabajador_oficios')
    .select('oficio_id, oficios(nombre, estado)')
    .eq('trabajador_id', trabajadorId)
  if (error) throw error
  return (data ?? [])
    .filter((r) => r.oficios?.estado === 'activo')
    .map((r) => ({ id: r.oficio_id, nombre: r.oficios.nombre }))
}

/**
 * Busca trabajadores con perfil completo por texto, oficio, zona y reputación.
 * Si se pasan coordenadas y radio, filtra además por cercanía.
 */
export async function buscarTrabajadores({
  query,
  oficioId,
  subareaId,
  zona,
  minRating,
  lat,
  lng,
  radioKm,
} = {}) {
  const { data, error } = await supabase.rpc('buscar_trabajadores', {
    p_query: query?.trim() || null,
    p_oficio_id: oficioId || null,
    p_subarea_id: subareaId || null,
    p_zona: zona?.trim() || null,
    p_min_rating: minRating || 0,
    p_lat: lat ?? null,
    p_lng: lng ?? null,
    p_radio_km: radioKm ?? null,
  })
  if (error) throw error

  return (data ?? []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    apellido: p.apellido,
    avatarUrl: p.avatar_path ? urlPublica('avatares', p.avatar_path) : null,
    zona: p.zona ?? '',
    descripcion: p.descripcion ?? '',
    experiencia: p.experiencia ?? '',
    latitud: p.latitud ?? null,
    longitud: p.longitud ?? null,
    radioKm: p.radio_km ?? 10,
    distanciaKm: p.distancia_km ?? null,
    oficios: p.oficios ?? [],
    subareas: p.subareas ?? [],
    totalValoraciones: p.total_valoraciones ?? 0,
    promedio: p.promedio ?? 0,
    bajas: p.bajas ?? 0,
    reportes: p.reportes ?? 0,
    suspendido: Boolean(p.suspendido),
  }))
}
