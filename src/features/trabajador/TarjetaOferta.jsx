import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '@/components/ui/Badge.jsx'
import ReputacionResumen from '@/components/ReputacionResumen.jsx'
import * as propuestasRepo from '@/lib/data/propuestas.repo.js'
import { fechaRelativa, formatearPesos } from '@/lib/format.js'

function IconoFoto() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="m21 16-5-5L5 19" />
    </svg>
  )
}

export default function TarjetaOferta({ solicitud }) {
  const [postulantes, setPostulantes] = useState(null)

  useEffect(() => {
    let activo = true
    propuestasRepo
      .postulantesDe(solicitud.id)
      .then((n) => activo && setPostulantes(n))
      .catch(() => activo && setPostulantes(null))
    return () => {
      activo = false
    }
  }, [solicitud.id])

  const foto = solicitud.fotos?.[0]?.url

  return (
    <Link to={`/trabajador/solicitudes/${solicitud.id}`} className="block">
      <article className="flex gap-4 rounded-card border border-line bg-surface p-4 shadow-card transition duration-200 hover:border-accent/40 hover:shadow-card-hover">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-soft text-accent-dark">
          {foto ? (
            <img src={foto} alt="" className="h-full w-full object-cover" />
          ) : (
            <IconoFoto />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-bold text-ink">{solicitud.titulo}</h3>
            <Badge estado={solicitud.estado} />
          </div>
          <p className="mt-0.5 text-sm font-semibold text-accent-dark">
            {solicitud.oficioNombre}
            {solicitud.subareaNombre && (
              <span className="font-normal text-muted"> · {solicitud.subareaNombre}</span>
            )}
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-muted">{solicitud.descripcion}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {postulantes !== null && (
              <>
                <span className="font-semibold text-ink">
                  {postulantes} {postulantes === 1 ? 'postulante' : 'postulantes'}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{solicitud.ubicacion}</span>
            <span aria-hidden="true">·</span>
            <span>{formatearPesos(solicitud.presupuestoMax)}</span>
            <span aria-hidden="true">·</span>
            <span>{fechaRelativa(solicitud.createdAt)}</span>
          </div>

          <div className="mt-2">
            <ReputacionResumen perfilId={solicitud.clienteId} enlaceAdvertencia={false} />
          </div>
        </div>
      </article>
    </Link>
  )
}
