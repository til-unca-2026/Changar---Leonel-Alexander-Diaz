/**
 * Traduce los códigos de error (repos mock, RPCs y Supabase) a mensajes en español.
 * Punto único para no dispersar strings por la UI.
 */
const MENSAJES = {
  email_ya_registrado: 'Ya existe una cuenta con ese email.',
  credenciales_invalidas: 'Email o contraseña incorrectos.',
  cuenta_bloqueada: 'Tu cuenta está bloqueada. Contactá al administrador.',
  cuenta_suspendida: 'Tu cuenta está suspendida temporalmente. Contactá al administrador.',
  auth_ban_fallido:
    'La sanción se guardó, pero no se pudo aplicar el bloqueo de acceso. Intentá de nuevo.',
  link_invalido: 'El link venció o ya fue usado. Pedí uno nuevo.',
  demasiados_intentos: 'Hiciste demasiados intentos. Esperá un momento y volvé a probar.',
  misma_password: 'La nueva contraseña debe ser diferente a la actual.',
  rol_no_permitido: 'No podés registrarte como administrador.',
  usuario_no_encontrado: 'No encontramos tu usuario.',
  registro_incompleto: 'No pudimos crear tu cuenta. Intentá de nuevo.',
  nombre_vacio: 'El nombre del oficio no puede estar vacío.',
  oficio_no_permitido: 'Ese oficio no está permitido.',
  oficio_no_encontrado: 'El oficio no existe.',
  oficio_duplicado: 'Ya existe un oficio con ese nombre.',
  subarea_no_disponible: 'Esa especialidad no está disponible para tus oficios.',
  subarea_no_permitida: 'Esa especialidad no está disponible.',
  subarea_no_encontrado: 'La especialidad no existe.',
  subarea_duplicada: 'Ya existe esa especialidad en el oficio.',
  solicitud_no_encontrada: 'La solicitud no existe.',
  solicitud_no_abierta: 'La solicitud ya no acepta propuestas.',
  perfil_incompleto:
    'Completá tu perfil (descripción, ubicación y al menos un oficio) para poder postular.',
  no_podes_postularte_a_tu_solicitud: 'No podés postularte a tu propia solicitud.',
  descripcion_vacia: 'Escribí una descripción para tu propuesta.',
  presupuesto_invalido: 'Ingresá un presupuesto válido.',
  reporte_ya_enviado: 'Este contrato ya fue reportado.',
  descargo_ya_enviado: 'El descargo ya fue presentado.',
  reportante_sin_descargo: 'Ya te explayaste en el reporte; no corresponde un descargo.',
  puntuacion_invalida: 'La puntuación debe estar entre 1 y 5 estrellas.',
  contratacion_no_completada: 'Solo se puede valorar una contratación completada.',
  valoracion_duplicada: 'Ya valoraste esta contratación.',
  reporte_no_encontrado: 'El reporte no existe.',
  accion_invalida: 'Acción no válida.',
  parte_invalida: 'La parte indicada no es válida.',
  no_puede_banearse_a_si_mismo: 'No podés sancionarte a vos mismo.',
  no_puede_cambiar_su_rol: 'No podés cambiar tu propio rol.',
  estado_invalido: 'La acción no es válida en el estado actual.',
  propuesta_no_encontrada: 'La propuesta no existe.',
  propuesta_no_disponible: 'La propuesta ya no está disponible.',
  propuesta_ya_enviada: 'Ya enviaste tu presupuesto a esta solicitud.',
  sin_permiso: 'No tenés permiso para realizar esa acción.',
  no_es_solicitud_personal: 'Esta solicitud no es una solicitud personal.',
  destino_invalido: 'Ese profesional no está disponible para recibir solicitudes.',
  oficio_no_disponible: 'Ese oficio no está entre los que ofrece el profesional.',
  profesional_no_disponible:
    'Ese profesional está suspendido y no puede recibir contrataciones por ahora.',
  email_invalido: 'Ingresá un email válido.',
  invitacion_ya_existe: 'Ya hay una invitación pendiente para ese email.',
  invitacion_no_encontrada: 'La invitación no existe, ya fue usada o venció.',
  no_puede_modificar_al_dueno: 'No podés modificar la cuenta del dueño de la aplicación.',
  no_puede_modificar_al_admin: 'No podés gestionar la cuenta de otro administrador.',
  motivo_vacio: 'Escribí el motivo de la sanción.',
}

const MENSAJES_SUPABASE = {
  'Invalid login credentials': 'Email o contraseña incorrectos.',
  'User already registered': 'Ya existe una cuenta con ese email.',
  'Email not confirmed': 'Tenés que confirmar tu email.',
  'Email not confirmed.': 'Tenés que confirmar tu email.',
  'Password should be at least 6 characters': 'La contraseña debe tener al menos 6 caracteres.',
  'Unable to validate email address: invalid format': 'El email no tiene un formato válido.',
  'new row violates row-level security policy': 'No tenés permiso para realizar esa acción.',
  'User is banned': 'Tu cuenta no tiene acceso. Contactá al administrador.',
  'Email rate limit exceeded': 'Hiciste demasiados intentos. Esperá un momento y volvé a probar.',
  'For security purposes, you can only request this once every 60 seconds':
    'Esperá un momento antes de pedir otro link.',
  'New password should be different from the old password.':
    'La nueva contraseña debe ser diferente a la actual.',
  'Auth session missing!': 'El link venció o ya fue usado. Pedí uno nuevo.',
}

const GENERICO = 'Ocurrió un error inesperado. Intentá de nuevo.'

export function mensajeError(error) {
  if (!error) return GENERICO

  const codigo = typeof error === 'string' ? error : error.message ?? ''

  if (MENSAJES[codigo]) return MENSAJES[codigo]
  if (MENSAJES_SUPABASE[codigo]) return MENSAJES_SUPABASE[codigo]

  if (/invalid login credentials/i.test(codigo)) return MENSAJES_SUPABASE['Invalid login credentials']
  if (/already registered|already been registered/i.test(codigo)) return MENSAJES_SUPABASE['User already registered']
  if (/user is banned|user_banned/i.test(codigo)) return MENSAJES_SUPABASE['User is banned']
  if (/rate limit|over_email_send_rate_limit/i.test(codigo)) return MENSAJES.demasiados_intentos
  if (/same password|different from the old password/i.test(codigo)) return MENSAJES.misma_password
  if (/auth session missing|session_not_found/i.test(codigo)) return MENSAJES.link_invalido
  if (/cuenta_suspendida/i.test(codigo)) return MENSAJES.cuenta_suspendida
  if (/auth_ban_fallido/i.test(codigo)) return MENSAJES.auth_ban_fallido
  if (/rol_no_permitido/i.test(codigo)) return MENSAJES.rol_no_permitido
  if (/nombre_vacio/i.test(codigo)) return MENSAJES.nombre_vacio
  if (/oficio_no_permitido/i.test(codigo)) return MENSAJES.oficio_no_permitido
  if (/oficio_no_encontrado/i.test(codigo)) return MENSAJES.oficio_no_encontrado
  if (/oficio_duplicado/i.test(codigo)) return MENSAJES.oficio_duplicado
  if (/subarea_no_disponible/i.test(codigo)) return MENSAJES.subarea_no_disponible
  if (/subarea_no_permitida/i.test(codigo)) return MENSAJES.subarea_no_permitida
  if (/subarea_no_encontrado/i.test(codigo)) return MENSAJES.subarea_no_encontrado
  if (/subarea_duplicada/i.test(codigo)) return MENSAJES.subarea_duplicada
  if (/solicitud_no_abierta/i.test(codigo)) return MENSAJES.solicitud_no_abierta
  if (/solicitud_no_encontrada/i.test(codigo)) return MENSAJES.solicitud_no_encontrada
  if (/perfil_incompleto/i.test(codigo)) return MENSAJES.perfil_incompleto
  if (/no_podes_postularte/i.test(codigo)) return MENSAJES.no_podes_postularte_a_tu_solicitud
  if (/descripcion_vacia/i.test(codigo)) return MENSAJES.descripcion_vacia
  if (/presupuesto_invalido/i.test(codigo)) return MENSAJES.presupuesto_invalido
  if (/reporte_ya_enviado/i.test(codigo)) return MENSAJES.reporte_ya_enviado
  if (/descargo_ya_enviado/i.test(codigo)) return MENSAJES.descargo_ya_enviado
  if (/reportante_sin_descargo/i.test(codigo)) return MENSAJES.reportante_sin_descargo
  if (/puntuacion_invalida/i.test(codigo)) return MENSAJES.puntuacion_invalida
  if (/contratacion_no_completada/i.test(codigo)) return MENSAJES.contratacion_no_completada
  if (/valoracion_duplicada/i.test(codigo)) return MENSAJES.valoracion_duplicada
  if (/reporte_no_encontrado/i.test(codigo)) return MENSAJES.reporte_no_encontrado
  if (/accion_invalida/i.test(codigo)) return MENSAJES.accion_invalida
  if (/parte_invalida/i.test(codigo)) return MENSAJES.parte_invalida
  if (/no_puede_banearse_a_si_mismo/i.test(codigo)) return MENSAJES.no_puede_banearse_a_si_mismo
  if (/no_puede_cambiar_su_rol/i.test(codigo)) return MENSAJES.no_puede_cambiar_su_rol
  if (/estado_invalido/i.test(codigo)) return MENSAJES.estado_invalido
  if (/propuesta_no_encontrada/i.test(codigo)) return MENSAJES.propuesta_no_encontrada
  if (/propuesta_no_disponible/i.test(codigo)) return MENSAJES.propuesta_no_disponible
  if (/propuesta_ya_enviada/i.test(codigo)) return MENSAJES.propuesta_ya_enviada
  if (/sin_permiso/i.test(codigo)) return MENSAJES.sin_permiso
  if (/no_es_solicitud_personal/i.test(codigo)) return MENSAJES.no_es_solicitud_personal
  if (/destino_invalido/i.test(codigo)) return MENSAJES.destino_invalido
  if (/oficio_no_disponible/i.test(codigo)) return MENSAJES.oficio_no_disponible
  if (/profesional_no_disponible/i.test(codigo)) return MENSAJES.profesional_no_disponible
  if (/email_invalido/i.test(codigo)) return MENSAJES.email_invalido
  if (/invitacion_ya_existe/i.test(codigo)) return MENSAJES.invitacion_ya_existe
  if (/invitacion_no_encontrada/i.test(codigo)) return MENSAJES.invitacion_no_encontrada
  if (/no_puede_modificar_al_dueno/i.test(codigo)) return MENSAJES.no_puede_modificar_al_dueno
  if (/no_puede_modificar_al_admin/i.test(codigo)) return MENSAJES.no_puede_modificar_al_admin
  if (/motivo_vacio/i.test(codigo)) return MENSAJES.motivo_vacio

  if (/propuestas_solicitud_id_trabajador_id_key/i.test(codigo)) {
    return 'Ya enviaste una propuesta a esta solicitud.'
  }
  if (error?.code === '23505') return 'Ese registro ya existe.'
  if (error?.code === '42501') return 'No tenés permiso para realizar esa acción.'

  return GENERICO
}
