import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as adminRepo from '@/lib/data/admin.repo.js'
import { mensajeError } from '@/lib/errores.js'
import { fechaHora, fechaRelativa } from '@/lib/format.js'
import Avatar from '@/components/ui/Avatar.jsx'
import Badge from '@/components/ui/Badge.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import Spinner from '@/components/ui/Spinner.jsx'
import StatCard from '@/components/ui/StatCard.jsx'

const ROL = { cliente: 'Cliente', trabajador: 'Trabajador', admin: 'Administrador' }

const TIPO_SANCION = {
  suspension: { etiqueta: 'Suspensión', estado: 'asignada' },
  bloqueo: { etiqueta: 'Bloqueo', estado: 'cancelado' },
  marca: { etiqueta: 'Advertencia', estado: 'neutral' },
}

function estadoCuenta(usuario) {
  const suspendido = usuario.baneadoHasta && new Date(usuario.baneadoHasta) > new Date()
  if (!usuario.activo) return { etiqueta: 'Baneado', estado: 'cancelado' }
  if (suspendido) return { etiqueta: 'Suspendido', estado: 'asignada' }
  return { etiqueta: 'Activo', estado: 'activo' }
}

function Dato({ etiqueta, valor, className = '' }) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">{etiqueta}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-ink">{valor || '—'}</dd>
    </div>
  )
}

function Chips({ items, vacio }) {
  if (!items?.length) return <p className="text-sm text-muted">{vacio}</p>
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          key={item}
          className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink"
        >
          {item}
        </span>
      ))}
    </div>
  )
}

export default function UsuarioDetalle() {
  const { id } = useParams()
  const [usuario, setUsuario] = useState(null)
  const [historial, setHistorial] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')

    Promise.all([
      adminRepo.obtenerUsuario(id),
      adminRepo.sancionesDe(id).catch(() => []),
    ])
      .then(([cuenta, sanciones]) => {
        if (!activo) return
        setUsuario(cuenta)
        setHistorial(sanciones)
      })
      .catch((err) => activo && setError(mensajeError(err)))
      .finally(() => activo && setCargando(false))

    return () => {
      activo = false
    }
  }, [id])

  async function copiarEmail() {
    if (!usuario?.email) return
    try {
      await navigator.clipboard.writeText(usuario.email)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1800)
    } catch {
      setCopiado(false)
    }
  }

  if (cargando) {
    return (
      <div className="flex justify-center py-16 text-primary">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  if (error || !usuario) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <PageHeader titulo="Ficha de cuenta" volver="/admin/usuarios" />
        <Card className="py-10 text-center">
          <p className="font-bold text-ink">No pudimos abrir esta cuenta</p>
          <p className="mt-1 text-sm text-muted">{error || 'La cuenta no existe.'}</p>
          <Link to="/admin/usuarios" className="mt-4 inline-block font-bold text-link">
            Volver a usuarios
          </Link>
        </Card>
      </div>
    )
  }

  const estado = estadoCuenta(usuario)
  const nombre = `${usuario.nombre} ${usuario.apellido}`.trim()
  const esTrabajador = usuario.rol === 'trabajador'
  const solicitudes = esTrabajador
    ? usuario.solicitudesDirectasRecibidas
    : usuario.solicitudesCliente
  const contrataciones = esTrabajador
    ? usuario.contratacionesTrabajador
    : usuario.contratacionesCliente

  return (
    <div className="space-y-6">
      <PageHeader
        titulo={nombre || 'Cuenta sin nombre'}
        descripcion={`${ROL[usuario.rol] ?? usuario.rol} · ${usuario.email || 'Sin email'}`}
        volver="/admin/usuarios"
        accion={
          <Button as={Link} to={`/perfiles/${usuario.id}`} variante="outline">
            Ver perfil público
          </Button>
        }
      />

      <Card className="border-primary/20 bg-primary-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar usuario={usuario} tamano="lg" />
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold text-ink">{nombre || 'Cuenta sin nombre'}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge estado="neutral">{ROL[usuario.rol] ?? usuario.rol}</Badge>
                <Badge estado={estado.estado}>{estado.etiqueta}</Badge>
                {usuario.esSuperadmin && <Badge estado="activo">Dueño</Badge>}
              </div>
              <p className="mt-2 text-sm text-muted">
                En ChangAr {fechaRelativa(usuario.createdAt)}
              </p>
            </div>
          </div>

          <div className="w-full rounded-xl border border-line bg-surface p-3 sm:w-auto sm:min-w-72">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Email de acceso
            </p>
            <p className="mt-1 break-all text-sm font-bold text-ink">
              {usuario.email || 'Sin email registrado'}
            </p>
            <Button
              variante="outline"
              className="mt-2 px-3 py-2 text-sm"
              onClick={copiarEmail}
              disabled={!usuario.email}
            >
              {copiado ? 'Copiado' : 'Copiar email'}
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          etiqueta={esTrabajador ? 'Solicitudes directas' : 'Solicitudes creadas'}
          valor={solicitudes}
          detalle={esTrabajador ? 'Recibidas de clientes' : 'Publicadas o enviadas'}
        />
        <StatCard
          etiqueta="Propuestas enviadas"
          valor={usuario.propuestasEnviadas}
          detalle="Postulaciones a solicitudes"
        />
        <StatCard
          etiqueta="Contrataciones"
          valor={contrataciones}
          detalle={esTrabajador ? 'Como trabajador' : 'Como cliente'}
        />
        <StatCard
          etiqueta="Portfolio"
          valor={usuario.portfolioFotos}
          detalle="Fotos cargadas"
        />
        <StatCard
          etiqueta="Marcas"
          valor={usuario.marcas}
          detalle="Advertencias privadas"
        />
        <StatCard
          etiqueta="Reportes pendientes"
          valor={usuario.reportesPendientes}
          detalle="Denuncias sin resolver"
        />
      </div>

      <Card>
        <h2 className="font-extrabold text-ink">Datos de la cuenta</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Dato etiqueta="Rol" valor={ROL[usuario.rol] ?? usuario.rol} />
          <Dato etiqueta="Estado" valor={estado.etiqueta} />
          <Dato etiqueta="Email del perfil" valor={usuario.emailPerfil} />
          <Dato etiqueta="Alta en ChangAr" valor={fechaHora(usuario.createdAt)} />
          <Dato etiqueta="Alta en autenticación" valor={fechaHora(usuario.authCreatedAt)} />
          <Dato
            etiqueta="Último acceso"
            valor={usuario.lastSignInAt ? fechaHora(usuario.lastSignInAt) : 'Sin registro'}
          />
          <Dato
            etiqueta="Email confirmado"
            valor={usuario.emailConfirmedAt ? fechaHora(usuario.emailConfirmedAt) : 'No confirmado'}
          />
          <Dato etiqueta="Proveedor" valor={usuario.provider} />
          <Dato etiqueta="Teléfono" valor={usuario.phone} />
          <Dato etiqueta="ID de cuenta" valor={usuario.id} className="sm:col-span-2 xl:col-span-3" />
        </dl>
      </Card>

      {esTrabajador && (
        <Card className="space-y-4">
          <div>
            <h2 className="font-extrabold text-ink">Oficios y especialidades</h2>
            <p className="mt-1 text-sm text-muted">
              Información declarada por la persona en su perfil profesional.
            </p>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">Oficios</p>
            <Chips items={usuario.oficios} vacio="Sin oficios cargados." />
          </div>
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">
              Especialidades
            </p>
            <Chips items={usuario.especialidades} vacio="Sin especialidades cargadas." />
          </div>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-ink">Historial de sanciones</h2>
            <p className="mt-1 text-sm text-muted">Suspensiones, bloqueos y advertencias.</p>
          </div>
          <span className="rounded-full bg-canvas px-2.5 py-1 text-xs font-bold text-muted">
            {historial.length}
          </span>
        </div>

        {historial.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-canvas/50 px-4 py-5 text-center text-sm text-muted">
            Sin sanciones ni advertencias registradas.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {historial.map((sancion) => {
              const tipo = TIPO_SANCION[sancion.tipo] ?? {
                etiqueta: sancion.tipo,
                estado: 'neutral',
              }
              return (
                <div
                  key={sancion.id}
                  className="rounded-xl border border-line bg-canvas/50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge estado={tipo.estado}>{tipo.etiqueta}</Badge>
                      {sancion.dias != null && (
                        <span className="text-xs font-semibold text-muted">
                          {sancion.dias} días
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted">{fechaHora(sancion.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-sm text-ink">{sancion.motivo}</p>
                  {sancion.aplicadaPor && (
                    <p className="mt-1 text-xs text-muted">Aplicada por {sancion.aplicadaPor}</p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
