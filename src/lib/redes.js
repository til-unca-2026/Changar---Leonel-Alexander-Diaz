/**
 * Redes sociales y sitio web de los perfiles.
 *
 * Las URLs se guardan completas y normalizadas. La misma validación se usa al
 * editar y al mostrar el perfil público para no exponer enlaces inseguros.
 */

export const PLATAFORMAS = [
  {
    id: 'instagram',
    nombre: 'Instagram',
    base: 'https://www.instagram.com/',
    placeholder: '@tuusuario o https://instagram.com/tuusuario',
    ayuda: 'Tu usuario o el enlace completo de tu perfil.',
    dominios: ['instagram.com'],
    aceptaArroba: true,
  },
  {
    id: 'facebook',
    nombre: 'Facebook',
    base: 'https://www.facebook.com/',
    placeholder: '@tuusuario o https://facebook.com/tuusuario',
    ayuda: 'Tu usuario o el enlace completo de tu perfil.',
    dominios: ['facebook.com'],
    aceptaArroba: true,
  },
  {
    id: 'tiktok',
    nombre: 'TikTok',
    base: 'https://www.tiktok.com/@',
    placeholder: '@tuusuario o https://tiktok.com/@tuusuario',
    ayuda: 'Tu usuario o el enlace completo de tu perfil.',
    dominios: ['tiktok.com'],
    aceptaArroba: true,
  },
  {
    id: 'youtube',
    nombre: 'YouTube',
    base: 'https://www.youtube.com/@',
    placeholder: '@tucanal o https://youtube.com/@tucanal',
    ayuda: 'Tu canal o un enlace de YouTube.',
    dominios: ['youtube.com', 'youtu.be'],
    aceptaArroba: true,
  },
  {
    id: 'linkedin',
    nombre: 'LinkedIn',
    base: 'https://www.linkedin.com/in/',
    placeholder: '@tuusuario o https://linkedin.com/in/tuusuario',
    ayuda: 'Tu perfil profesional o el enlace completo.',
    dominios: ['linkedin.com'],
    aceptaArroba: true,
  },
  {
    id: 'whatsapp',
    nombre: 'WhatsApp',
    base: null,
    placeholder: 'https://wa.me/5491123456789',
    ayuda: 'Se verá en tu perfil público y expone tu número de teléfono.',
    dominios: ['wa.me', 'whatsapp.com'],
    aceptaArroba: false,
  },
  {
    id: 'sitio',
    nombre: 'Sitio web',
    base: null,
    placeholder: 'https://tudominio.com',
    ayuda: 'Tu página, tienda o portfolio externo.',
    dominios: null,
    aceptaArroba: false,
  },
]

const LARGO_MAXIMO = 500

function error(mensaje) {
  return { url: '', error: mensaje }
}

function pareceDominio(valor) {
  return /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/:?#]|$)/i.test(valor)
}

function hostValido(hostname, dominios) {
  if (!dominios?.length) return true
  const host = hostname.toLowerCase()
  return dominios.some((dominio) => host === dominio || host.endsWith(`.${dominio}`))
}

/**
 * Devuelve `{ url, error }` para un valor ingresado.
 * Acepta `@usuario`, `usuario` o una URL completa según la plataforma.
 */
export function normalizarRed(plataforma, valor) {
  const definicion = PLATAFORMAS.find((p) => p.id === plataforma)
  if (!definicion) return error('Red social desconocida.')

  const limpio = String(valor ?? '').trim()
  if (!limpio) return { url: '', error: '' }
  if (limpio.length > LARGO_MAXIMO) return error('El enlace es demasiado largo.')

  // Evita esquemas ejecutables incluso antes de intentar construir la URL.
  if (/^(javascript|data|file|vbscript):/i.test(limpio)) {
    return error('Ingresá un enlace válido que empiece con https://.')
  }

  // Un esquema explícito que no sea web no debe convertirse en un usuario.
  const esquema = limpio.match(/^([a-z][a-z0-9+.-]*):/i)?.[1]?.toLowerCase()
  if (esquema && esquema !== 'http' && esquema !== 'https' && !pareceDominio(limpio)) {
    return error('Ingresá un enlace válido que empiece con https://.')
  }

  let candidato = limpio

  if (candidato.startsWith('@')) {
    if (!definicion.aceptaArroba || !definicion.base) {
      return error(`Ingresá un enlace válido de ${definicion.nombre}.`)
    }
    const usuario = candidato.slice(1).trim()
    if (!usuario) return error('Ingresá tu usuario.')
    candidato = `${definicion.base}${usuario}`
  } else if (/^http:\/\//i.test(candidato)) {
    // Preferimos siempre https.
    candidato = candidato.replace(/^http:/i, 'https:')
  } else if (!/^https?:\/\//i.test(candidato)) {
    if (
      definicion.id === 'whatsapp' &&
      /^[+\d\s().-]+$/.test(candidato) &&
      /\d/.test(candidato)
    ) {
      candidato = `https://wa.me/${candidato.replace(/\D/g, '')}`
    } else if (pareceDominio(candidato)) {
      candidato = `https://${candidato}`
    } else if (definicion.base) {
      candidato = `${definicion.base}${candidato.replace(/^\/+/, '')}`
    } else {
      candidato = `https://${candidato.replace(/^\/+/, '')}`
    }
  }

  let url
  try {
    url = new URL(candidato)
  } catch {
    return error('Ingresá un enlace válido.')
  }

  if (url.protocol !== 'https:') {
    return error('El enlace debe empezar con https://.')
  }
  if (url.username || url.password) {
    return error('El enlace no puede incluir usuario ni contraseña.')
  }
  if (!hostValido(url.hostname, definicion.dominios)) {
    return error(`Usá un enlace de ${definicion.nombre}.`)
  }
  if (url.href.length > LARGO_MAXIMO) {
    return error('El enlace es demasiado largo.')
  }

  return { url: url.href, error: '' }
}

/** Normaliza todas las redes y devuelve los errores por plataforma. */
export function validarRedes(redes) {
  const normalizadas = {}
  const errores = {}

  for (const plataforma of PLATAFORMAS) {
    const { url, error: mensaje } = normalizarRed(plataforma.id, redes?.[plataforma.id])
    if (mensaje) errores[plataforma.id] = mensaje
    else if (url) normalizadas[plataforma.id] = url
  }

  return { redes: normalizadas, errores }
}

/** Lista segura de enlaces para mostrar en el perfil público. */
export function enlacesDeRedes(redes) {
  return PLATAFORMAS.flatMap((plataforma) => {
    const valor = redes?.[plataforma.id]
    if (!valor) return []
    const { url, error: mensaje } = normalizarRed(plataforma.id, valor)
    return mensaje ? [] : [{ ...plataforma, url }]
  })
}
