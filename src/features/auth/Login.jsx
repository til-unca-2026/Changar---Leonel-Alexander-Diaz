import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useToast } from '@/components/ui/Toast.jsx'
import { mensajeError } from '@/lib/errores.js'
import AuthLayout from '@/components/layout/AuthLayout.jsx'
import Button from '@/components/ui/Button.jsx'
import InlineAlert from '@/components/ui/InlineAlert.jsx'
import Input from '@/components/ui/Input.jsx'

const DESTINO_POR_ROL = {
  cliente: '/cliente',
  trabajador: '/trabajador',
  admin: '/admin',
}

function IconoMail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

export default function Login() {
  const { iniciarSesion } = useAuth()
  const { mostrar } = useToast()
  const navigate = useNavigate()

  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [verPassword, setVerPassword] = useState(false)

  useEffect(() => {
    if (params.get('restablecida') === '1') {
      mostrar('Contraseña actualizada. Iniciá sesión con tu nueva contraseña.', 'exito')
      setParams({}, { replace: true })
    }
  }, [mostrar, params, setParams])

  async function onSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.email || !form.password) {
      setError('Completá email y contraseña.')
      return
    }

    try {
      setEnviando(true)
      const usuario = await iniciarSesion(form)
      mostrar(`Hola de nuevo, ${usuario.nombre}.`, 'exito')
      const destino = DESTINO_POR_ROL[usuario.rol] ?? '/'
      navigate(destino, { replace: true })
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AuthLayout
      titulo="Iniciá sesión"
      descripcion="Ingresá con tu email y contraseña para volver a tu panel."
      pie={
        <>
          ¿No tenés cuenta?{' '}
          <Link to="/registro" className="font-bold text-link hover:text-primary-dark">
            Creá una
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          placeholder="valeria@email.com"
          autoComplete="email"
          icono={<IconoMail />}
        />
        <Input
          label="Contraseña"
          name="password"
          type={verPassword ? 'text' : 'password'}
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
          placeholder="Tu contraseña"
          autoComplete="current-password"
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

        <div className="flex justify-end">
          <Link to="/recuperar" className="text-sm font-bold text-link hover:text-primary-dark">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {error && <InlineAlert tono="error">{error}</InlineAlert>}

        <Button tipo="submit" tamano="lg" className="w-full" cargando={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </Button>
      </form>
    </AuthLayout>
  )
}
