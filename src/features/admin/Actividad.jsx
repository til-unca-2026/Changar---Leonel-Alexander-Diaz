import { Fragment, useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext.jsx'
import * as auditoriaRepo from '@/lib/data/auditoria.repo.js'
import { fechaHora } from '@/lib/format.js'
import { mensajeError } from '@/lib/errores.js'
import Badge from '@/components/ui/Badge.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import InlineAlert from '@/components/ui/InlineAlert.jsx'
import Input from '@/components/ui/Input.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import Select from '@/components/ui/Select.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'

function IconoActividad() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M8 4h8v3H8zM6 6h2v3h8V6h2v14H6zM9 12h6M9 16h6" />
    </svg>
  )
}

const ENTIDADES = {
  publicacion: 'Publicación',
  postulacion: 'Postulación',
  cuenta: 'Cuenta',
  oficio: 'Oficio',
  especialidad: 'Especialidad',
  contratacion: 'Contratación',
  valoracion: 'Valoración',
  reporte: 'Reporte',
  sancion: 'Sanción',
  advertencia: 'Advertencia',
  invitacion: 'Invitación',
  sistema: 'Sistema',
}

const CAMPOS = {
  nombre: 'nombre',
  estado: 'estado',
  titulo: 'título',
  descripcion: 'descripción',
  zona: 'zona',
  ubicacion: 'ubicación',
  telefono: 'teléfono',
  activo: 'activo',
  rol: 'rol',
  presupuesto: 'presupuesto',
  presupuesto_max: 'presupuesto máximo',
  baneado_hasta: 'sanción',
  radio_km: 'radio',
  oficio_id: 'oficio',
  subarea_id: 'especialidad',
  trabajador_id: 'trabajador',
  cliente_id: 'cliente',
  perfil_id: 'perfil',
  solicitud_id: 'solicitud',
  propuesta_id: 'propuesta',
  contratacion_id: 'contratación',
  autor_id: 'autor',
  destinatario_id: 'destinatario',
  reportante_id: 'reportante',
  resuelto_por: 'resuelto por',
  resuelto_a_favor: 'resuelto a favor de',
  sancionado: 'sancionado',
  resuelto_at: 'resuelto el',
  aplicada_por: 'aplicada por',
  cancelado_por: 'cancelado por',
  creado_por: 'creado por',
  motivo_cancelacion: 'motivo de cancelación',
  puntuacion: 'puntuación',
  comentario: 'comentario',
  dias: 'días',
  tipo: 'tipo',
  motivo: 'motivo',
  es_superadmin: 'dueño',
  email: 'email',
  expira_at: 'expira el',
}

const CAMPOS_OCULTOS = new Set([
  'created_at',
  'updated_at',
  'avatar_path',
  'storage_path',
  'token',
  'nombre_normalizado',
])

const ACCIONES = {
  alta: { estado: 'aceptada', texto: 'Alta' },
  cambio: { estado: 'pendiente', texto: 'Cambio' },
  baja: { estado: 'cancelada', texto: 'Baja' },
}

const ACCIONES_POR_TABLA = {
  perfiles: {
    alta: 'Creó cuenta',
    cambio: 'Actualizó cuenta',
    baja: 'Eliminó cuenta',
  },
  perfiles_cliente: {
    alta: 'Creó perfil de cliente',
    cambio: 'Actualizó perfil de cliente',
    baja: 'Eliminó perfil de cliente',
  },
  perfiles_trabajador: {
    alta: 'Creó perfil profesional',
    cambio: 'Actualizó perfil profesional',
    baja: 'Eliminó perfil profesional',
  },
  perfil_contacto: {
    alta: 'Agregó teléfono',
    cambio: 'Actualizó teléfono',
    baja: 'Eliminó teléfono',
  },
  oficios: {
    alta: 'Creó oficio',
    cambio: 'Actualizó oficio',
    baja: 'Eliminó oficio',
  },
  oficio_subareas: {
    alta: 'Propuso especialidad',
    cambio: 'Actualizó especialidad',
    baja: 'Eliminó especialidad',
  },
  trabajador_oficios: {
    alta: 'Agregó oficio a su perfil',
    cambio: 'Actualizó oficios de su perfil',
    baja: 'Quitó oficio de su perfil',
  },
  trabajador_subareas: {
    alta: 'Agregó especialidad a su perfil',
    cambio: 'Actualizó especialidades de su perfil',
    baja: 'Quitó especialidad de su perfil',
  },
  portfolio_fotos: {
    alta: 'Agregó foto de portfolio',
    cambio: 'Actualizó foto de portfolio',
    baja: 'Eliminó foto de portfolio',
  },
  solicitudes: {
    alta: 'Publicó solicitud',
    cambio: 'Actualizó solicitud',
    baja: 'Eliminó solicitud',
  },
  solicitud_fotos: {
    alta: 'Agregó foto a solicitud',
    cambio: 'Actualizó foto de solicitud',
    baja: 'Eliminó foto de solicitud',
  },
  propuestas: {
    alta: 'Envió postulación',
    cambio: 'Actualizó postulación',
    baja: 'Retiró postulación',
  },
  contrataciones: {
    alta: 'Creó contratación',
    cambio: 'Actualizó contratación',
    baja: 'Eliminó contratación',
  },
  contratacion_evidencias: {
    alta: 'Agregó evidencia',
    cambio: 'Actualizó evidencia',
    baja: 'Eliminó evidencia',
  },
  valoraciones: {
    alta: 'Dejó valoración',
    cambio: 'Actualizó valoración',
    baja: 'Eliminó valoración',
  },
  reportes: {
    alta: 'Reportó cuenta',
    cambio: 'Actualizó reporte',
    baja: 'Eliminó reporte',
  },
  sanciones: {
    alta: 'Sancionó cuenta',
    cambio: 'Actualizó sanción',
    baja: 'Eliminó sanción',
  },
  marcas_advertencia: {
    alta: 'Advirtió cuenta',
    cambio: 'Actualizó advertencia',
    baja: 'Eliminó advertencia',
  },
  invitaciones_admin: {
    alta: 'Invitó administrador',
    cambio: 'Actualizó invitación',
    baja: 'Eliminó invitación',
  },
}

const DESCRIPCIONES_HISTORICAS = new Set([
  'Movimiento de oficios del trabajador',
  'Movimiento de especialidades del trabajador',
  'Teléfono de perfil',
])

const FILTROS_INICIALES = {
  actorId: '',
  actorRol: '',
  receptorId: '',
  receptorTipo: '',
  entidad: 'prioritarias',
  desde: '',
  hasta: '',
  soloTerceros: false,
}

function capitalizar(texto) {
  if (!texto) return ''
  const limpio = String(texto).replace(/_/g, ' ')
  return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

function nombreUsuario(usuario) {
  return (
    [usuario.nombre, usuario.apellido].filter(Boolean).join(' ') ||
    usuario.email ||
    'Usuario'
  )
}

function legible(valor, completo = false) {
  if (valor === null || valor === undefined) return '—'
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
  if (typeof valor === 'object') return JSON.stringify(valor)
  const texto = String(valor)
  return completo ? texto : texto.slice(0, 90)
}

function valorAntes(cambios) {
  if (cambios && typeof cambios === 'object' && 'antes' in cambios) return cambios.antes
  return cambios
}

function valorDespues(cambios) {
  if (cambios && typeof cambios === 'object' && 'despues' in cambios) return cambios.despues
  return undefined
}

function esHistorico(evento) {
  return DESCRIPCIONES_HISTORICAS.has(evento.descripcion)
}

function accionRealizada(evento) {
  const estado = evento.detalle?.estado?.despues
  const estadoAntes = evento.detalle?.estado?.antes

  if (evento.tabla === 'oficio_subareas' && evento.accion === 'cambio') {
    if (estado === 'activo') {
      return estadoAntes === 'inactivo'
        ? 'Reactivó especialidad'
        : 'Aprobó especialidad'
    }
    if (estado === 'inactivo') {
      return estadoAntes === 'activo'
        ? 'Desactivó especialidad'
        : 'Rechazó especialidad'
    }
    return 'Actualizó especialidad'
  }

  if (evento.tabla === 'propuestas' && evento.accion === 'cambio') {
    if (estado === 'aceptada') return 'Aceptó postulación'
    if (estado === 'rechazada') return 'Rechazó postulación'
    if (estado === 'retirada') return 'Retiró postulación'
    return 'Actualizó postulación'
  }

  if (evento.tabla === 'solicitudes' && evento.accion === 'cambio') {
    if (estado === 'asignada') return 'Asignó solicitud'
    if (estado === 'cerrada') return 'Cerró solicitud'
    if (estado === 'cancelada') return 'Canceló solicitud'
    if (estado === 'rechazada') return 'Rechazó solicitud'
    return 'Actualizó solicitud'
  }

  if (evento.tabla === 'contrataciones' && evento.accion === 'cambio') {
    if (estado === 'completado') return 'Completó contratación'
    if (estado === 'cancelado') return 'Canceló contratación'
    if (estado === 'reportado') return 'Reportó contratación'
    return 'Actualizó contratación'
  }

  if (evento.tabla === 'reportes' && evento.accion === 'cambio') {
    if (estado === 'resuelto') return 'Resolvió reporte'
    if (estado === 'descartado') return 'Descartó reporte'
    return 'Actualizó reporte'
  }

  if (evento.tabla === 'invitaciones_admin' && evento.accion === 'cambio') {
    if (estado === 'aceptada') return 'Aceptó invitación'
    if (estado === 'cancelada') return 'Canceló invitación'
    if (estado === 'expirada') return 'Expiró invitación'
    return 'Actualizó invitación'
  }

  return (
    ACCIONES_POR_TABLA[evento.tabla]?.[evento.accion] ??
    `${capitalizar(evento.accion)} ${ENTIDADES[evento.entidadTipo] ?? evento.tabla}`
  )
}

function receptorTexto(evento) {
  if (evento.receptorTipo === 'oficio') {
    return evento.receptorNombre ? `Oficio ${evento.receptorNombre}` : 'Oficio'
  }
  if (evento.receptorTipo === 'invitacion') {
    return evento.receptorNombre
      ? `Invitación a ${evento.receptorNombre}`
      : 'Invitación'
  }
  if (evento.receptorTipo === 'usuario') {
    const rol = evento.receptorRol ? capitalizar(evento.receptorRol) : ''
    return [rol, evento.receptorNombre].filter(Boolean).join(' ') || 'Usuario'
  }
  if (evento.receptorTipo === 'sistema') return evento.receptorNombre || 'Sistema'
  return evento.receptorNombre || '—'
}

function DetalleEvento({ evento }) {
  const pares = Object.entries(evento.detalle ?? {}).filter(
    ([campo]) => !CAMPOS_OCULTOS.has(campo),
  )
  const historico = esHistorico(evento)
  const esCambio = evento.accion === 'cambio'

  return (
    <div className="space-y-3 px-4 py-4 sm:px-5">
      {historico ? (
        <p className="text-sm text-muted">Histórico sin detalle disponible.</p>
      ) : evento.descripcion ? (
        <p className="text-sm text-ink">{evento.descripcion}</p>
      ) : null}

      {pares.length > 0 ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          {pares.map(([campo, cambios]) => (
            <div key={campo} className="rounded-xl bg-surface px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                {CAMPOS[campo] ?? campo}
              </dt>
              <dd className="mt-1 break-words text-sm text-ink">
                <span className="text-muted">{legible(valorAntes(cambios), true)}</span>
                {' → '}
                <span>{legible(valorDespues(cambios), true)}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        !historico &&
        esCambio && <p className="text-sm text-muted">Sin cambios detallados.</p>
      )}
    </div>
  )
}

export default function Actividad() {
  const { usuario } = useAuth()
  const esSuper = Boolean(usuario?.esSuperadmin)

  const [usuarios, setUsuarios] = useState([])
  const [filtros, setFiltros] = useState({ ...FILTROS_INICIALES })
  const [eventos, setEventos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [cargandoMas, setCargandoMas] = useState(false)
  const [error, setError] = useState('')
  const [hayMas, setHayMas] = useState(false)
  const [abiertoId, setAbiertoId] = useState(null)

  useEffect(() => {
    let activo = true
    auditoriaRepo
      .listarUsuarios()
      .then((lista) => activo && setUsuarios(lista))
      .catch(() => activo && setUsuarios([]))
    return () => {
      activo = false
    }
  }, [])

  useEffect(() => {
    let activo = true
    setCargando(true)
    setError('')
    setAbiertoId(null)
    const timer = setTimeout(() => {
      auditoriaRepo
        .listar(filtros)
        .then((lista) => {
          if (!activo) return
          setEventos(lista)
          setHayMas(lista.length === auditoriaRepo.POR_PAGINA)
        })
        .catch((err) => activo && setError(mensajeError(err)))
        .finally(() => activo && setCargando(false))
    }, 250)
    return () => {
      activo = false
      clearTimeout(timer)
    }
  }, [filtros])

  async function cargarMas() {
    try {
      setCargandoMas(true)
      const lista = await auditoriaRepo.listar({
        ...filtros,
        offset: eventos.length,
      })
      setEventos((actual) => [...actual, ...lista])
      setHayMas(lista.length === auditoriaRepo.POR_PAGINA)
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargandoMas(false)
    }
  }

  function cambiarFiltro(nombre, valor) {
    setFiltros((actual) => {
      const siguiente = { ...actual, [nombre]: valor }
      if (
        nombre === 'receptorTipo' &&
        (valor === 'oficio' || valor === 'sistema')
      ) {
        siguiente.receptorId = ''
        siguiente.soloTerceros = false
      }
      if (nombre === 'receptorId' && !valor) {
        siguiente.soloTerceros = false
      }
      return siguiente
    })
  }

  function limpiarFiltros() {
    setFiltros({ ...FILTROS_INICIALES })
    setAbiertoId(null)
  }

  const hayFiltros =
    filtros.actorId ||
    filtros.actorRol ||
    filtros.receptorId ||
    filtros.receptorTipo ||
    filtros.entidad !== FILTROS_INICIALES.entidad ||
    filtros.desde ||
    filtros.hasta ||
    filtros.soloTerceros

  const receptorUsuarioDeshabilitado =
    filtros.receptorTipo === 'oficio' || filtros.receptorTipo === 'sistema'

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Actividad"
        descripcion={
          esSuper
            ? 'Registro de todas las acciones, incluidas las de administradores.'
            : 'Registro de acciones sobre clientes, trabajadores, publicaciones y postulaciones.'
        }
      />

      <Card className="space-y-4" padding="lg">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Ejecutor"
            value={filtros.actorId}
            onChange={(e) => cambiarFiltro('actorId', e.target.value)}
          >
            <option value="">Todos</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {nombreUsuario(u)} · {capitalizar(u.rol)}
              </option>
            ))}
          </Select>

          <Select
            label="Tipo de ejecutor"
            value={filtros.actorRol}
            onChange={(e) => cambiarFiltro('actorRol', e.target.value)}
          >
            <option value="">Todos</option>
            <option value="cliente">Clientes</option>
            <option value="trabajador">Trabajadores</option>
            <option value="admin">Administradores</option>
            <option value="sistema">Sistema</option>
          </Select>

          <Select
            label="Afectado"
            value={filtros.receptorId}
            disabled={receptorUsuarioDeshabilitado}
            onChange={(e) => cambiarFiltro('receptorId', e.target.value)}
          >
            <option value="">Todos</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {nombreUsuario(u)} · {capitalizar(u.rol)}
              </option>
            ))}
          </Select>

          <Select
            label="Tipo de afectado"
            value={filtros.receptorTipo}
            onChange={(e) => cambiarFiltro('receptorTipo', e.target.value)}
          >
            <option value="">Todos</option>
            <option value="usuario">Usuarios (todos)</option>
            <option value="cliente">Clientes</option>
            <option value="trabajador">Trabajadores</option>
            <option value="admin">Administradores</option>
            <option value="oficio">Oficios</option>
            <option value="sistema">Sistema</option>
          </Select>

          <Select
            label="Entidad"
            value={filtros.entidad}
            onChange={(e) => cambiarFiltro('entidad', e.target.value)}
          >
            <option value="prioritarias">
              Publicaciones, postulaciones y cuentas
            </option>
            <option value="todo">Todo</option>
            <option value="publicaciones">Publicaciones</option>
            <option value="postulaciones">Postulaciones</option>
            <option value="cuentas">Cuentas</option>
            <option value="oficios">Oficios y especialidades</option>
            <option value="contrataciones">Contrataciones y valoraciones</option>
            <option value="moderacion">Reportes y sanciones</option>
            <option value="administracion">Administración</option>
          </Select>

          <Input
            label="Desde"
            type="date"
            value={filtros.desde}
            onChange={(e) => cambiarFiltro('desde', e.target.value)}
          />

          <Input
            label="Hasta"
            type="date"
            value={filtros.hasta}
            onChange={(e) => cambiarFiltro('hasta', e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            className={`flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink transition ${
              filtros.receptorId ? '' : 'opacity-60'
            }`}
          >
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line accent-primary focus:ring-primary"
              checked={filtros.soloTerceros}
              disabled={!filtros.receptorId}
              onChange={(e) =>
                cambiarFiltro('soloTerceros', e.target.checked)
              }
            />
            Solo acciones de otra cuenta
          </label>

          {hayFiltros && (
            <Button variante="ghost" tamano="sm" onClick={limpiarFiltros}>
              Limpiar filtros
            </Button>
          )}
        </div>
      </Card>

      {error && (
        <InlineAlert tono="error" titulo="No pudimos cargar la actividad">
          {error}
        </InlineAlert>
      )}

      {cargando ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : eventos.length === 0 ? (
        <EmptyState
          icono={<IconoActividad />}
          titulo="No hay actividad para mostrar"
          descripcion="Probá ampliando el rango de fechas o limpiando los filtros."
        />
      ) : (
        <>
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-canvas text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold">Ejecutor</th>
                    <th className="px-4 py-3 font-semibold">Acción</th>
                    <th className="px-4 py-3 font-semibold">Receptor</th>
                    <th className="px-4 py-3 text-right font-semibold">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {eventos.map((evento) => {
                    const accion = ACCIONES[evento.accion] ?? ACCIONES.cambio
                    const nombreActor =
                      evento.actorNombre || evento.actorEmail || 'Sistema'
                    const detalleActor = [
                      evento.actorRol ? capitalizar(evento.actorRol) : '',
                      evento.actorEmail,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                    const abierto = abiertoId === evento.id

                    return (
                      <Fragment key={evento.id}>
                        <tr className="align-top">
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                            {fechaHora(evento.createdAt)}
                          </td>

                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink">
                              {nombreActor}
                              {evento.esSuperadmin && (
                                <span className="ml-2 text-xs font-bold text-success">
                                  Dueño
                                </span>
                              )}
                            </p>
                            <p className="break-all text-xs text-muted">
                              {detalleActor || 'Sistema'}
                            </p>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-ink">
                                {accionRealizada(evento)}
                              </span>
                              <Badge estado={accion.estado}>{accion.texto}</Badge>
                              {esHistorico(evento) && (
                                <Badge estado="neutral">Histórico</Badge>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-muted">
                              {ENTIDADES[evento.entidadTipo] ?? evento.tabla}
                            </p>
                          </td>

                          <td className="px-4 py-3 text-sm text-ink">
                            {receptorTexto(evento)}
                          </td>

                          <td className="px-4 py-3 text-right">
                            <Button
                              variante="ghost"
                              tamano="sm"
                              aria-expanded={abierto}
                              onClick={() =>
                                setAbiertoId(abierto ? null : evento.id)
                              }
                            >
                              {abierto ? 'Ocultar' : 'Ver detalle'}
                            </Button>
                          </td>
                        </tr>

                        {abierto && (
                          <tr className="bg-canvas">
                            <td colSpan={5} className="p-0">
                              <DetalleEvento evento={evento} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {hayMas && (
            <div className="flex justify-center">
              <Button
                variante="outline"
                onClick={cargarMas}
                disabled={cargandoMas}
              >
                {cargandoMas ? 'Cargando…' : 'Cargar más'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
