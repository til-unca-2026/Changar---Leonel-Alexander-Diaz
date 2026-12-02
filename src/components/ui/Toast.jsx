import { createContext, useCallback, useContext, useState } from 'react'

const ToastContext = createContext(null)

const ESTILOS = {
  info: 'bg-ink text-white',
  exito: 'bg-success text-white',
  error: 'bg-danger text-white',
}

const ICONOS = {
  info: 'i',
  exito: '✓',
  error: '!',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const mostrar = useCallback((mensaje, tipo = 'info') => {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { id, mensaje, tipo }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  return (
    <ToastContext.Provider value={{ mostrar }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`animar-entrada pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg ${
              ESTILOS[t.tipo] ?? ESTILOS.info
            }`}
          >
            <span
              aria-hidden="true"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-extrabold"
            >
              {ICONOS[t.tipo] ?? ICONOS.info}
            </span>
            {t.mensaje}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider')
  return ctx
}
