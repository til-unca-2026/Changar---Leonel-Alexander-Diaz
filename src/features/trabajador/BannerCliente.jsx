import { Link } from 'react-router-dom'
import Avatar from '@/components/ui/Avatar.jsx'

export default function BannerCliente({ cliente, mensaje = 'Te envió esta solicitud personal' }) {
  if (!cliente) return null

  const nombre = `${cliente.nombre ?? ''} ${cliente.apellido ?? ''}`.trim() || 'Cliente'

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-primary-soft/30 p-3">
      <Link to={`/perfiles/${cliente.id}`} className="shrink-0" aria-label={`Ver perfil de ${nombre}`}>
        <Avatar usuario={cliente} tamano="lg" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Solicitud personal</p>
        <Link
          to={`/perfiles/${cliente.id}`}
          className="block truncate font-bold text-ink hover:text-primary"
        >
          {nombre}
        </Link>
        <p className="text-xs text-muted">{mensaje}</p>
      </div>
      <Link
        to={`/perfiles/${cliente.id}`}
        className="shrink-0 rounded-xl border border-primary/20 bg-surface px-3 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
      >
        Ver perfil
      </Link>
    </div>
  )
}
