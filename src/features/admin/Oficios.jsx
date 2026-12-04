import { useEffect, useState } from 'react'
import { useToast } from '@/components/ui/Toast.jsx'
import * as oficiosRepo from '@/lib/data/oficios.repo.js'
import * as subareasRepo from '@/lib/data/subareas.repo.js'
import { mensajeError } from '@/lib/errores.js'
import { normalizar } from '@/lib/texto.js'
import Badge from '@/components/ui/Badge.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import Input from '@/components/ui/Input.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import SectionHeader from '@/components/ui/SectionHeader.jsx'
import Select from '@/components/ui/Select.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'

const ORDEN_ESTADO = { pendiente: 0, activo: 1, inactivo: 2 }

export default function Oficios() {
  const { mostrar } = useToast()
  const [oficios, setOficios] = useState([])
  const [subareas, setSubareas] = useState([])
  const [cargando, setCargando] = useState(true)

  const [nuevoNombre, setNuevoNombre] = useState('')
  const [creando, setCreando] = useState(false)

  const [origen, setOrigen] = useState('')
  const [destino, setDestino] = useState('')

  const [editando, setEditando] = useState(null)
  const [editNombre, setEditNombre] = useState('')
  const [guardandoEdit, setGuardandoEdit] = useState(false)
  const [accionando, setAccionando] = useState(null)

  const [subOficio, setSubOficio] = useState('')
  const [subNombre, setSubNombre] = useState('')
  const [editandoSub, setEditandoSub] = useState(null)
  const [editSubNombre, setEditSubNombre] = useState('')
  const [accionandoSub, setAccionandoSub] = useState(null)

  const [abierto, setAbierto] = useState(null)

  async function recargar() {
    const [data, subs] = await Promise.all([
      oficiosRepo.listarTodos(),
      subareasRepo.listarTodas(),
    ])
    setOficios(data)
    setSubareas(subs)
    if (!subOficio && data.length > 0) setSubOficio(data[0].id)
    setCargando(false)
  }

  useEffect(() => {
    recargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const oficiosPendientes = oficios.filter((o) => o.estado === 'pendiente')
  const especialidadesPendientes = subareas.filter((s) => s.estado === 'pendiente')
  const totalPendientes = oficiosPendientes.length + especialidadesPendientes.length

  function toggleAbierto(id) {
    setAbierto((actual) => (actual === id ? null : id))
  }

  async function crearOficio() {
    const nombre = nuevoNombre.trim()
    if (!nombre) {
      mostrar('Escribí el nombre del oficio.', 'error')
      return
    }
    if (oficios.some((o) => normalizar(o.nombre) === normalizar(nombre))) {
      mostrar('Ya existe un oficio con ese nombre.', 'error')
      return
    }
    try {
      setCreando(true)
      const oficio = await oficiosRepo.crear(nombre)
      if (oficio.estado !== 'activo') {
        await oficiosRepo.aprobar(oficio.id, true)
      }
      setNuevoNombre('')
      await recargar()
      mostrar('Oficio creado y activado.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setCreando(false)
    }
  }

  async function resolver(id, aprobar) {
    try {
      setAccionando(id)
      await oficiosRepo.aprobar(id, aprobar)
      await recargar()
      mostrar(aprobar ? 'Oficio aprobado.' : 'Oficio rechazado.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionando(null)
    }
  }

  async function fusionar() {
    if (!origen || !destino) {
      mostrar('Elegí el duplicado y el oficio destino.', 'error')
      return
    }
    try {
      setAccionando('fusion')
      await oficiosRepo.fusionar(origen, destino)
      setOrigen('')
      setDestino('')
      await recargar()
      mostrar('Oficios fusionados.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionando(null)
    }
  }

  function iniciarEdicion(o) {
    setEditando(o.id)
    setEditNombre(o.nombre)
  }

  function cancelarEdicion() {
    setEditando(null)
    setEditNombre('')
  }

  async function guardarNombre(id) {
    const nombre = editNombre.trim()
    if (!nombre) {
      mostrar('El nombre no puede quedar vacío.', 'error')
      return
    }
    try {
      setGuardandoEdit(true)
      await oficiosRepo.renombrar(id, nombre)
      await recargar()
      cancelarEdicion()
      mostrar('Oficio renombrado.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setGuardandoEdit(false)
    }
  }

  async function cambiarEstado(o, activar) {
    if (
      !activar &&
      !window.confirm(`¿Desactivar «${o.nombre}»? Dejará de aparecer en el catálogo y las búsquedas.`)
    ) {
      return
    }
    try {
      setAccionando(o.id)
      await oficiosRepo.aprobar(o.id, activar)
      await recargar()
      mostrar(activar ? 'Oficio reactivado.' : 'Oficio desactivado.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionando(null)
    }
  }

  async function resolverSub(id, aprobar) {
    try {
      setAccionandoSub(id)
      await subareasRepo.aprobar(id, aprobar)
      await recargar()
      mostrar(aprobar ? 'Especialidad aprobada.' : 'Especialidad rechazada.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionandoSub(null)
    }
  }

  async function crearSub() {
    if (!subOficio || !subNombre.trim()) {
      mostrar('Elegí el oficio y escribí el nombre.', 'error')
      return
    }
    try {
      setAccionandoSub('crear')
      await subareasRepo.crear(subOficio, subNombre.trim())
      setSubNombre('')
      setAbierto(subOficio)
      await recargar()
      mostrar('Especialidad propuesta. Aprobala para publicarla.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionandoSub(null)
    }
  }

  async function guardarNombreSub(id) {
    const nombre = editSubNombre.trim()
    if (!nombre) {
      mostrar('El nombre no puede quedar vacío.', 'error')
      return
    }
    try {
      setAccionandoSub(id)
      await subareasRepo.renombrar(id, nombre)
      setEditandoSub(null)
      await recargar()
      mostrar('Especialidad renombrada.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionandoSub(null)
    }
  }

  async function cambiarEstadoSub(s, activar) {
    try {
      setAccionandoSub(s.id)
      await subareasRepo.aprobar(s.id, activar)
      await recargar()
      mostrar(activar ? 'Especialidad reactivada.' : 'Especialidad desactivada.', 'exito')
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setAccionandoSub(null)
    }
  }

  function editorDeNombre(o) {
    if (editando !== o.id) return null
    return (
      <div className="px-5 pb-3">
        <div className="flex items-center gap-2">
          <Input
            className="min-w-0 flex-1"
            value={editNombre}
            onChange={(e) => setEditNombre(e.target.value)}
            placeholder="Nombre del oficio"
          />
          <Button
            className="px-3 py-2 text-sm"
            onClick={() => guardarNombre(o.id)}
            disabled={guardandoEdit}
          >
            {guardandoEdit ? 'Guardando…' : 'Guardar'}
          </Button>
          <Button variante="ghost" className="px-3 py-2 text-sm" onClick={cancelarEdicion}>
            Cancelar
          </Button>
        </div>
      </div>
    )
  }

  function editorDeNombreSub(s) {
    if (editandoSub !== s.id) return null
    return (
      <div className="mt-2 flex items-center gap-2">
        <Input
          className="min-w-0 flex-1"
          value={editSubNombre}
          onChange={(e) => setEditSubNombre(e.target.value)}
          placeholder="Nombre de la especialidad"
        />
        <Button
          className="px-3 py-2 text-sm"
          onClick={() => guardarNombreSub(s.id)}
          disabled={accionandoSub === s.id}
        >
          Guardar
        </Button>
        <Button
          variante="ghost"
          className="px-3 py-2 text-sm"
          onClick={() => setEditandoSub(null)}
        >
          Cancelar
        </Button>
      </div>
    )
  }

  function subareasDe(oficioId) {
    return subareas
      .filter((s) => s.oficioId === oficioId)
      .sort(
        (a, b) =>
          (ORDEN_ESTADO[a.estado] ?? 9) - (ORDEN_ESTADO[b.estado] ?? 9) ||
          a.nombre.localeCompare(b.nombre, 'es'),
      )
  }

  if (cargando) {
    return (
      <div className="space-y-6">
        <PageHeader
          titulo="Oficios"
          descripcion="Creá oficios y especialidades, aprobá pendientes, fusioná duplicados y gestioná el catálogo."
        />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Oficios"
        descripcion="Creá oficios y especialidades, aprobá pendientes, fusioná duplicados y gestioná el catálogo."
      />

      {/* Alta rápida */}
      <Card className="space-y-4" padding="lg">
        <h2 className="font-extrabold text-ink">Alta rápida</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl bg-canvas p-4">
            <div>
              <h3 className="text-sm font-bold">Nuevo oficio</h3>
              <p className="mt-0.5 text-xs text-muted">Se crea activo y listo para usar.</p>
            </div>
            <div className="flex items-end gap-2">
              <Input
                className="min-w-0 flex-1"
                label="Nombre"
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                placeholder="Ej: Instalación de piscinas"
              />
              <Button onClick={crearOficio} disabled={!nuevoNombre.trim() || creando}>
                {creando ? 'Creando…' : 'Crear'}
              </Button>
            </div>
          </div>

          <div className="space-y-3 rounded-xl bg-canvas p-4">
            <div>
              <h3 className="text-sm font-bold">Nueva especialidad</h3>
              <p className="mt-0.5 text-xs text-muted">Elegí el oficio base; quedará pendiente.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
              <Select label="Oficio" value={subOficio} onChange={(e) => setSubOficio(e.target.value)}>
                <option value="">Elegí un oficio</option>
                {oficios.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nombre}
                  </option>
                ))}
              </Select>
              <Input
                label="Nombre"
                value={subNombre}
                onChange={(e) => setSubNombre(e.target.value)}
                placeholder="Ej: Instalaciones sanitarias"
              />
              <Button
                onClick={crearSub}
                disabled={!subOficio || !subNombre.trim() || accionandoSub === 'crear'}
              >
                {accionandoSub === 'crear' ? 'Agregando…' : 'Agregar'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Cola de pendientes */}
      <section>
        <SectionHeader
          titulo="Pendientes de aprobación"
          descripcion={`${totalPendientes} elemento${totalPendientes === 1 ? '' : 's'} esperando revisión.`}
          className="mb-3"
        />

        {totalPendientes === 0 ? (
          <Card className="border-dashed bg-canvas/60 text-center">
            <p className="text-sm text-muted">
              No hay oficios ni especialidades pendientes de aprobación.
            </p>
          </Card>
        ) : (
          <div className="space-y-5">
            {oficiosPendientes.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted">Oficios</p>
                <div className="grid gap-3 xl:grid-cols-2">
                  {oficiosPendientes.map((o) => (
                    <Card key={o.id} className="space-y-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="break-words font-bold text-ink">{o.nombre}</p>
                          <Badge estado="pendiente" className="mt-1">
                            Pendiente
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-2 sm:shrink-0">
                          <Button
                            variante="outline"
                            className="px-3 py-2 text-sm"
                            onClick={() => iniciarEdicion(o)}
                            disabled={guardandoEdit}
                          >
                            Renombrar
                          </Button>
                          <Button
                            className="px-3 py-2 text-sm"
                            onClick={() => resolver(o.id, true)}
                            disabled={accionando === o.id}
                          >
                            Aprobar
                          </Button>
                          <Button
                            variante="outline"
                            className="px-3 py-2 text-sm"
                            onClick={() => resolver(o.id, false)}
                            disabled={accionando === o.id}
                          >
                            Rechazar
                          </Button>
                        </div>
                      </div>
                      {editorDeNombre(o)}
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {especialidadesPendientes.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-muted">
                  Especialidades
                </p>
                <div className="grid gap-3 xl:grid-cols-2">
                  {especialidadesPendientes.map((s) => {
                    const oficio = oficios.find((o) => o.id === s.oficioId)
                    return (
                      <Card key={s.id} className="space-y-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <p className="break-words font-bold text-ink">{s.nombre}</p>
                            <p className="mt-0.5 text-xs font-semibold text-muted">
                              Oficio: {oficio?.nombre ?? s.oficioNombre ?? 'Sin oficio'}
                            </p>
                            <Badge estado="pendiente" className="mt-1">
                              Pendiente
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-2 sm:shrink-0">
                            <Button
                              variante="outline"
                              className="px-3 py-2 text-sm"
                              onClick={() => {
                                setEditandoSub(s.id)
                                setEditSubNombre(s.nombre)
                              }}
                            >
                              Renombrar
                            </Button>
                            <Button
                              className="px-3 py-2 text-sm"
                              onClick={() => resolverSub(s.id, true)}
                              disabled={accionandoSub === s.id}
                            >
                              Aprobar
                            </Button>
                            <Button
                              variante="outline"
                              className="px-3 py-2 text-sm"
                              onClick={() => resolverSub(s.id, false)}
                              disabled={accionandoSub === s.id}
                            >
                              Rechazar
                            </Button>
                          </div>
                        </div>
                        {editorDeNombreSub(s)}
                      </Card>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Fusionar */}
      <Card className="space-y-4">
        <div>
          <h2 className="font-bold">Fusionar oficios duplicados</h2>
          <p className="mt-1 text-sm text-muted">
            Reasigna trabajadores y solicitudes del duplicado al oficio destino, y desactiva
            el duplicado.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Duplicado (a desactivar)" value={origen} onChange={(e) => setOrigen(e.target.value)}>
            <option value="">Elegí un oficio</option>
            {oficios
              .filter((o) => o.estado !== 'inactivo')
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre}
                </option>
              ))}
          </Select>
          <Select label="Oficio destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">Elegí un oficio</option>
            {oficios
              .filter((o) => o.estado !== 'inactivo' && o.id !== origen)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre}
                </option>
              ))}
          </Select>
        </div>
        <Button
          className="w-full sm:w-auto"
          onClick={fusionar}
          disabled={accionando === 'fusion' || !origen || !destino}
        >
          {accionando === 'fusion' ? 'Fusionando…' : 'Fusionar oficios'}
        </Button>
      </Card>

      {/* Catálogo con especialidades desplegables */}
      <section>
        <h2 className="mb-3 text-lg font-bold">Catálogo</h2>
        <p className="mb-2 text-xs text-muted">
          Tocá un oficio para ver y gestionar sus especialidades.
        </p>
        <Card className="p-0">
          {oficios.map((o) => {
            const subs = subareasDe(o.id)
            const abiertoActual = abierto === o.id
            return (
              <div key={o.id} className="border-b border-line last:border-b-0">
                <div
                  className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3 transition hover:bg-canvas"
                  onClick={() => toggleAbierto(o.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') toggleAbierto(o.id)
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-xs text-muted">{abiertoActual ? '▾' : '▸'}</span>
                    <p className="truncate font-semibold text-ink">{o.nombre}</p>
                    <Badge estado={o.estado} />
                    <span className="shrink-0 text-xs text-muted">
                      {subs.length} {subs.length === 1 ? 'especialidad' : 'especialidades'}
                    </span>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variante="ghost"
                      className="px-3 py-1.5 text-sm"
                      onClick={() => iniciarEdicion(o)}
                      disabled={guardandoEdit}
                    >
                      Renombrar
                    </Button>
                    {o.estado === 'activo' && (
                      <Button
                        variante="outline"
                        className="px-3 py-1.5 text-sm"
                        onClick={() => cambiarEstado(o, false)}
                        disabled={accionando === o.id}
                      >
                        Desactivar
                      </Button>
                    )}
                    {o.estado === 'inactivo' && (
                      <Button
                        variante="outline"
                        className="px-3 py-1.5 text-sm"
                        onClick={() => cambiarEstado(o, true)}
                        disabled={accionando === o.id}
                      >
                        Reactivar
                      </Button>
                    )}
                  </div>
                </div>

                {editorDeNombre(o)}

                {abiertoActual && (
                  <div className="space-y-2 bg-canvas/60 px-5 pb-4 pl-10">
                    <h3 className="pt-1 text-xs font-bold uppercase tracking-wide text-muted">
                      Especialidades
                    </h3>

                    {subs.length === 0 ? (
                      <p className="text-sm text-muted">Este oficio no tiene especialidades.</p>
                    ) : (
                      subs.map((s) => (
                        <div key={s.id} className="rounded-xl border border-line bg-surface p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <p className="truncate font-semibold text-ink">{s.nombre}</p>
                              <Badge estado={s.estado} />
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                variante="ghost"
                                className="px-3 py-1.5 text-sm"
                                onClick={() => {
                                  setEditandoSub(s.id)
                                  setEditSubNombre(s.nombre)
                                }}
                              >
                                Renombrar
                              </Button>
                              {s.estado === 'pendiente' ? (
                                <>
                                  <Button
                                    className="px-3 py-1.5 text-sm"
                                    onClick={() => resolverSub(s.id, true)}
                                    disabled={accionandoSub === s.id}
                                  >
                                    Aprobar
                                  </Button>
                                  <Button
                                    variante="outline"
                                    className="px-3 py-1.5 text-sm"
                                    onClick={() => resolverSub(s.id, false)}
                                    disabled={accionandoSub === s.id}
                                  >
                                    Rechazar
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  variante="outline"
                                  className="px-3 py-1.5 text-sm"
                                  onClick={() => cambiarEstadoSub(s, s.estado !== 'activo')}
                                  disabled={accionandoSub === s.id}
                                >
                                  {s.estado === 'activo' ? 'Desactivar' : 'Reactivar'}
                                </Button>
                              )}
                            </div>
                          </div>
                          {editorDeNombreSub(s)}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </Card>
      </section>
    </div>
  )
}
