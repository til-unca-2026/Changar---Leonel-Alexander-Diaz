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

export default function MisSolicitudes() {
  const { usuario } = useAuth()
  const { solicitudes, cargando } = useSolicitudesCliente(usuario.id)
  const [contrataciones, setContrataciones] = useState([])

  useEffect(() => {
    let activo = true
    contratacionesRepo
      .listar()
      .then((data) => activo && setContrataciones(data))
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [])

  const activas = contrataciones.filter((c) => ACTIVOS.includes(c.estado))

  const requiereConfirmacion = (s) =>
    s.estado === 'abierta' && Boolean(s.trabajadorDestinoId) && s.propuestaPendiente

  const ordenadas = [...solicitudes].sort((a, b) => {
    const ca = requiereConfirmacion(a) ? 1 : 0
    const cb = requiereConfirmacion(b) ? 1 : 0
    if (ca !== cb) return cb - ca
    const pa = a.propuestasCount > 0 ? 1 : 0
    const pb = b.propuestasCount > 0 ? 1 : 0
    if (pa !== pb) return pb - pa
    return new Date(b.createdAt) - new Date(a.createdAt)
  })
  const directas = ordenadas.filter((s) => Boolean(s.trabajadorDestinoId))
  const publicadas = ordenadas.filter((s) => !s.trabajadorDestinoId)

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Mis solicitudes"
        descripcion="Publicá lo que necesitás y seguí las propuestas que recibís."
        accion={
          <Button
            as={Link}
            to="/cliente/solicitudes/nueva"
            icono={<IconoPlus />}
            className="w-full sm:w-auto"
          >
            Nueva solicitud
          </Button>
        }
      />

      {activas.length > 0 && (
        <section>
          <SectionHeader
            titulo="En curso / requiere acción"
            descripcion="Servicios acordados que necesitan tu seguimiento."
            className="mb-3"
          />
          <div className="space-y-3">
            {activas.map((c) => (
              <TarjetaContratacion key={c.id} contratacion={c} esCliente base="/cliente" />
            ))}
          </div>
        </section>
      )}

      {cargando ? (
        <section>
          <SectionHeader
            titulo="Tus solicitudes"
            descripcion="Publicaciones y solicitudes directas."
            className="mb-3"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </section>
      ) : ordenadas.length === 0 ? (
        <EmptyState
          icono={<IconoPlus />}
          titulo="Todavía no creaste ninguna solicitud"
          descripcion="Publicá una solicitud para recibir propuestas o enviá una directa desde el perfil de un profesional."
          accion={
            <Button as={Link} to="/cliente/solicitudes/nueva" icono={<IconoPlus />}>
              Nueva solicitud
            </Button>
          }
        />
      ) : (
        <>
          {directas.length > 0 && (
            <section>
              <SectionHeader
                titulo="Solicitudes directas"
                descripcion="Enviadas a un profesional en particular."
                accion={
                  <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary-dark">
                    {directas.length}
                  </span>
                }
                className="mb-3"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {directas.map((s) => (
                  <TarjetaSolicitud key={s.id} solicitud={s} oficioNombre={s.oficioNombre} />
                ))}
              </div>
            </section>
          )}

          <section>
            <SectionHeader
              titulo="Solicitudes publicadas"
              descripcion="Publicaciones abiertas al feed general."
              accion={
                <span className="rounded-full bg-canvas px-2.5 py-1 text-xs font-bold text-muted">
                  {publicadas.length}
                </span>
              }
              className="mb-3"
            />

            {publicadas.length === 0 ? (
              <Card className="py-8 text-center">
                <p className="font-semibold text-ink">No tenés solicitudes publicadas</p>
                <p className="mt-1 text-sm text-muted">
                  Podés publicar una nueva o enviar una solicitud directa desde el perfil de un
                  profesional.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {publicadas.map((s) => (
                  <TarjetaSolicitud key={s.id} solicitud={s} oficioNombre={s.oficioNombre} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
