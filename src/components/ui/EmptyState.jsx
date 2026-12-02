import Card from './Card.jsx'

export default function EmptyState({ icono, titulo, descripcion, accion, className = '' }) {
  return (
    <Card padding="lg" className={`border-dashed bg-canvas/60 text-center ${className}`}>
      {icono && (
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-dark">
          {icono}
        </div>
      )}
      <h3 className="mt-3 font-extrabold text-ink">{titulo}</h3>
      {descripcion && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{descripcion}</p>}
      {accion && <div className="mt-4 flex flex-wrap justify-center gap-2">{accion}</div>}
    </Card>
  )
}
