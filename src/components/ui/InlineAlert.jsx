const TONOS = {
  info: {
    caja: 'border-primary/20 bg-primary-soft text-primary',
    icono: 'i',
  },
  exito: {
    caja: 'border-success/20 bg-green-50 text-success',
    icono: '✓',
  },
  aviso: {
    caja: 'border-warning/20 bg-amber-50 text-warning',
    icono: '!',
  },
  error: {
    caja: 'border-danger/20 bg-red-50 text-danger',
    icono: '!',
  },
}

export default function InlineAlert({ tono = 'info', titulo, children, className = '' }) {
  const estilo = TONOS[tono] ?? TONOS.info

  return (
    <div
      role={tono === 'error' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${estilo.caja} ${className}`}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-current/10 text-xs font-extrabold"
      >
        {estilo.icono}
      </span>
      <div className="min-w-0">
        {titulo && <p className="font-bold">{titulo}</p>}
        {children && <div className={titulo ? 'mt-0.5 opacity-90' : 'opacity-90'}>{children}</div>}
      </div>
    </div>
  )
}
