export default function ProgressBar({
  valor = 0,
  tono = 'accent',
  etiqueta,
  className = '',
}) {
  const porcentaje = Math.min(100, Math.max(0, Number(valor) || 0))
  const color = tono === 'success' ? 'bg-success' : 'bg-accent'

  return (
    <div className={className}>
      {etiqueta && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs font-semibold">
          <span className="text-muted">{etiqueta}</span>
          <span className="font-extrabold text-ink">{porcentaje}%</span>
        </div>
      )}
      <div
        className="h-2 overflow-hidden rounded-full bg-canvas"
        role="progressbar"
        aria-valuenow={porcentaje}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${color}`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  )
}
