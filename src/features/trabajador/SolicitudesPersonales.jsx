import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useToast } from '@/components/ui/Toast.jsx'
import * as solicitudesRepo from '@/lib/data/solicitudes.repo.js'
import { mensajeError } from '@/lib/errores.js'
import { fechaRelativa, formatearPesos } from '@/lib/format.js'
import Badge from '@/components/ui/Badge.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import Input from '@/components/ui/Input.jsx'
import Modal from '@/components/ui/Modal.jsx'
import SectionHeader from '@/components/ui/SectionHeader.jsx'
import Spinner from '@/components/ui/Spinner.jsx'
import BannerCliente from './BannerCliente.jsx'

function IconoBuzon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <path d="M4 13.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5" />
      <path d="M4 13.5A4.5 4.5 0 0 1 8.5 9H10l2 3 2-3h1.5A4.5 4.5 0 0 1 20 13.5V18" />
      <path d="M8 6h8" />
    </svg>
  )
}

export default function SolicitudesPersonales() {
  const { usuario } = useAuth()
  const { mostrar } = useToast()

  const [solicitudes, setSolicitudes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [aceptando, setAceptando] = useState(null)
  const [presupuesto, setPresupuesto] = useState('')
  const [error, setError] = useState('')
  const [procesando, setProcesando] = useState(false)
  const [rechazando, setRechazando] = useState(null)

  async function recargar() {
    setSolicitudes(await solicitudesRepo.listarPersonales(usuario.id))
    setCargando(false)
  }

  useEffect(() => {
    recargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario.id])

  async function aceptar(s) {
    setError('')
    if (!presupuesto || Number(presupuesto) <= 0) {
      setError('Ingresá tu presupuesto.')
      return
    }
    try {
      setProcesando(true)
      await solicitudesRepo.aceptarPersonal(s.id, Number(presupuesto))
      mostrar(
        `Le enviamos tu presupuesto de ${formatearPesos(Number(presupuesto))} a ${s.clienteNombre}. Esperando su confirmación.`,
        'exito',
      )
      setAceptando(null)
      setPresupuesto('')
      await recargar()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setProcesando(false)
    }
  }

  async function confirmarRechazo() {
    if (!rechazando) return
    try {
      setProcesando(true)
      await solicitudesRepo.rechazarPersonal(rechazando.id)
      mostrar('Solicitud rechazada.', 'info')
      setRechazando(null)
      await recargar()
    } catch (err) {
      mostrar(mensajeError(err), 'error')
    } finally {
      setProcesando(false)
    }
  }

  if (cargando) {
    return (
      <section>
        <SectionHeader
          titulo="Solicitudes directas"
          descripcion="Clientes que te eligieron para un trabajo."
          className="mb-3"
        />
        <div className="flex justify-center py-6 text-primary">
          <Spinner className="h-7 w-7" />
        </div>
      </section>
    )
  }

  const pendientes = solicitudes.filter((s) => s.miPropuesta?.estado !== 'enviada')
  const esperando = solicitudes.filter((s) => s.miPropuesta?.estado === 'enviada')

  return (
    <section className="space-y-4">
      <SectionHeader
        titulo="Solicitudes directas"
        descripcion="Clientes que te eligieron desde tu perfil para un trabajo."
        accion={
          solicitudes.length > 0 ? (
            <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
              {solicitudes.length}
            </span>
          ) : null
        }
        className="mb-3"
      />

      {solicitudes.length === 0 ? (
        <Card className="border-dashed bg-canvas/60">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
              <IconoBuzon />
            </span>
            <div>
              <p className="font-bold text-ink">No tenés solicitudes directas por ahora</p>
              <p className="mt-1 text-sm text-muted">
                Cuando un cliente te elija desde tu perfil, la solicitud va a aparecer acá para
                que puedas responder con tu presupuesto.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <>
          {pendientes.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">
                Esperando tu respuesta
              </p>
              {pendientes.map((s) => (
                <Card key={s.id} className="border-primary/30">
                  <BannerCliente cliente={s.cliente} />

                  <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-primary">
                        {[s.oficioNombre, s.subareaNombre].filter(Boolean).join(' · ')}
                      </p>
                      <p className="font-bold text-ink">{s.titulo}</p>
                      <p className="text-xs text-muted">
                        {s.ubicacion} · Recibida {fechaRelativa(s.createdAt)}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-primary">
                      {formatearPesos(s.presupuestoMax)}
                    </p>
                  </div>

                  <p className="mt-2 whitespace-pre-line text-sm text-muted">{s.descripcion}</p>

                  {s.miPropuesta && (
                    <p className="mt-2 text-xs font-semibold text-muted">
                      Tu propuesta anterior no quedó activa. Podés enviar un nuevo presupuesto.
                    </p>
                  )}

                  {aceptando === s.id ? (
                    <div className="mt-3 space-y-3 border-t border-line pt-3">
                      <Input
                        label="Tu presupuesto"
                        type="number"
                        min="0"
                        value={presupuesto}
                        onChange={(e) => setPresupuesto(e.target.value)}
                        placeholder={s.presupuestoMax ? String(s.presupuestoMax) : 'Ej: 15000'}
                      />
                      {Number(presupuesto) > 0 &&
                        s.presupuestoMax != null &&
                        Number(presupuesto) > Number(s.presupuestoMax) && (
                          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-warning">
                            Tu presupuesto supera el máximo que indicó el cliente. Igual podés
                            enviarlo.
                          </p>
                        )}
                      <p className="text-xs text-muted">
                        El cliente deberá confirmar tu presupuesto antes de que se cree la
                        contratación.
                      </p>
                      {error && <p className="text-sm font-semibold text-danger">{error}</p>}
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <Button
                          className="w-full sm:w-auto"
                          onClick={() => aceptar(s)}
                          disabled={procesando}
                        >
                          {procesando ? 'Enviando…' : 'Enviar presupuesto'}
                        </Button>
                        <Button
                          variante="outline"
                          className="w-full sm:w-auto"
                          onClick={() => {
                            setAceptando(null)
                            setPresupuesto('')
                            setError('')
                          }}
                          disabled={procesando}
                        >
                          Volver
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row">
                      <Button
                        className="w-full sm:w-auto"
                        onClick={() => {
                          setAceptando(s.id)
                          setPresupuesto(s.presupuestoMax ? String(s.presupuestoMax) : '')
                          setError('')
                        }}
                      >
                        Responder
                      </Button>
                      <Button
                        as={Link}
                        to={`/trabajador/solicitudes/${s.id}`}
                        variante="outline"
                        className="w-full sm:w-auto"
                      >
                        Ver detalle
                      </Button>
                      <Button
                        variante="outline"
                        className="w-full sm:w-auto"
                        onClick={() => setRechazando(s)}
                        disabled={procesando}
                      >
                        Rechazar
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {esperando.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">
                Esperando confirmación del cliente
              </p>
              {esperando.map((s) => (
                <Card key={s.id} className="border-dashed">
                  <BannerCliente
                    cliente={s.cliente}
                    mensaje="Esperando confirmación de tu presupuesto"
                  />
                  <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-ink">{s.titulo}</p>
                      <p className="text-xs text-muted">
                        {[s.oficioNombre, s.subareaNombre].filter(Boolean).join(' · ')} ·{' '}
                        {s.ubicacion}
                      </p>
                    </div>
                    <Badge estado={s.miPropuesta.estado} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <p className="text-sm text-muted">
                      Tu presupuesto:{' '}
                      <span className="font-bold text-primary">
                        {formatearPesos(s.miPropuesta.presupuesto)}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs text-muted">
                        Enviado {fechaRelativa(s.miPropuesta.createdAt)}
                      </p>
                      <Button
                        as={Link}
                        to={`/trabajador/solicitudes/${s.id}`}
                        variante="outline"
                        tamano="sm"
                      >
                        Ver detalle
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        abierto={Boolean(rechazando)}
        onCerrar={() => !procesando && setRechazando(null)}
        titulo="Rechazar solicitud"
        descripcion="El cliente va a dejar de ver esta solicitud como pendiente de tu respuesta."
        pie={
          <>
            <Button
              variante="outline"
              onClick={() => setRechazando(null)}
              disabled={procesando}
            >
              Volver
            </Button>
            <Button variante="danger" onClick={confirmarRechazo} disabled={procesando}>
              {procesando ? 'Rechazando…' : 'Rechazar solicitud'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink">
          ¿Seguro que querés rechazar la solicitud de{' '}
          <span className="font-bold">{rechazando?.clienteNombre ?? 'este cliente'}</span>?
        </p>
      </Modal>
    </section>
  )
}
