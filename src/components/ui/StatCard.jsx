import Card from './Card.jsx'
import Skeleton from './Skeleton.jsx'

export default function StatCard({
  etiqueta,
  valor,
  detalle,
  icono,
  cargando = false,
  className = '',
}) {
  return (
    <Card className={`relative overflow-hidden ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">{etiqueta}</p>
          {cargando ? (
            <Skeleton className="mt-3 h-8 w-16" />
          ) : (
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{valor}</p>
          )}
          {detalle && <p className="mt-1 text-xs leading-relaxed text-muted">{detalle}</p>}
        </div>
        {icono && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
            {icono}
          </span>
        )}
      </div>
    </Card>
  )
}
