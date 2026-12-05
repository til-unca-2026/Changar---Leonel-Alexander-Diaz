import { supabase } from '@/lib/supabase.js'
import { validarRedes } from '@/lib/redes.js'

/**
 * Redes sociales y sitio web contra `perfil_redes`.
 * Se guarda una fila por plataforma y solo la persona dueña puede editarlas.
 */

function faltaTabla(error) {
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

export async function obtener(perfilId) {
  const { data, error } = await supabase
    .from('perfil_redes')
    .select('plataforma, url')
    .eq('perfil_id', perfilId)
  if (error) {
    // La sección es opcional: si la migración todavía no se aplicó, el resto
    // del perfil debe seguir funcionando.
    if (faltaTabla(error)) return {}
    throw error
  }

  return Object.fromEntries((data ?? []).map((red) => [red.plataforma, red.url]))
}

export async function guardar(perfilId, redes) {
  const { redes: normalizadas, errores } = validarRedes(redes)
  if (Object.keys(errores).length > 0) {
    throw new Error('Hay enlaces de redes sociales inválidos.')
  }

  const filas = Object.entries(normalizadas).map(([plataforma, url]) => ({
    perfil_id: perfilId,
    plataforma,
    url,
    updated_at: new Date().toISOString(),
  }))

  const { data: actuales, error: errLectura } = await supabase
    .from('perfil_redes')
    .select('plataforma')
    .eq('perfil_id', perfilId)
  if (errLectura) {
    if (faltaTabla(errLectura) && filas.length === 0) return
    throw errLectura
  }

  const nuevas = new Set(filas.map((fila) => fila.plataforma))
  const aBorrar = (actuales ?? [])
    .map((fila) => fila.plataforma)
    .filter((plataforma) => !nuevas.has(plataforma))

  if (aBorrar.length > 0) {
    const { error: errBorrado } = await supabase
      .from('perfil_redes')
      .delete()
      .eq('perfil_id', perfilId)
      .in('plataforma', aBorrar)
    if (errBorrado) throw errBorrado
  }

  if (filas.length > 0) {
    const { error: errGuardado } = await supabase
      .from('perfil_redes')
      .upsert(filas, { onConflict: 'perfil_id,plataforma' })
    if (errGuardado) throw errGuardado
  }
}
