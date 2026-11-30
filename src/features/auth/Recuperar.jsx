import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as authRepo from '@/lib/data/auth.repo.js'
import { mensajeError } from '@/lib/errores.js'
import Button from '@/components/ui/Button.jsx'
import Input from '@/components/ui/Input.jsx'
import Logo from '@/components/ui/Logo.jsx'

const COOLDOWN_SEG = 60

export default function Recuperar() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const t = setInterval(() => {
      setCooldown((s) => (s <= 1 ? 0 : s - 1))
    }, 1000)
    return () => clearInterval(t)
  }, [cooldown])

  async function onSubmit(e) {
    e.preventDefault()
    setError('')

    const valor = email.trim()
    if (!valor) {
      setError('Ingresá tu email.')
      return
    }

    try {
      setEnviando(true)
      await authRepo.enviarRecuperacion(valor)
      setEnviado(true)
      setCooldown(COOLDOWN_SEG)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="tema-admin mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-16 lg:my-10 lg:min-h-0 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-10 lg:py-10 lg:shadow-sm">
      <Logo />
      <p className="mt-2 text-center text-sm text-muted">
        Conectando trabajo de confianza en tu barrio
      </p>

      <h1 className="mt-10 text-2xl font-extrabold">Recuperá tu contraseña</h1>
      <p className="mt-1 text-muted">
        Te vamos a enviar un link para que puedas crear una contraseña nueva.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="valeria@email.com"
          autoComplete="email"
        />

        {error && <p className="text-sm font-semibold text-danger">{error}</p>}

        {enviado && (
          <p className="rounded-xl bg-primary/5 px-4 py-3 text-sm text-ink">
            Si existe una cuenta con ese email, te enviamos un link para restablecer la contraseña.
            Revisá también la carpeta de spam.
          </p>
        )}

        <Button tipo="submit" className="w-full" disabled={enviando || cooldown > 0}>
          {enviando
            ? 'Enviando…'
            : cooldown > 0
              ? `Reenviar en ${cooldown}s`
              : enviado
                ? 'Reenviar link'
                : 'Enviar link'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        <Link to="/login" className="font-bold text-primary hover:text-primary-dark">
          Volver a iniciar sesión
        </Link>
      </p>
    </div>
  )
}
