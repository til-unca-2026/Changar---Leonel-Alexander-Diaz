import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useSolicitudesCliente } from '@/hooks/useSolicitudes.js'
import * as contratacionesRepo from '@/lib/data/contrataciones.repo.js'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import SectionHeader from '@/components/ui/SectionHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import StatCard from '@/components/ui/StatCard.jsx'
import TarjetaSolicitud from './TarjetaSolicitud.jsx'
import TarjetaContratacion from '../contrataciones/TarjetaContratacion.jsx'

const ACTIVOS = ['en_curso', 'pendiente_confirmacion', 'reportado']

function IconoPlus() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function IconoBuscar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

function IconoBandeja() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M4 5h16v14H4z" />
      <path d="M4 13h4l2 3h4l2-3h4" />
    </svg>
  )
}

export default function Dashboard() {
  const { usuario } = useAuth()
  const { solicitudes, cargando } = useSolicitudesCliente(usuario.id)
  const [contrataciones, setContrataciones] = useState([])
  const [cargandoContrataciones, setCargandoContrataciones] = useState(true)

  useEffect(() => {
    let activo = true
    contratacionesRepo
      .listar()
      .then((data) => activo && setContrataciones(data))
      .catch(() => {})
      .finally(() => activo && setCargandoContrataciones(false))
    return () => {
      activo = false
    }
  }, [])

  const activas = contrataciones.filter((c) => ACTIVOS.includes(c.estado))
  const abiertas = solicitudes.filter((s) => s.estado === 'abierta')
  const propuestasRecibidas = solicitudes.reduce(
    (total, s) => total + (s.propuestasCount ?? 0),
    0,
  )
  const porRevisar = abiertas.filter((s) => (s.propuestasCount ?? 0) > 0)

  // Primero las que recibieron postulaciones; luego, por fecha.
  const ordenadas = [...solicitudes].sort((a, b) => {
    const pa = a.propuestasCount > 0 ? 1 : 0
    const pb = b.propuestasCount > 0 ? 1 : 0
    if (pa !== pb) return pb - pa
    return new Date(b.createdAt) - new Date(a.createdAt)
  })
  const recientes = ordenadas.slice(0, 3)

  return (
    <div className="space-y-6">
      <PageHeader
        titulo={`Hola, ${usuario.nombre} 👋`}
        descripcion="Este es el pulso de tus solicitudes y servicios."
        accion={
          <>
            <Button
              as={Link}
              to="/cliente/explorar"
              variante="outline"
              icono={<IconoBuscar />}
              className="w-full sm:w-auto"
            >
              Buscar profesional
            </Button>
            <Button
              as={Link}
              to="/cliente/solicitudes/nueva"
              icono={<IconoPlus />}
              className="w-full sm:w-auto"
            >
              Publicar solicitud
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          etiqueta="Solicitudes abiertas"
          valor={abiertas.length}
          detalle="Esperando propuestas"
          cargando={cargando}
          icono={<IconoBandeja />}
        />
        <StatCard
          etiqueta="Propuestas recibidas"
          valor={propuestasRecibidas}
          detalle={
            porRevisar.length > 0
              ? `${porRevisar.length} solicitud${porRevisar.length === 1 ? '' : 'es'} para revisar`
              : 'Todo al día'
          }
          cargando={cargando}
          icono={<IconoBuscar />}
        />
        <StatCard
          etiqueta="En curso"
          valor={activas.length}
          detalle="Servicios activos o por confirmar"
          cargando={cargandoContrataciones}
          icono={<IconoPlus />}
        />
      </div>

      {porRevisar.length > 0 && (
        <Card className="border-warning/25 bg-amber-50/60">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-warning">
                <IconoBandeja />
              </span>
              <div>
                <p className="font-extrabold text-ink">Tenés propuestas para revisar</p>
                <p className="mt-0.5 text-sm text-muted">
                  {porRevisar.length} solicitud{porRevisar.length === 1 ? '' : 'es'} recibió
                  propuestas. Compará opciones y elegí al profesional.
                </p>
              </div>
            </div>
            <Button
              as={Link}
              to="/cliente/solicitudes"
              variante="outline"
              tamano="sm"
              className="shrink-0"
            >
              Revisar solicitudes
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {activas.length > 0 && (
            <section>
              <SectionHeader
                titulo="En curso / requiere acción"
                descripcion="Servicios acordados que necesitan tu seguimiento."
                accion={
                  <Link to="/cliente/contrataciones" className="text-sm font-bold text-link hover:text-primary-dark">
                    Ver todas
                  </Link>
                }
                className="mb-3"
              />
              <div className="space-y-3">
                {activas.map((c) => (
                  <TarjetaContratacion key={c.id} contratacion={c} esCliente base="/cliente" />
                ))}
              </div>
            </section>
          )}

          <section>
            <SectionHeader
              titulo="Tus solicitudes"
              descripcion="Las últimas publicaciones y su estado."
              accion={
                solicitudes.length > 0 ? (
                  <Link to="/cliente/solicitudes" className="text-sm font-bold text-link hover:text-primary-dark">
                    Ver todas
                  </Link>
                ) : null
              }
              className="mb-3"
            />

            {cargando ? (
              <div className="space-y-3">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : recientes.length === 0 ? (
              <EmptyState
                icono={<IconoBandeja />}
                titulo="Todavía no publicaste nada"
                descripcion="Cuando publiques una solicitud, la vas a ver acá con sus propuestas."
                accion={
                  <Button as={Link} to="/cliente/solicitudes/nueva" icono={<IconoPlus />}>
                    Publicar mi primera solicitud
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {recientes.map((s) => (
                  <TarjetaSolicitud key={s.id} solicitud={s} oficioNombre={s.oficioNombre} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <Card className="border-accent/15 bg-accent-soft">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-accent-dark shadow-sm">
              <IconoBuscar />
            </span>
            <h2 className="mt-3 font-extrabold text-ink">Buscar profesional</h2>
            <p className="mt-1 text-sm text-muted">
              Encontrá uno por oficio y zona, y envíale una solicitud directa.
            </p>
            <Button as={Link} to="/cliente/explorar" variante="accent" className="mt-4 w-full">
              Explorar profesionales
            </Button>
          </Card>

          <Link to="/cliente/contrataciones" className="block">
            <Card interactive className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-bold text-ink">Contrataciones</span>
                <span className="block text-sm text-muted">Todos tus servicios acordados.</span>
              </span>
              <span className="font-bold text-accent-dark" aria-hidden="true">
                →
              </span>
            </Card>
          </Link>

          <Card className="border-line bg-surface">
            <p className="text-sm font-extrabold text-ink">Consejo</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Cuanto más detalle y fotos incluyas en tu solicitud, mejores propuestas vas a
              recibir.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
