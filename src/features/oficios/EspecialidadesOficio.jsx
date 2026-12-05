import { useId, useState } from 'react'
import Badge from '@/components/ui/Badge.jsx'
import Button from '@/components/ui/Button.jsx'
import OficioPicker from './OficioPicker.jsx'

/**
 * Selector compacto de especialidades para un oficio.
 * Muestra las elegidas como chips y despliega el buscador solo al editar.
 */
export default function EspecialidadesOficio({
  oficioId,
  nombreOficio,
  seleccionadas = [],
  opciones = [],
  onCambiar = () => {},
  onCrear,
}) {
  const [abierto, setAbierto] = useState(false)
  const panelId = useId()
  const ids = seleccionadas.map((s) => s.id)

  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink">{nombreOficio}</p>

          {seleccionadas.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {seleccionadas.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-semibold text-ink"
                >
                  {s.nombre}
                  {s.estado === 'pendiente' && (
                    <Badge estado="pendiente" className="px-2 py-0.5 text-[10px]">
                      Pendiente
                    </Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => onCambiar(ids.filter((id) => id !== s.id))}
                    aria-label={`Quitar ${s.nombre}`}
                    className="flex h-4 w-4 items-center justify-center rounded-full text-muted transition hover:bg-red-50 hover:text-danger"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className="h-3 w-3"
                      aria-hidden="true"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted">
              Sin especialidades definidas. Es opcional, pero ayuda a que te encuentren.
            </p>
          )}
        </div>

        <Button
          variante={seleccionadas.length > 0 ? 'outline' : 'soft'}
          tamano="sm"
          className="shrink-0"
          onClick={() => setAbierto((actual) => !actual)}
          aria-expanded={abierto}
          aria-controls={abierto ? panelId : undefined}
        >
          {abierto ? 'Cerrar' : seleccionadas.length > 0 ? 'Editar' : 'Elegir'}
        </Button>
      </div>

      {abierto && (
        <div id={panelId} className="mt-3 border-t border-line pt-3">
          <OficioPicker
            multiple
            value={ids}
            onChange={(nuevosIds, oficioCreado) => onCambiar(nuevosIds, oficioCreado)}
            opciones={opciones}
            crear={onCrear}
            seleccionarAlCrear={false}
            placeholder="Buscar o proponer una especialidad…"
          />
          <p className="mt-2 text-xs text-muted">
            Las que propongas quedan pendientes de aprobación del administrador.
          </p>
        </div>
      )}
    </div>
  )
}
