import { useId } from 'react'

export default function Input({
  label,
  id,
  error,
  ayuda,
  icono,
  accion,
  required = false,
  className = '',
  ...props
}) {
  const autoId = useId()
  const inputId = id || props.name || autoId
  const mensajeError = typeof error === 'string' ? error : ''
  const ayudaId = ayuda ? `${inputId}-ayuda` : undefined
  const errorId = mensajeError ? `${inputId}-error` : undefined
  const descrito = [ayudaId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        {icono && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
            {icono}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={descrito}
          className={`w-full rounded-xl border bg-surface px-4 py-3 text-base text-ink outline-none transition placeholder:text-muted/60 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted ${
            icono ? 'pl-11' : ''
          } ${accion ? 'pr-14' : ''} ${
            mensajeError
              ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
              : 'border-line focus:border-primary focus:ring-2 focus:ring-primary/20'
          }`}
          {...props}
        />
        {accion && (
          <span className="absolute inset-y-0 right-1.5 flex items-center">{accion}</span>
        )}
      </div>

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
