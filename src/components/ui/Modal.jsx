import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const FOCALIZABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Modal genérico: overlay, card centrada y cierre con X, Escape o click afuera.
 * `pie` recibe los botones de acción.
 */
export default function Modal({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  children,
  pie,
  className = '',
}) {
  const panelRef = useRef(null)
  const cerrarRef = useRef(onCerrar)
  cerrarRef.current = onCerrar

  useEffect(() => {
    if (!abierto) return undefined

    const overflowPrevio = document.body.style.overflow
    const focoPrevio = document.activeElement
    document.body.style.overflow = 'hidden'

    const timer = window.setTimeout(() => panelRef.current?.focus(), 0)

    function alPresionarTecla(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        cerrarRef.current?.()
        return
      }

      if (e.key !== 'Tab') return
      const elementos = panelRef.current?.querySelectorAll(FOCALIZABLES)
      if (!elementos?.length) return

      const primero = elementos[0]
      const ultimo = elementos[elementos.length - 1]

      if (document.activeElement === panelRef.current) {
        e.preventDefault()
        ;(e.shiftKey ? ultimo : primero).focus()
        return
      }

      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }

    document.addEventListener('keydown', alPresionarTecla)

    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = overflowPrevio
      document.removeEventListener('keydown', alPresionarTecla)
      if (focoPrevio instanceof HTMLElement) focoPrevio.focus()
    }
  }, [abierto])

  if (!abierto) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrarRef.current?.()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        className={`animar-hoja max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 shadow-xl outline-none sm:rounded-card sm:p-6 ${className}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-ink">{titulo}</h2>
            {descripcion && <p className="mt-1 text-sm text-muted">{descripcion}</p>}
          </div>
          <button
            type="button"
            onClick={() => cerrarRef.current?.()}
            aria-label="Cerrar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-canvas hover:text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              className="h-4 w-4"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {children && <div className="mt-4 space-y-3">{children}</div>}

        {pie && (
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {pie}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
