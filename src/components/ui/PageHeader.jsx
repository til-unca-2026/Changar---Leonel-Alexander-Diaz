import { Link } from 'react-router-dom'

function Flecha() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  )
}

/**
 * Encabezado estándar de página: contexto, título y acciones.
 * `volver` puede ser una ruta o una función.
 */
export default function PageHeader({
  titulo,
  descripcion,
  accion,
  volver,
  etiqueta,
  className = '',
}) {
  return (
    <div className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className}`}>
      <div className="min-w-0">
        {volver &&
          (typeof volver === 'string' ? (
            <Link
              to={volver}
              className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-link transition hover:text-primary-dark"
            >
              <Flecha />
              Volver
            </Link>
          ) : (
            <button
              type="button"
              onClick={volver}
              className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-link transition hover:text-primary-dark"
            >
              <Flecha />
              Volver
            </button>
          ))}

        {etiqueta && (
          <span className="mb-2 inline-flex items-center rounded-full bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent-dark">
            {etiqueta}
          </span>
        )}

        <h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-3xl">{titulo}</h1>
        {descripcion && (
          <p className="mt-1 max-w-2xl text-sm text-muted lg:text-base">{descripcion}</p>
        )}
      </div>

      {accion && <div className="flex shrink-0 flex-wrap items-center gap-2">{accion}</div>}
    </div>
  )
}
