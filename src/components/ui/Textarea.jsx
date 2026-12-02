import { useId } from 'react'

export default function Textarea({
  label,
  id,
  error,
  ayuda,
  required = false,
  className = '',
  rows = 4,
  ...props
}) {
  const autoId = useId()
  const textareaId = id || props.name || autoId
  const mensajeError = typeof error === 'string' ? error : ''
  const ayudaId = ayuda ? `${textareaId}-ayuda` : undefined
  const errorId = mensajeError ? `${textareaId}-error` : undefined
  const descrito = [ayudaId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-semibold text-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={descrito}
        className={`w-full resize-none rounded-xl border bg-surface px-4 py-3 text-base text-ink outline-none transition placeholder:text-muted/60 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted ${
          mensajeError
            ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
            : 'border-line focus:border-primary focus:ring-2 focus:ring-primary/20'
        }`}
        {...props}
      />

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
