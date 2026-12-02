export default function Tabs({
  items = [],
  valor,
  onChange,
  ariaLabel = 'Secciones',
  className = '',
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-line bg-surface p-1 ${className}`}
    >
      {items.map((item) => {
        const activo = valor === item.id
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activo}
            onClick={() => onChange?.(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold transition ${
              activo
                ? 'bg-accent-soft text-accent-dark shadow-sm'
                : 'text-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            {item.etiqueta}
            {item.contador != null && (
              <span
                className={`rounded-full px-1.5 text-[11px] font-extrabold ${
                  activo ? 'bg-accent/10 text-accent-dark' : 'bg-canvas text-muted'
                }`}
              >
                {item.contador}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
