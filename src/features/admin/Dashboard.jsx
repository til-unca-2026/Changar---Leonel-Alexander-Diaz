import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as adminRepo from '@/lib/data/admin.repo.js'
import { mensajeError } from '@/lib/errores.js'
import Card from '@/components/ui/Card.jsx'
import InlineAlert from '@/components/ui/InlineAlert.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import SectionHeader from '@/components/ui/SectionHeader.jsx'
import Skeleton, { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import StatCard from '@/components/ui/StatCard.jsx'
import Tabs from '@/components/ui/Tabs.jsx'

function suma(objeto) {
  return Object.values(objeto ?? {}).reduce((acc, n) => acc + n, 0)
}

const PERIODOS = [
  { id: 'todo', etiqueta: 'Todo' },
  { id: '7', etiqueta: '7 días' },
  { id: '30', etiqueta: '30 días' },
  { id: '90', etiqueta: '90 días' },
]

function IconoUsuarios() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function IconoSolicitudes() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M4 4h16v16H4zM4 9h16M8 4v16" />
    </svg>
  )
}

function IconoPropuestas() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  )
}

function IconoContrataciones() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  )
}

function IconoAlerta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01" />
    </svg>
  )
}

function FilaPendiente({ a, etiqueta, cantidad, descripcion }) {
  return (
    <Link
      to={a}
      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 transition hover:border-warning/40 hover:bg-amber-50/40"
    >
      <span className="min-w-0">
        <span className="block text-sm font-bold text-ink">{etiqueta}</span>
        <span className="block text-xs text-muted">{descripcion}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-warning">
          {cantidad}
        </span>
        <span className="font-bold text-warning" aria-hidden="true">
          →
        </span>
      </span>
    </Link>
  )
}

export default function Dashboard() {
  const [metricas, setMetricas] = useState(null)
  const [periodo, setPeriodo] = useState('todo')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')
    const desde =
      periodo === 'todo'
        ? null
        : new Date(Date.now() - Number(periodo) * 86400000).toISOString()

    adminRepo
      .metricas(desde)
      .then((data) => activo && setMetricas(data))
      .catch((e) => activo && setError(mensajeError(e)))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [periodo])

  const cargandoInicial = cargando && !metricas
  const usuarios = metricas?.usuarios_por_rol ?? {}
  const solicitudes = metricas?.solicitudes_por_estado ?? {}
  const propuestas = metricas?.propuestas_por_estado ?? {}
  const contrataciones = metricas?.contrataciones_por_estado ?? {}
  const top = metricas?.top_oficios ?? []
  const cola = metricas?.cola_pendientes ?? {}
  const maxTop = Math.max(1, ...top.map((t) => t.solicitudes))
  const pendientesTotal =
    (cola.oficios ?? 0) + (cola.reportes ?? 0) + (cola.contratos_reportados ?? 0)

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Panel de administración"
        descripcion="Actividad general de ChangAr y tareas de moderación."
        accion={
          <Tabs
            items={PERIODOS}
            valor={periodo}
            onChange={setPeriodo}
            ariaLabel="Período de las métricas"
          />
        }
      />

      {error ? (
        <InlineAlert tono="error" titulo="No pudimos cargar las métricas">
          {error}
        </InlineAlert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              etiqueta="Usuarios"
              valor={suma(usuarios)}
              detalle={`${usuarios.cliente ?? 0} clientes · ${usuarios.trabajador ?? 0} trabajadores`}
              cargando={cargandoInicial}
              icono={<IconoUsuarios />}
            />
            <StatCard
              etiqueta="Solicitudes"
              valor={suma(solicitudes)}
              detalle={`${solicitudes.abierta ?? 0} abiertas`}
              cargando={cargandoInicial}
              icono={<IconoSolicitudes />}
            />
            <StatCard
              etiqueta="Propuestas"
              valor={suma(propuestas)}
              detalle={`${propuestas.enviada ?? 0} pendientes`}
              cargando={cargandoInicial}
              icono={<IconoPropuestas />}
            />
            <StatCard
              etiqueta="Contrataciones"
              valor={suma(contrataciones)}
              detalle={`${contrataciones.en_curso ?? 0} en curso`}
              cargando={cargandoInicial}
              icono={<IconoContrataciones />}
            />
          </div>

          <section>
            <SectionHeader
              titulo="Requiere tu atención"
              descripcion="Elementos pendientes de revisión en la plataforma."
              className="mb-3"
            />

            {cargandoInicial ? (
              <SkeletonCard />
            ) : pendientesTotal > 0 ? (
              <Card className="border-warning/25 bg-amber-50/50">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-warning">
                    <IconoAlerta />
                  </span>
                  <div>
                    <p className="font-extrabold text-ink">
                      {pendientesTotal} elemento{pendientesTotal === 1 ? '' : 's'} pendiente
                      {pendientesTotal === 1 ? '' : 's'}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      Revisá esta cola para mantener la comunidad al día.
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {cola.oficios > 0 && (
                    <FilaPendiente
                      a="/admin/oficios"
                      etiqueta="Oficios por aprobar"
                      cantidad={cola.oficios}
                      descripcion="Especialidades nuevas propuestas por trabajadores."
                    />
                  )}
                  {cola.reportes > 0 && (
                    <FilaPendiente
                      a="/admin/reportes"
                      etiqueta="Reportes de perfil"
                      cantidad={cola.reportes}
                      descripcion="Denuncias que necesitan una decisión."
                    />
                  )}
                  {cola.contratos_reportados > 0 && (
                    <FilaPendiente
                      a="/admin/reportes?tipo=contratos"
                      etiqueta="Contratos reportados"
                      cantidad={cola.contratos_reportados}
                      descripcion="Casos con evidencia y descargos para revisar."
                    />
                  )}
                </div>
              </Card>
            ) : (
              <Card className="border-success/20 bg-green-50/40">
                <p className="font-extrabold text-ink">No hay pendientes de revisión</p>
                <p className="mt-1 text-sm text-muted">
                  La cola de moderación está al día. Podés revisar la actividad reciente.
                </p>
              </Card>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <SectionHeader
                titulo="Top oficios por solicitudes"
                descripcion="Los oficios con más demanda en el período."
                className="mb-4"
              />
              {cargandoInicial ? (
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between gap-3">
                        <Skeleton className="h-3 w-1/3" />
                        <Skeleton className="h-3 w-8" />
                      </div>
                      <Skeleton className="h-2 w-full" />
                    </div>
                  ))}
                </div>
              ) : top.length === 0 ? (
                <p className="text-sm text-muted">No hay solicitudes en este período.</p>
              ) : (
                <div className="space-y-4">
                  {top.map((item) => (
                    <div key={item.oficio}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-semibold text-ink">{item.oficio}</span>
                        <span className="text-muted">{item.solicitudes}</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-canvas">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${(item.solicitudes / maxTop) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <SectionHeader
                titulo="Accesos rápidos"
                descripcion="Las gestiones más frecuentes del panel."
                className="mb-4"
              />
              <div className="space-y-2">
                <Link
                  to="/admin/usuarios"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:border-accent/35 hover:bg-canvas"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-dark">
                      <IconoUsuarios />
                    </span>
                    Gestión de usuarios
                  </span>
                  <span className="font-bold text-accent-dark" aria-hidden="true">
                    →
                  </span>
                </Link>
                <Link
                  to="/admin/reportes"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:border-accent/35 hover:bg-canvas"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-dark">
                      <IconoAlerta />
                    </span>
                    Reportes y descargos
                  </span>
                  <span className="font-bold text-accent-dark" aria-hidden="true">
                    →
                  </span>
                </Link>
                <Link
                  to="/admin/actividad"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:border-accent/35 hover:bg-canvas"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-dark">
                      <IconoSolicitudes />
                    </span>
                    Historial de actividad
                  </span>
                  <span className="font-bold text-accent-dark" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
