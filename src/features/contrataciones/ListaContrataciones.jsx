import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import * as contratacionesRepo from '@/lib/data/contrataciones.repo.js'
import { fechaRelativa, formatearPesos } from '@/lib/format.js'
import Avatar from '@/components/ui/Avatar.jsx'
import Badge from '@/components/ui/Badge.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import Tabs from '@/components/ui/Tabs.jsx'

const ACTIVOS = ['en_curso', 'pendiente_confirmacion', 'reportado']

function IconoContrato() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  )
}

export default function ListaContrataciones() {
  const { usuario } = useAuth()
  const [contrataciones, setContrataciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('todas')

  useEffect(() => {
    let activo = true
    contratacionesRepo
      .listar()
      .then((data) => activo && setContrataciones(data))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [])

  const esCliente = usuario.rol === 'cliente'
  const base = esCliente ? '/cliente' : '/trabajador'

  const activas = contrataciones.filter((c) => ACTIVOS.includes(c.estado))
  const completadas = contrataciones.filter((c) => c.estado === 'completado')
  const canceladas = contrataciones.filter((c) => c.estado === 'cancelado')

  const visibles =
    filtro === 'activas'
      ? activas
      : filtro === 'completadas'
        ? completadas
        : filtro === 'canceladas'
          ? canceladas
          : contrataciones

  const tabs = [
    { id: 'todas', etiqueta: 'Todas', contador: contrataciones.length },
    { id: 'activas', etiqueta: 'En curso', contador: activas.length },
    { id: 'completadas', etiqueta: 'Completadas', contador: completadas.length },
    { id: 'canceladas', etiqueta: 'Canceladas', contador: canceladas.length },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Contrataciones"
        descripcion="Seguí el estado de tus servicios acordados y sus próximos pasos."
      />

      <Tabs items={tabs} valor={filtro} onChange={setFiltro} ariaLabel="Filtrar contrataciones" />

      {cargando ? (
        <div className="grid gap-3 xl:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : visibles.length === 0 ? (
        <EmptyState
          icono={<IconoContrato />}
          titulo={
            contrataciones.length === 0
              ? 'Todavía no tenés contrataciones'
              : 'No hay contrataciones en esta sección'
          }
          descripcion={
            contrataciones.length === 0
              ? esCliente
                ? 'Cuando aceptes una propuesta, la contratación va a aparecer acá.'
                : 'Cuando un cliente acepte una de tus propuestas, la vas a ver acá.'
              : 'Probá con otro filtro para ver el resto de tus servicios.'
          }
        />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {visibles.map((c) => {
            const contraparte = esCliente ? c.trabajador : c.cliente
            return (
              <Link key={c.id} to={`${base}/contrataciones/${c.id}`} className="block">
                <Card interactive>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar usuario={contraparte} tamano="md" />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-ink">
                          {contraparte.nombre} {contraparte.apellido}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {c.oficioNombre} · {c.solicitudTitulo}
                        </p>
                      </div>
                    </div>
                    <Badge estado={c.estado} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="font-bold text-ink">{formatearPesos(c.presupuesto)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{c.solicitudUbicacion}</span>
                    <span aria-hidden="true">·</span>
                    <span>{fechaRelativa(c.createdAt)}</span>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
