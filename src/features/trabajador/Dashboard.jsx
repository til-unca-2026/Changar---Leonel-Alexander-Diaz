import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import * as perfilRepo from '@/lib/data/perfilTrabajador.repo.js'
import * as propuestasRepo from '@/lib/data/propuestas.repo.js'
import * as contratacionesRepo from '@/lib/data/contrataciones.repo.js'
import { calcularCompletitud } from '@/lib/perfil.js'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import ProgressBar from '@/components/ui/ProgressBar.jsx'
import SectionHeader from '@/components/ui/SectionHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import StatCard from '@/components/ui/StatCard.jsx'
import TarjetaPropuesta from './TarjetaPropuesta.jsx'
import TarjetaContratacion from '../contrataciones/TarjetaContratacion.jsx'
import SolicitudesPersonales from './SolicitudesPersonales.jsx'

const ACTIVOS = ['en_curso', 'pendiente_confirmacion', 'reportado']

function IconoBuscar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

function IconoPropuesta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  )
}

function IconoPerfil() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

export default function Dashboard() {
  const { usuario } = useAuth()
  const [perfil, setPerfil] = useState(null)
  const [propuestas, setPropuestas] = useState([])
  const [contrataciones, setContrataciones] = useState([])
  const [cargandoPerfil, setCargandoPerfil] = useState(true)
  const [cargandoPropuestas, setCargandoPropuestas] = useState(true)

  useEffect(() => {
    let activo = true
    perfilRepo
      .obtener(usuario.id)
      .then((p) => activo && setPerfil(p))
      .catch(() => activo && setPerfil(null))
      .finally(() => activo && setCargandoPerfil(false))
    propuestasRepo
      .listarPorTrabajador(usuario.id)
      .then((data) => activo && setPropuestas(data))
      .finally(() => activo && setCargandoPropuestas(false))
    contratacionesRepo
      .listar()
      .then((data) => activo && setContrataciones(data))
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [usuario.id])

  const completitud = perfil ? calcularCompletitud(perfil) : null
  const activas = contrataciones.filter((c) => ACTIVOS.includes(c.estado))

  const pendientes = useMemo(
    () =>
      propuestas.filter(
        (p) => p.estado === 'enviada' && p.solicitudEstado !== 'cancelada',
      ),
    [propuestas],
  )
  const modificadas = useMemo(
    () =>
      propuestas.filter(
        (p) =>
          (p.estado === 'enviada' && p.solicitudEstado === 'cancelada') ||
          p.estado === 'rechazada' ||
          p.estado === 'retirada',
      ),
    [propuestas],
  )

  const cargandoResumen = cargandoPropuestas || cargandoPerfil

  return (
    <div className="space-y-6">
      <PageHeader
        titulo={`Hola, ${usuario.nombre} 👋`}
        descripcion="Tu perfil, tus propuestas y los trabajos que tenés en marcha."
        accion={
          <Button
            as={Link}
            to="/trabajador/explorar"
            icono={<IconoBuscar />}
            className="w-full sm:w-auto"
          >
            Explorar solicitudes
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          etiqueta="Propuestas enviadas"
          valor={propuestas.length}
          detalle="Postulaciones a solicitudes"
          cargando={cargandoResumen}
          icono={<IconoPropuesta />}
        />
        <StatCard
          etiqueta="Pendientes"
          valor={pendientes.length}
          detalle="Esperando respuesta del cliente"
          cargando={cargandoResumen}
          icono={<IconoPropuesta />}
        />
        <StatCard
          etiqueta="Contrataciones activas"
          valor={activas.length}
          detalle="Trabajos en curso o por confirmar"
          icono={<IconoPerfil />}
        />
        <StatCard
          etiqueta="Perfil completo"
          valor={completitud ? `${completitud.porcentaje}%` : '—'}
          detalle={completitud?.completo ? 'Listo para postular' : 'Completalo para destacar'}
          cargando={cargandoPerfil}
          icono={<IconoPerfil />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {completitud && (
            <Card className={completitud.completo ? 'border-success/20 bg-green-50/40' : ''}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-ink">
                    {completitud.completo
                      ? 'Tu perfil está listo para trabajar'
                      : 'Completá tu perfil para conseguir más trabajos'}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {completitud.completo
                      ? 'Los clientes ven tus oficios, experiencia y portfolio.'
                      : 'Un perfil completo genera más confianza y mejores propuestas.'}
                  </p>
                </div>
                <Link
                  to="/trabajador/perfil"
                  className="text-sm font-bold text-link hover:text-primary-dark"
                >
                  {completitud.completo ? 'Editar perfil' : 'Completar perfil'}
                </Link>
              </div>

              <ProgressBar
                valor={completitud.porcentaje}
                tono={completitud.completo ? 'success' : 'accent'}
                etiqueta="Completitud"
                className="mt-4"
              />

              {!completitud.completo && (
                <>
                  <ul className="mt-4 space-y-1.5 text-sm text-muted">
                    {completitud.items
                      .filter((i) => !i.ok)
                      .slice(0, 3)
                      .map((i) => (
                        <li key={i.clave} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                          Te falta: {i.texto}
                        </li>
                      ))}
                  </ul>
                  <Button as={Link} to="/trabajador/perfil" className="mt-4 w-full sm:w-auto">
                    Completar mi perfil
                  </Button>
                </>
              )}
            </Card>
          )}

          <SolicitudesPersonales />

          {activas.length > 0 && (
            <section>
              <SectionHeader
                titulo="Contrataciones en curso"
                descripcion="Trabajos acordados que necesitan seguimiento."
                accion={
                  <Link to="/trabajador/contrataciones" className="text-sm font-bold text-link hover:text-primary-dark">
                    Ver todas
                  </Link>
                }
                className="mb-3"
              />
              <div className="space-y-3">
                {activas.map((c) => (
                  <TarjetaContratacion key={c.id} contratacion={c} base="/trabajador" />
                ))}
              </div>
            </section>
          )}

          <section>
            <SectionHeader
              titulo="Tus propuestas"
              descripcion="Seguimiento de las postulaciones que enviaste."
              accion={
                propuestas.length > 0 ? (
                  <Link to="/trabajador/propuestas" className="text-sm font-bold text-link hover:text-primary-dark">
                    Ver todas
                  </Link>
                ) : null
              }
              className="mb-3"
            />

            {cargandoPropuestas ? (
              <div className="space-y-3">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : propuestas.length === 0 ? (
              <EmptyState
                icono={<IconoPropuesta />}
                titulo="Todavía no enviaste propuestas"
                descripcion="Explorá las solicitudes abiertas y postulate a la que mejor se adapte a tus oficios."
                accion={
                  <Button as={Link} to="/trabajador/explorar" icono={<IconoBuscar />}>
                    Explorar solicitudes
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {pendientes.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">
                      Pendientes
                    </p>
                    {pendientes.slice(0, 2).map((p) => (
                      <TarjetaPropuesta key={p.id} propuesta={p} />
                    ))}
                  </div>
                )}
                {modificadas.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">
                      Con cambios
                    </p>
                    {modificadas.slice(0, 2).map((p) => (
                      <TarjetaPropuesta key={p.id} propuesta={p} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <Card className="border-accent/15 bg-accent-soft">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-accent-dark shadow-sm">
              <IconoBuscar />
            </span>
            <h2 className="mt-3 font-extrabold text-ink">¿Buscás más trabajo?</h2>
            <p className="mt-1 text-sm text-muted">
              Hay solicitudes abiertas esperando propuestas de profesionales como vos.
            </p>
            <Button as={Link} to="/trabajador/explorar" variante="accent" className="mt-4 w-full">
              Explorar solicitudes
            </Button>
          </Card>

          <Link to="/trabajador/portfolio" className="block">
            <Card interactive className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-bold text-ink">Mi portfolio</span>
                <span className="block text-sm text-muted">Mostrá fotos de tus trabajos.</span>
              </span>
              <span className="font-bold text-accent-dark" aria-hidden="true">
                →
              </span>
            </Card>
          </Link>

          <Link to="/trabajador/perfil" className="block">
            <Card interactive className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-bold text-ink">Mi perfil profesional</span>
                <span className="block text-sm text-muted">Oficios, experiencia y zona.</span>
              </span>
              <span className="font-bold text-accent-dark" aria-hidden="true">
                →
              </span>
            </Card>
          </Link>
        </aside>
      </div>
    </div>
  )
}
