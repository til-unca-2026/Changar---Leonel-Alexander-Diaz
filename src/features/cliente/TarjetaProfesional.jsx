import { Link } from 'react-router-dom'
import { formatearDistancia } from '@/lib/geo.js'
import Avatar from '@/components/ui/Avatar.jsx'
import InsigniaReputacion from '@/components/InsigniaReputacion.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'

export default function TarjetaProfesional({
  perfil,
  oficioFiltro = '',
  subareaFiltro = '',
}) {
  const datos = {
    total: perfil.totalValoraciones,
    promedio: perfil.promedio,
    bajas: perfil.bajas,
    reportes: perfil.reportes,
  }

  const especialidades = [...(perfil.subareas ?? [])].sort(
    (a, b) => Number(b.id === subareaFiltro) - Number(a.id === subareaFiltro),
  )
  const especialidadesVisibles = especialidades.slice(0, 4)

  const urlSolicitud =
    `/cliente/solicitudes/nueva?trabajador=${perfil.id}` +
    (oficioFiltro ? `&oficio=${oficioFiltro}` : '') +
    (subareaFiltro ? `&subarea=${subareaFiltro}` : '')

  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <Avatar
          usuario={{
            nombre: perfil.nombre,
            apellido: perfil.apellido,
            avatarUrl: perfil.avatarUrl,
          }}
          tamano="md"
        />
        <div className="min-w-0 flex-1">
          <Link
            to={`/perfiles/${perfil.id}`}
            className="block truncate font-bold text-ink hover:underline"
          >
            {perfil.nombre} {perfil.apellido}
          </Link>
          {perfil.zona && <p className="truncate text-xs text-muted">{perfil.zona}</p>}
          {perfil.distanciaKm != null && (
            <p className="text-xs font-semibold text-accent-dark">
              A {formatearDistancia(perfil.distanciaKm)} de tu ubicación
            </p>
          )}
          <div className="mt-1">
            <InsigniaReputacion datos={datos} perfilId={perfil.id} />
          </div>
        </div>
      </div>

      {perfil.oficios?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {perfil.oficios.map((oficio) => (
            <span
              key={oficio}
              className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-dark"
            >
              {oficio}
            </span>
          ))}
        </div>
      )}

      {especialidadesVisibles.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wide text-muted">
            Especialidades
          </span>
          {especialidadesVisibles.map((s) => (
            <span
              key={s.id}
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                s.id === subareaFiltro
                  ? 'border-accent/40 bg-accent-soft text-accent-dark'
                  : 'border-line bg-canvas text-ink'
              }`}
            >
              {s.nombre}
            </span>
          ))}
          {especialidades.length > especialidadesVisibles.length && (
            <span className="text-[11px] font-semibold text-muted">
              +{especialidades.length - especialidadesVisibles.length}
            </span>
          )}
        </div>
      )}

      {perfil.descripcion && (
        <p className="mt-3 line-clamp-2 text-sm text-muted">{perfil.descripcion}</p>
      )}

      {perfil.suspendido && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-warning">
          ⚠ Cuenta suspendida — no recibe solicitudes por ahora.
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button
          as={Link}
          to={`/perfiles/${perfil.id}`}
          variante="outline"
          className="w-full sm:flex-1"
        >
          Ver perfil
        </Button>
        {perfil.suspendido ? (
          <Button className="w-full sm:flex-1" disabled>
            No disponible
          </Button>
        ) : (
          <Button as={Link} to={urlSolicitud} variante="accent" className="w-full sm:flex-1">
            Enviar solicitud
          </Button>
        )}
      </div>
    </Card>
  )
}
