export default function SectionHeader({ titulo, descripcion, accion, className = '' }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-2 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-lg font-extrabold tracking-tight text-ink">{titulo}</h2>
        {descripcion && <p className="mt-0.5 text-sm text-muted">{descripcion}</p>}
      </div>
      {accion && <div className="flex shrink-0 items-center gap-2">{accion}</div>}
    </div>
  )
}
