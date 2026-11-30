import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase.js'
import * as authRepo from '@/lib/data/auth.repo.js'
import { mensajeError } from '@/lib/errores.js'
import Button from '@/components/ui/Button.jsx'
import Input from '@/components/ui/Input.jsx'
import Logo from '@/components/ui/Logo.jsx'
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

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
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
      <div className="tema-admin flex min-h-screen items-center justify-center text-primary">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  if (estado === 'invalido') {
    return (
      <div className="tema-admin mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16 lg:my-10 lg:min-h-0 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-10 lg:py-10 lg:shadow-sm">
        <Logo />
        <h1 className="mt-10 text-2xl font-extrabold">Link no válido</h1>
        <p className="mt-2 text-muted">
          El link para restablecer la contraseña venció o ya fue usado. Podés pedir uno nuevo.
        </p>
        <Link
          to="/recuperar"
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-3 font-bold text-white hover:bg-primary-dark"
        >
          Pedir nuevo link
        </Link>
        <p className="mt-6 text-center text-sm text-muted">
          <Link to="/login" className="font-bold text-primary hover:text-primary-dark">
            Volver a iniciar sesión
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="tema-admin mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16 lg:my-10 lg:min-h-0 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-10 lg:py-10 lg:shadow-sm">
      <Logo />
      <p className="mt-2 text-center text-sm text-muted">
        Conectando trabajo de confianza en tu barrio
      </p>

      <h1 className="mt-10 text-2xl font-extrabold">Nueva contraseña</h1>
      <p className="mt-1 text-muted">Elegí una contraseña nueva para tu cuenta.</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Input
          label="Nueva contraseña"
          name="password"
          type="password"
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          placeholder="Mínimo 6 caracteres"
          autoComplete="new-password"
        />
        <Input
          label="Repetir contraseña"
          name="confirmar"
          type="password"
          value={form.confirmar}
          onChange={(e) => setForm((f) => ({ ...f, confirmar: e.target.value }))}
          placeholder="Repetí tu contraseña"
          autoComplete="new-password"
        />

        {error && <p className="text-sm font-semibold text-danger">{error}</p>}

        <Button tipo="submit" className="w-full" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </Button>
      </form>
    </div>
  )
}
