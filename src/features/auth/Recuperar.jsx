import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as authRepo from '@/lib/data/auth.repo.js'
import { mensajeError } from '@/lib/errores.js'
import AuthLayout from '@/components/layout/AuthLayout.jsx'
import Button from '@/components/ui/Button.jsx'
import InlineAlert from '@/components/ui/InlineAlert.jsx'
import Input from '@/components/ui/Input.jsx'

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
    <AuthLayout
      titulo="Recuperá tu contraseña"
      descripcion="Te vamos a enviar un link para que puedas crear una contraseña nueva."
      pie={
        <>
          <Link to="/login" className="font-bold text-link hover:text-primary-dark">
            Volver a iniciar sesión
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="valeria@email.com"
          autoComplete="email"
          required
        />

        {error && <InlineAlert tono="error">{error}</InlineAlert>}

        {enviado && (
          <InlineAlert tono="exito" titulo="Revisá tu correo">
            Si existe una cuenta con ese email, te enviamos un link para restablecer la contraseña.
            Revisá también la carpeta de spam.
          </InlineAlert>
        )}

        <Button
          tipo="submit"
          tamano="lg"
          className="w-full"
          cargando={enviando}
          disabled={cooldown > 0}
        >
          {enviando
            ? 'Enviando…'
            : cooldown > 0
              ? `Reenviar en ${cooldown}s`
              : enviado
                ? 'Reenviar link'
                : 'Enviar link'}
        </Button>
      </form>
    </AuthLayout>
  )
}
