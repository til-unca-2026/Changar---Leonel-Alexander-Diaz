import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useToast } from '@/components/ui/Toast.jsx'
import * as solicitudesRepo from '@/lib/data/solicitudes.repo.js'
import * as perfilClienteRepo from '@/lib/data/perfilCliente.repo.js'
import * as perfilesRepo from '@/lib/data/perfiles.repo.js'
import * as subareasRepo from '@/lib/data/subareas.repo.js'
import { mensajeError } from '@/lib/errores.js'
import { formatearPesos } from '@/lib/format.js'
import { mismaZona } from '@/lib/geo.js'
import MapaUbicacion from '@/components/mapa/MapaUbicacion.jsx'
import OficioPicker from '@/features/oficios/OficioPicker.jsx'
import Avatar from '@/components/ui/Avatar.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import FileDrop from '@/components/ui/FileDrop.jsx'
import InlineAlert from '@/components/ui/InlineAlert.jsx'
import Input from '@/components/ui/Input.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import Select from '@/components/ui/Select.jsx'
import Textarea from '@/components/ui/Textarea.jsx'

const VACIO = {
  oficioId: '',
  subareaId: '',
  titulo: '',
  descripcion: '',
  ubicacion: '',
  latitud: null,
  longitud: null,
  presupuestoMax: '',
}

function TarjetaPreview({
  nombreOficio,
  nombreEspecialidad,
  form,
  fotos,
  avisoZona,
  zonaPerfil,
  destino,
  mostrarMapa = false,
}) {
  const nombreDestino = [destino?.nombre, destino?.apellido].filter(Boolean).join(' ')
  const tieneUbicacion = form.latitud != null && form.longitud != null

  return (
    <Card>
      {destino && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary-soft p-3">
          <Avatar usuario={destino} tamano="md" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-primary-dark">
              Solicitud directa para
            </p>
            <p className="truncate font-bold text-ink">{nombreDestino || 'Profesional'}</p>
            <p className="text-xs text-muted">Solo esta persona va a recibir la solicitud.</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-accent/20 bg-accent-soft/70 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              Oficio requerido
            </p>
            <p className="mt-1 text-lg font-extrabold text-accent-dark">
              {nombreOficio || 'Oficio sin elegir'}
            </p>
          </div>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-bold text-accent-dark shadow-sm">
            {nombreEspecialidad || 'Sin especialidad'}
          </span>
        </div>
        <p className="mt-3 text-xs text-muted">
          {destino
            ? `Solo ${nombreDestino || 'este profesional'} verá esta solicitud.`
            : 'Se publicará para profesionales de la zona.'}
        </p>
      </div>

      <h2 className="mt-4 text-xl font-extrabold">
        {form.titulo || 'Título de la solicitud'}
      </h2>
      <p className="mt-3 whitespace-pre-line text-ink">
        {form.descripcion || 'La descripción va a aparecer acá.'}
      </p>

      <dl className="mt-4 grid gap-3 rounded-xl border border-line bg-canvas/60 p-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">Zona / área</dt>
          <dd className="mt-1 font-semibold text-ink">{form.ubicacion || 'Sin definir'}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
            Presupuesto máximo
          </dt>
          <dd className="mt-1 font-semibold text-ink">
            {formatearPesos(form.presupuestoMax || null)}
          </dd>
        </div>
      </dl>

      {mostrarMapa && tieneUbicacion && (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted">
            Área elegida
          </p>
          <MapaUbicacion
            label="Zona de la solicitud"
            valor={{ texto: form.ubicacion, lat: form.latitud, lng: form.longitud }}
            soloLectura
            altura="h-44"
          />
        </div>
      )}

      {avisoZona && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-warning">
          Esta ubicación es distinta a tu zona de perfil ({zonaPerfil?.texto}). Los
          profesionales verán la zona que elegiste para este trabajo.
        </p>
      )}

      {fotos.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="text-xs font-semibold text-muted">Fotos ({fotos.length})</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {fotos.map((foto, i) => (
              <div
                key={i}
                className="aspect-square overflow-hidden rounded-xl border border-line bg-canvas"
              >
                {foto.url && (
                  <img src={foto.url} alt={foto.nombre} className="h-full w-full object-cover" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

export default function NuevaSolicitud() {
  const { usuario } = useAuth()
  const { mostrar } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const trabajadorParam = params.get('trabajador')
  const oficioParam = params.get('oficio')
  const subareaParam = params.get('subarea')

  const [paso, setPaso] = useState('form')
  const [form, setForm] = useState(VACIO)
  const [nombreOficio, setNombreOficio] = useState('')
  const [opcionesSubareas, setOpcionesSubareas] = useState([])
  const [cargandoSubareas, setCargandoSubareas] = useState(false)
  const [zonaPerfil, setZonaPerfil] = useState(null)
  const [fotos, setFotos] = useState([])
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [destino, setDestino] = useState(null)
  const [oficiosDestino, setOficiosDestino] = useState([])
  const [cargandoDestino, setCargandoDestino] = useState(Boolean(trabajadorParam))

  const esPersonal = Boolean(trabajadorParam)
  const nombreEspecialidad =
    opcionesSubareas.find((s) => s.id === form.subareaId)?.nombre ?? ''
  const avisoZona = Boolean(
    zonaPerfil?.texto &&
      form.ubicacion &&
      !mismaZona(
        { texto: form.ubicacion, lat: form.latitud, lng: form.longitud },
        zonaPerfil,
      ),
  )

  // Precarga la ubicación con la zona declarada en el perfil del cliente.
  useEffect(() => {
    if (usuario?.rol !== 'cliente') return undefined
    let activo = true
    perfilClienteRepo.obtener(usuario.id).then((perfil) => {
      if (!activo) return
      if (perfil.zona || perfil.latitud) {
        setZonaPerfil({
          texto: perfil.zona,
          lat: perfil.latitud,
          lng: perfil.longitud,
        })
      }
      if (perfil.zona || perfil.latitud) {
        setForm((f) =>
          f.ubicacion
            ? f
            : {
                ...f,
                ubicacion: perfil.zona ?? '',
                latitud: perfil.latitud ?? null,
                longitud: perfil.longitud ?? null,
              },
        )
      }
    })
    return () => {
      activo = false
    }
  }, [usuario?.id, usuario?.rol])

  // Si viene dirigido a un trabajador, lo cargamos y pre-seleccionamos su oficio.
  useEffect(() => {
    if (!trabajadorParam) {
      setDestino(null)
      setOficiosDestino([])
      setCargandoDestino(false)
      return undefined
    }
    let activo = true
    setCargandoDestino(true)
    Promise.all([
      perfilesRepo.obtenerTrabajador(trabajadorParam),
      perfilesRepo.oficiosDe(trabajadorParam),
    ])
      .then(([perfil, oficiosTrabajador]) => {
        if (!activo) return
        setDestino(perfil)
        setOficiosDestino(oficiosTrabajador)
        const elegido =
          oficiosTrabajador.find((o) => o.id === oficioParam) ?? oficiosTrabajador[0]
        if (elegido) {
          setForm((f) => (f.oficioId ? f : { ...f, oficioId: elegido.id }))
          setNombreOficio((actual) => actual || elegido.nombre)
        }
      })
      .catch(() => {})
      .finally(() => activo && setCargandoDestino(false))
    return () => {
      activo = false
    }
  }, [trabajadorParam, oficioParam])

  // Carga las especialidades del oficio elegido. Si la URL trae una, se
  // selecciona solo cuando pertenece a ese oficio.
  useEffect(() => {
    if (!form.oficioId) {
      setOpcionesSubareas([])
      setCargandoSubareas(false)
      return undefined
    }

    let activo = true
    setCargandoSubareas(true)
    subareasRepo
      .listarVisibles(form.oficioId)
      .then((lista) => {
        if (!activo) return
        setOpcionesSubareas(lista)
        setForm((f) => {
          if (f.subareaId && lista.some((s) => s.id === f.subareaId)) return f
          if (!f.subareaId && subareaParam && lista.some((s) => s.id === subareaParam)) {
            return { ...f, subareaId: subareaParam }
          }
          return f.subareaId ? { ...f, subareaId: '' } : f
        })
      })
      .catch(() => activo && setOpcionesSubareas([]))
      .finally(() => activo && setCargandoSubareas(false))

    return () => {
      activo = false
    }
  }, [form.oficioId, subareaParam])

  function campo(nombre) {
    return (e) => setForm((f) => ({ ...f, [nombre]: e.target.value }))
  }

  function cambiarOficio(id, oficio) {
    setForm((f) => ({ ...f, oficioId: id, subareaId: '' }))
    setNombreOficio(oficio?.nombre ?? '')
  }

  function usarZonaPerfil() {
    if (!zonaPerfil) return
    setForm((f) => ({
      ...f,
      ubicacion: zonaPerfil.texto ?? '',
      latitud: zonaPerfil.lat ?? null,
      longitud: zonaPerfil.lng ?? null,
    }))
  }

  function irAPreview(e) {
    e.preventDefault()
    setError('')
    if (!form.oficioId || !form.titulo || !form.descripcion || !form.ubicacion) {
      setError('Completá oficio, título, descripción y ubicación.')
      return
    }
    setPaso('preview')
    window.scrollTo({ top: 0 })
  }

  async function confirmar() {
    try {
      setEnviando(true)
      await solicitudesRepo.crear({
        clienteId: usuario.id,
        oficioId: form.oficioId,
        subareaId: form.subareaId || null,
        oficioNombre: nombreOficio,
        titulo: form.titulo,
        descripcion: form.descripcion,
        ubicacion: form.ubicacion,
        latitud: form.latitud,
        longitud: form.longitud,
        presupuestoMax: form.presupuestoMax || null,
        fotos,
        trabajadorDestinoId: destino?.id ?? null,
      })
      mostrar(
        destino ? 'Solicitud enviada.' : 'Solicitud publicada.',
        'exito',
      )
      navigate('/cliente/solicitudes', { replace: true })
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setEnviando(false)
    }
  }

  if (esPersonal && !cargandoDestino && destino?.id && !destino.habilitado) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="py-10 text-center">
          <p className="font-bold text-ink">Este profesional no está disponible</p>
          <p className="mt-1 text-sm text-muted">
            Tiene la cuenta suspendida, así que no puede recibir solicitudes por ahora.
          </p>
          <Link to="/cliente/explorar" className="mt-4 inline-block font-bold text-link">
            Volver a explorar
          </Link>
        </Card>
      </div>
    )
  }

  if (paso === 'preview') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-warning">
          Previsualización — {destino ? 'todavía no fue enviada' : 'todavía no está publicada'}
        </div>

        <TarjetaPreview
          nombreOficio={nombreOficio}
          nombreEspecialidad={nombreEspecialidad}
          form={form}
          fotos={fotos}
          avisoZona={avisoZona}
          zonaPerfil={zonaPerfil}
          destino={destino}
          mostrarMapa
        />

        {error && <InlineAlert tono="error">{error}</InlineAlert>}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button className="w-full sm:flex-1" onClick={confirmar} disabled={enviando}>
            {enviando
              ? destino
                ? 'Enviando…'
                : 'Publicando…'
              : destino
                ? 'Confirmar envío'
                : 'Confirmar publicación'}
          </Button>
          <Button
            variante="outline"
            className="w-full sm:flex-1"
            onClick={() => setPaso('form')}
            disabled={enviando}
          >
            Editar
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        titulo={destino ? 'Enviar solicitud' : 'Publicar solicitud'}
        descripcion="Contá qué necesitás y recibí propuestas de profesionales de tu zona."
        volver="/cliente"
      />

      {destino && (
        <Card className="border-accent/30 bg-accent-soft">
          <p className="text-xs font-semibold text-accent-dark">Solicitud dirigida a</p>
          <div className="mt-2 flex items-center gap-3">
            <Avatar usuario={destino} tamano="md" />
            <div className="min-w-0">
              <p className="truncate font-bold text-ink">
                {destino.nombre} {destino.apellido}
              </p>
              <p className="text-xs text-muted">
                Solo {destino.nombre} va a recibir esta solicitud.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <form onSubmit={irAPreview} className="space-y-4">
          <div>
            <OficioPicker
              label="¿Qué servicio necesitás?"
              value={form.oficioId}
              onChange={cambiarOficio}
              permitirCrear={!esPersonal}
              opciones={esPersonal ? oficiosDestino : null}
              placeholder={
                esPersonal ? 'Elegí uno de sus oficios…' : 'Buscar o agregar un oficio…'
              }
            />
            {esPersonal && (
              <p
                className={`mt-1.5 text-xs ${
                  !cargandoDestino && oficiosDestino.length === 0
                    ? 'font-semibold text-danger'
                    : 'text-muted'
                }`}
              >
                {cargandoDestino
                  ? 'Cargando los oficios del profesional…'
                  : oficiosDestino.length === 0
                    ? 'Este profesional no tiene oficios activos cargados.'
                    : `Solo se muestran los oficios que ofrece ${destino?.nombre ?? 'el profesional'}.`}
              </p>
            )}
          </div>

          {form.oficioId && (cargandoSubareas || opcionesSubareas.length > 0) && (
            <Select
              label="Especialidad (opcional)"
              name="subareaId"
              value={form.subareaId}
              onChange={(e) =>
                setForm((f) => ({ ...f, subareaId: e.target.value }))
              }
              disabled={cargandoSubareas}
              title={nombreEspecialidad || 'No especificar'}
              resumen={form.subareaId ? nombreEspecialidad : ''}
              ayuda="Ayuda a que la solicitud llegue a profesionales con esa especialidad. Podés dejarla vacía."
            >
              <option value="">
                {cargandoSubareas ? 'Cargando especialidades…' : 'No especificar'}
              </option>
              {opcionesSubareas.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </Select>
          )}

          <Input
            label="Título"
            name="titulo"
            value={form.titulo}
            onChange={campo('titulo')}
            placeholder="Ej: Arreglar canilla de cocina"
          />

          <Textarea
            label="Descripción"
            name="descripcion"
            value={form.descripcion}
            onChange={campo('descripcion')}
            placeholder="Contá qué necesitás, el problema y cualquier detalle útil."
          />

          <MapaUbicacion
            label="Ubicación de la solicitud"
            valor={{ texto: form.ubicacion, lat: form.latitud, lng: form.longitud }}
            onChange={({ texto, lat, lng }) =>
              setForm((f) => ({
                ...f,
                ubicacion: texto ?? '',
                latitud: lat ?? null,
                longitud: lng ?? null,
              }))
            }
            ayuda="Tu perfil ya tiene una zona. Si el trabajo es en otro lugar, cambiala acá."
            altura="h-60"
          />

          {avisoZona && (
            <div className="rounded-xl border border-warning/25 bg-amber-50 px-3 py-2.5 text-sm text-warning">
              <p className="font-semibold">
                La ubicación es distinta a tu zona de perfil ({zonaPerfil?.texto}).
              </p>
              <button
                type="button"
                onClick={usarZonaPerfil}
                className="mt-1 font-bold text-link hover:underline"
              >
                Usar mi zona de perfil
              </button>
            </div>
          )}

          <Input
            label="Presupuesto máximo (opcional)"
            name="presupuestoMax"
            type="number"
            min="0"
            value={form.presupuestoMax}
            onChange={campo('presupuestoMax')}
            placeholder="Ej: 15000"
          />

          <div>
            <p className="mb-1.5 text-sm font-semibold text-ink">Fotos (opcional)</p>
            <FileDrop max={5} onChange={setFotos} />
          </div>

          {error && <InlineAlert tono="error">{error}</InlineAlert>}

          <Button
            tipo="submit"
            className="w-full sm:w-auto"
            disabled={esPersonal && !cargandoDestino && oficiosDestino.length === 0}
          >
            Previsualizar
          </Button>
        </form>

        {/* Previsualización en vivo (solo desktop) */}
        <div className="hidden lg:block lg:sticky lg:top-20">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
            Previsualización
          </p>
          <TarjetaPreview
            nombreOficio={nombreOficio}
            nombreEspecialidad={nombreEspecialidad}
            form={form}
            fotos={fotos}
            avisoZona={avisoZona}
            zonaPerfil={zonaPerfil}
            destino={destino}
          />
        </div>
      </div>
    </div>
  )
}
