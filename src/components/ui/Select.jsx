import { useId } from 'react'

function Chevron() {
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
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

export default function Select({
  label,
  id,
  error,
  ayuda,
  resumen,
  required = false,
  className = '',
  children,
  ...props
}) {
  const autoId = useId()
  const selectId = id || props.name || autoId
  const mensajeError = typeof error === 'string' ? error : ''
  const ayudaId = ayuda ? `${selectId}-ayuda` : undefined
  const errorId = mensajeError ? `${selectId}-error` : undefined
  const descrito = [ayudaId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        <select
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrito}
          className={`w-full appearance-none rounded-xl border bg-surface px-4 py-3 pr-10 text-base text-ink outline-none transition disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted ${
            mensajeError
              ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
              : 'border-line focus:border-primary focus:ring-2 focus:ring-primary/20'
          }`}
          {...props}
        >
          {children}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">
          <Chevron />
        </span>
      </div>

      {resumen && (
        <p className="mt-1.5 text-xs font-semibold text-accent-dark sm:hidden">{resumen}</p>
      )}

      {ayuda && (
        <p id={ayudaId} className="mt-1.5 text-xs text-muted">
          {ayuda}
        </p>
      )}
      {mensajeError && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger">
          {mensajeError}
        </p>
      )}
    </div>
  )
}
