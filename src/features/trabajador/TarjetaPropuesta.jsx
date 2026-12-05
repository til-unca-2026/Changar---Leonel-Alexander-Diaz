import { Link } from 'react-router-dom'
import Avatar from '@/components/ui/Avatar.jsx'
import Badge from '@/components/ui/Badge.jsx'
import Card from '@/components/ui/Card.jsx'
import { fechaRelativa, formatearPesos } from '@/lib/format.js'

export default function TarjetaPropuesta({ propuesta }) {
  const clienteNombre = `${propuesta.clienteNombre ?? ''} ${propuesta.clienteApellido ?? ''}`.trim()
  const oficio = [propuesta.oficioNombre, propuesta.solicitudSubareaNombre]
    .filter(Boolean)
    .join(' · ')

  return (
    <Link to={`/trabajador/solicitudes/${propuesta.solicitudId}`} className="block">
      <Card interactive className="h-full">
        <div className="flex items-start gap-3">
          <Avatar
            usuario={{
              nombre: propuesta.clienteNombre,
              apellido: propuesta.clienteApellido,
              avatarUrl: propuesta.clienteAvatar,
            }}
            tamano="md"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                {clienteNombre && (
                  <p className="truncate text-xs font-semibold text-muted">
                    Propuesta para {clienteNombre}
                  </p>
                )}
                <h2 className="line-clamp-2 font-bold text-ink">{propuesta.solicitudTitulo}</h2>
              </div>
              <Badge estado={propuesta.estado} />
            </div>

            {oficio && (
              <p className="mt-1 text-sm font-semibold text-accent-dark">{oficio}</p>
            )}

            <p className="mt-2 line-clamp-2 text-sm text-muted">{propuesta.descripcion}</p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="font-bold text-ink">
                Tu propuesta: {formatearPesos(propuesta.presupuesto)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{propuesta.solicitudUbicacion}</span>
              <span aria-hidden="true">·</span>
              <span>{fechaRelativa(propuesta.createdAt)}</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  )
}
