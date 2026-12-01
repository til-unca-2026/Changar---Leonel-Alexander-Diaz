import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Accion = 'banear' | 'desbanear' | 'sincronizar'

type Body = {
  perfilId?: string
  accion?: Accion
  dias?: number | null
  motivo?: string | null
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function horasRestantes(baneadoHasta: string) {
  const ms = new Date(baneadoHasta).getTime() - Date.now()
  return Math.max(1, Math.ceil(ms / 3_600_000))
}

function duracionBan(dias: number | null | undefined, baneadoHasta?: string | null) {
  if (dias === null || dias === undefined) {
    if (baneadoHasta) return `${horasRestantes(baneadoHasta)}h`
    return '876000h'
  }
  const n = Number(dias)
  if (!Number.isFinite(n) || n <= 0) return '876000h'
  return `${Math.ceil(n * 24)}h`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'metodo_no_permitido' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: 'configuracion_incompleta' }, 500)
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'sin_permiso' }, 401)

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: userData, error: userError } = await userClient.auth.getUser()
    if (userError || !userData.user) return json({ error: 'sin_permiso' }, 401)

    const { data: caller, error: callerError } = await adminClient
      .from('perfiles')
      .select('id, rol, activo, es_superadmin')
      .eq('id', userData.user.id)
      .single()

    if (callerError || !caller || caller.rol !== 'admin' || !caller.activo) {
      return json({ error: 'sin_permiso' }, 403)
    }

    const body = (await req.json().catch(() => ({}))) as Body
    const perfilId = body.perfilId
    const accion = body.accion

    if (!perfilId || typeof perfilId !== 'string') {
      return json({ error: 'perfil_invalido' }, 400)
    }
    if (accion !== 'banear' && accion !== 'desbanear' && accion !== 'sincronizar') {
      return json({ error: 'accion_invalida' }, 400)
    }

    const { data: objetivo, error: objetivoError } = await adminClient
      .from('perfiles')
      .select('id, activo, baneado_hasta, es_superadmin')
      .eq('id', perfilId)
      .single()

    if (objetivoError || !objetivo) return json({ error: 'usuario_no_encontrado' }, 404)

    if (accion === 'banear') {
      const motivo = typeof body.motivo === 'string' ? body.motivo : ''
      const dias = body.dias === null || body.dias === undefined ? null : Number(body.dias)
      const { error } = await userClient.rpc('admin_banear', {
        p_perfil_id: perfilId,
        p_dias: dias,
        p_motivo: motivo,
      })
      if (error) return json({ error: error.message }, 400)

      const banDuration = duracionBan(dias)
      const { error: authError } = await adminClient.auth.admin.updateUserById(perfilId, {
        ban_duration: banDuration,
      })
      if (authError) return json({ error: 'auth_ban_fallido' }, 500)

      return json({ ok: true, accion, perfilId, ban_duration: banDuration })
    }

    if (accion === 'desbanear') {
      const { error } = await userClient.rpc('admin_desbanear', {
        p_perfil_id: perfilId,
      })
      if (error) return json({ error: error.message }, 400)

      const { error: authError } = await adminClient.auth.admin.updateUserById(perfilId, {
        ban_duration: 'none',
      })
      if (authError) return json({ error: 'auth_ban_fallido' }, 500)

      return json({ ok: true, accion, perfilId, ban_duration: 'none' })
    }

    // sincronizar: aplica en Auth el estado actual de la DB, sin modificar sanciones.
    if (objetivo.es_superadmin) {
      return json({ ok: true, accion, perfilId, ban_duration: 'none', omitido: 'superadmin' })
    }

    let banDuration = 'none'
    if (!objetivo.activo) {
      banDuration = '876000h'
    } else if (objetivo.baneado_hasta && new Date(objetivo.baneado_hasta).getTime() > Date.now()) {
      banDuration = `${horasRestantes(objetivo.baneado_hasta)}h`
    }

    const { error: authError } = await adminClient.auth.admin.updateUserById(perfilId, {
      ban_duration: banDuration,
    })
    if (authError) return json({ error: 'auth_ban_fallido' }, 500)

    return json({ ok: true, accion, perfilId, ban_duration: banDuration })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'error_inesperado'
    return json({ error: message }, 500)
  }
})
