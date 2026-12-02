import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase.js'
import * as authRepo from '@/lib/data/auth.repo.js'
import { mensajeError } from '@/lib/errores.js'
import AuthLayout from '@/components/layout/AuthLayout.jsx'
import Button from '@/components/ui/Button.jsx'
import InlineAlert from '@/components/ui/InlineAlert.jsx'
import Input from '@/components/ui/Input.jsx'
import Spinner from '@/components/ui/Spinner.jsx'

function urlTieneError() {
  const params = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return Boolean(
    params.get('error') ||
      params.get('error_code') ||
      params.get('error_description') ||
      hash.get('error') ||
      hash.get('error_code') ||
      hash.get('error_description'),
  )
}

export default function Restablecer() {
  const [estado, setEstado] = useState('cargando') // cargando | listo | invalido
  const [form, setForm] = useState({ password: '', confirmar: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [verPassword, setVerPassword] = useState(false)

  useEffect(() => {
    if (urlTieneError()) {
      setEstado('invalido')
      return undefined
    }

    let activo = true
    let resuelto = false

    const marcarListo = () => {
      if (!activo || resuelto) return
      resuelto = true
      setEstado('listo')
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') marcarListo()
      if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) marcarListo()
    })

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) marcarListo()
    })

    const timeout = setTimeout(() => {
      if (activo && !resuelto) setEstado('invalido')
    }, 2500)

    return () => {
      activo = false
      clearTimeout(timeout)
      subscription.unsubscribe()
    }
  }, [])

  async function onSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.password || !form.confirmar) {
      setError('Completá ambos campos.')
      return
    }
    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (form.password !== form.confirmar) {
      setError('Las contraseñas no coinciden.')
      return
    }

    try {
      setEnviando(true)
      await authRepo.cambiarPassword(form.password)
      window.location.assign('/login?restablecida=1')
      return
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  if (estado === 'cargando') {
    return (
      <AuthLayout
        titulo="Nueva contraseña"
        descripcion="Estamos verificando el link de recuperación."
      >
        <div className="flex justify-center py-8 text-primary">
          <Spinner className="h-8 w-8" />
        </div>
      </AuthLayout>
    )
  }

  if (estado === 'invalido') {
    return (
      <AuthLayout
        titulo="Link no válido"
        descripcion="El link para restablecer la contraseña venció o ya fue usado. Podés pedir uno nuevo."
        pie={
          <Link to="/login" className="font-bold text-link hover:text-primary-dark">
            Volver a iniciar sesión
          </Link>
        }
      >
        <Button as={Link} to="/recuperar" tamano="lg" className="w-full">
          Pedir nuevo link
        </Button>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      titulo="Nueva contraseña"
      descripcion="Elegí una contraseña nueva para tu cuenta."
      pie={
        <Link to="/login" className="font-bold text-link hover:text-primary-dark">
          Volver a iniciar sesión
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Nueva contraseña"
          name="password"
          type={verPassword ? 'text' : 'password'}
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          placeholder="Mínimo 6 caracteres"
          autoComplete="new-password"
          required
          accion={
            <button
              type="button"
              onClick={() => setVerPassword((v) => !v)}
              className="rounded-lg px-2 py-1 text-xs font-bold text-muted transition hover:bg-canvas hover:text-ink"
              aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {verPassword ? 'Ocultar' : 'Ver'}
            </button>
          }
        />
        <Input
          label="Repetir contraseña"
          name="confirmar"
          type={verPassword ? 'text' : 'password'}
          value={form.confirmar}
          onChange={(e) => setForm((f) => ({ ...f, confirmar: e.target.value }))}
          placeholder="Repetí tu contraseña"
          autoComplete="new-password"
          required
        />

        {error && <InlineAlert tono="error">{error}</InlineAlert>}

        <Button tipo="submit" tamano="lg" className="w-full" cargando={enviando}>
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </Button>
      </form>
    </AuthLayout>
  )
}
