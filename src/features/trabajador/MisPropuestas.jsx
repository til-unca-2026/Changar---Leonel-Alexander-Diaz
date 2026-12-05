import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import * as propuestasRepo from '@/lib/data/propuestas.repo.js'
import Button from '@/components/ui/Button.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import TarjetaPropuesta from './TarjetaPropuesta.jsx'

const FILTROS = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'enviada', etiqueta: 'Enviadas' },
  { id: 'aceptada', etiqueta: 'Aceptadas' },
  { id: 'rechazada', etiqueta: 'Rechazadas' },
  { id: 'retirada', etiqueta: 'Retiradas' },
]

function IconoPropuesta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  )
}

export default function MisPropuestas() {
  const { usuario } = useAuth()
  const [propuestas, setPropuestas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('todas')

  useEffect(() => {
    let activo = true
    propuestasRepo
      .listarPorTrabajador(usuario.id)
      .then((data) => activo && setPropuestas(data))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [usuario.id])

  const conteos = useMemo(() => {
    const base = { todas: propuestas.length }
    for (const f of FILTROS) {
      if (f.id === 'todas') continue
      base[f.id] = propuestas.filter((p) => p.estado === f.id).length
    }
    return base
  }, [propuestas])

  const visibles = useMemo(
    () => (filtro === 'todas' ? propuestas : propuestas.filter((p) => p.estado === filtro)),
    [propuestas, filtro],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Mis propuestas"
        descripcion="Seguí el estado de las postulaciones que enviaste."
        accion={
          <Button as={Link} to="/trabajador/explorar" className="w-full sm:w-auto">
            Explorar solicitudes
          </Button>
        }
      />

      {cargando ? (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : propuestas.length === 0 ? (
        <EmptyState
          icono={<IconoPropuesta />}
          titulo="Todavía no enviaste propuestas"
          descripcion="Explorá las solicitudes abiertas y postulate a la que mejor se adapte a tus oficios."
          accion={
            <Button as={Link} to="/trabajador/explorar">
              Explorar solicitudes
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar propuestas por estado">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltro(f.id)}
                aria-pressed={filtro === f.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold transition ${
                  filtro === f.id
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-surface text-muted hover:border-primary/40 hover:text-primary'
                }`}
              >
                {f.etiqueta}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    filtro === f.id ? 'bg-white/20 text-white' : 'bg-canvas text-muted'
                  }`}
                >
                  {conteos[f.id] ?? 0}
                </span>
              </button>
            ))}
          </div>

          {visibles.length === 0 ? (
            <EmptyState
              icono={<IconoPropuesta />}
              titulo="No hay propuestas en este estado"
              descripcion="Probá con otro filtro para ver el resto de tus postulaciones."
              accion={
                <Button variante="outline" onClick={() => setFiltro('todas')}>
                  Ver todas
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {visibles.map((p) => (
                <TarjetaPropuesta key={p.id} propuesta={p} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
