import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useToast } from '@/components/ui/Toast.jsx'
import * as perfilRepo from '@/lib/data/perfilTrabajador.repo.js'
import * as oficiosRepo from '@/lib/data/oficios.repo.js'
import * as subareasRepo from '@/lib/data/subareas.repo.js'
import * as redesRepo from '@/lib/data/redes.repo.js'
import { subirAvatar } from '@/lib/data/almacenamiento.js'
import { calcularCompletitud } from '@/lib/perfil.js'
import { validarRedes } from '@/lib/redes.js'
import { mensajeError } from '@/lib/errores.js'
import MapaUbicacion from '@/components/mapa/MapaUbicacion.jsx'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import Input from '@/components/ui/Input.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import Textarea from '@/components/ui/Textarea.jsx'
import EspecialidadesOficio from '@/features/oficios/EspecialidadesOficio.jsx'
import OficioPicker from '@/features/oficios/OficioPicker.jsx'
import EditorRedes from '@/features/perfiles/EditorRedes.jsx'
import AvatarUploader from './AvatarUploader.jsx'

function Completitud({ perfil }) {
  const { items, porcentaje, completo } = calcularCompletitud(perfil)
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Completá tu perfil</h2>
        <span className={`text-sm font-bold ${completo ? 'text-success' : 'text-accent-dark'}`}>
          {porcentaje}%
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-canvas">
        <div
          className={`h-full rounded-full transition-all ${completo ? 'bg-success' : 'bg-accent'}`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.clave} className="flex items-center gap-2 text-sm">
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                item.ok ? 'bg-success text-white' : 'border border-line text-transparent'
              }`}
            >
              ✓
            </span>
            <span className={item.ok ? 'text-ink' : 'text-muted'}>{item.texto}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function PerfilTrabajador({ modo = 'edicion', onGuardado }) {
  const { usuario, actualizarUsuario, cerrarSesion } = useAuth()
  const { mostrar } = useToast()
  const navigate = useNavigate()

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [nombre, setNombre] = useState(usuario?.nombre ?? '')
  const [apellido, setApellido] = useState(usuario?.apellido ?? '')
  const [telefono, setTelefono] = useState(usuario?.telefono ?? '')
  const [avatarFile, setAvatarFile] = useState(null)

  const [descripcion, setDescripcion] = useState('')
  const [experiencia, setExperiencia] = useState('')
  const [ubicacion, setUbicacion] = useState('')
  const [latitud, setLatitud] = useState(null)
  const [longitud, setLongitud] = useState(null)
  const [radioKm, setRadioKm] = useState(10)
  const [oficios, setOficios] = useState([])
  const [catalogoOficios, setCatalogoOficios] = useState([])
  const [subareas, setSubareas] = useState([])
  const [opcionesSubareas, setOpcionesSubareas] = useState({})
  const [redes, setRedes] = useState({})
  const [erroresRedes, setErroresRedes] = useState({})

  useEffect(() => {
    let activo = true
    Promise.all([
      perfilRepo.obtener(usuario.id),
      oficiosRepo.listarVisibles(),
      subareasRepo.listarDelTrabajador(usuario.id),
      redesRepo.obtener(usuario.id),
    ])
      .then(([perfil, catalogo, misSubareas, redesGuardadas]) => {
        if (!activo) return
        setDescripcion(perfil.descripcion ?? '')
        setExperiencia(perfil.experiencia ?? '')
        setUbicacion(perfil.ubicacion ?? '')
        setLatitud(perfil.latitud ?? null)
        setLongitud(perfil.longitud ?? null)
        setRadioKm(perfil.radioKm ?? 10)
        setOficios(perfil.oficios ?? [])
        setCatalogoOficios(catalogo)
        setSubareas(
          (misSubareas ?? [])
            .filter((s) => s.estado === 'activo' || s.estado === 'pendiente')
            .map((s) => ({
              id: s.id,
              nombre: s.nombre,
              oficioId: s.oficioId,
              estado: s.estado,
            })),
        )
        setRedes(redesGuardadas ?? {})
        setCargando(false)
      })
      .catch(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [usuario.id])

  useEffect(() => {
    let activo = true
    if (oficios.length === 0) {
      setOpcionesSubareas({})
      return undefined
    }
    Promise.all(
      oficios.map((id) => subareasRepo.listarVisibles(id).then((lista) => [id, lista])),
    )
      .then((entradas) => {
        if (activo) setOpcionesSubareas(Object.fromEntries(entradas))
      })
      .catch(() => {})
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oficios.join(',')])

  function cambiarOficios(nuevos) {
    setOficios(nuevos)
    const permitidos = new Set(nuevos)
    setSubareas((actual) => actual.filter((s) => permitidos.has(s.oficioId)))
  }

  function cambiarSubareas(oficioId, ids, oficioCreado) {
    setSubareas((actual) => {
      const sinOficio = actual.filter((s) => s.oficioId !== oficioId)
      return [
        ...sinOficio,
        ...ids.map((id) => {
          const previa = actual.find((s) => s.id === id)
          if (previa) return previa
          const opcion = (opcionesSubareas[oficioId] ?? []).find((o) => o.id === id)
          return {
            id,
            nombre: opcion?.nombre ?? oficioCreado?.nombre ?? 'Especialidad',
            oficioId,
            estado: opcion?.estado ?? oficioCreado?.estado ?? 'activo',
          }
        }),
      ]
    })
  }

  async function crearSubarea(oficioId, nombre) {
    const nuevo = await subareasRepo.crear(oficioId, nombre)
    setOpcionesSubareas((actual) => ({
      ...actual,
      [oficioId]: [...(actual[oficioId] ?? []), nuevo],
    }))
    return nuevo
  }

  async function guardar() {
    setError('')
    if (!nombre.trim() || !apellido.trim()) {
      setError('El nombre y el apellido no pueden quedar vacíos.')
      return
    }

    const { redes: redesNormalizadas, errores: erroresEncontrados } = validarRedes(redes)
    if (Object.keys(erroresEncontrados).length > 0) {
      setErroresRedes(erroresEncontrados)
      setError('Revisá los enlaces de redes sociales.')
      return
    }

    try {
      setGuardando(true)
      setErroresRedes({})
      const datos = { nombre, apellido, telefono }
      if (avatarFile) {
        datos.avatar = await subirAvatar(usuario.id, avatarFile)
      }
      await actualizarUsuario(datos)
      await perfilRepo.guardar(usuario.id, {
        descripcion,
        experiencia,
        ubicacion,
        latitud,
        longitud,
        radioKm: Math.min(100, Math.max(1, Number(radioKm) || 10)),
        oficios,
        subareas,
      })
      await redesRepo.guardar(usuario.id, redesNormalizadas)
      setRedes(redesNormalizadas)
      mostrar('Perfil actualizado.', 'exito')
      onGuardado?.()
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function salir() {
    await cerrarSesion()
    mostrar('Cerraste sesión.', 'info')
    navigate('/login', { replace: true })
  }

  if (cargando) {
    return (
      <div className="space-y-6">
        <PageHeader
          titulo={modo === 'onboarding' ? 'Armemos tu perfil' : 'Mi perfil profesional'}
          descripcion="Cuanto más completo, más chances de conseguir trabajos."
        />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        titulo={modo === 'onboarding' ? 'Armemos tu perfil' : 'Mi perfil profesional'}
        descripcion={
          modo === 'onboarding'
            ? 'Cuanto más completo, más chances de conseguir trabajos.'
            : 'Actualizá tus oficios, experiencia y zona de trabajo.'
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <div className="order-2 space-y-5 lg:order-1">
          <Card>
            <h2 className="mb-4 font-bold">Foto de perfil</h2>
            <AvatarUploader usuario={{ ...usuario, nombre, apellido }} onChange={setAvatarFile} />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-bold">Datos personales</h2>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
              <Input label="Apellido" value={apellido} onChange={(e) => setApellido(e.target.value)} />
            </div>
            <Input
              label="Teléfono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="+54 11 5824-9102"
            />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-bold">Datos profesionales</h2>
            <Textarea
              label="Descripción"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Contá qué hacés y cómo trabajás."
            />
            <Textarea
              label="Experiencia (opcional)"
              rows={3}
              value={experiencia}
              onChange={(e) => setExperiencia(e.target.value)}
              placeholder="Años de experiencia, formación, tipos de trabajo."
            />
            <MapaUbicacion
              label="Zona de trabajo"
              valor={{ texto: ubicacion, lat: latitud, lng: longitud }}
              onChange={({ texto, lat, lng }) => {
                setUbicacion(texto ?? '')
                setLatitud(lat ?? null)
                setLongitud(lng ?? null)
              }}
              modo="punto"
              radioKm={Number(radioKm) || 0}
              ayuda="Elegí tu base y hasta dónde podés moverte. Los clientes ven tu zona aproximada, no tu dirección exacta."
              altura="h-56"
            />
            <div>
              <Input
                label="Radio de cobertura (km)"
                name="radioKm"
                type="number"
                min="1"
                max="100"
                step="1"
                value={radioKm}
                onChange={(e) => setRadioKm(e.target.value)}
              />
              <p className="mt-1 text-xs text-muted">
                Solo vas a aparecer en búsquedas de clientes dentro de este radio.
              </p>
            </div>
          </Card>

          <EditorRedes
            value={redes}
            onChange={(nuevasRedes) => {
              setRedes(nuevasRedes)
              setErroresRedes({})
            }}
            errores={erroresRedes}
          />

          <Card className="space-y-4">
            <div>
              <h2 className="mb-3 font-bold">Oficios</h2>
              <OficioPicker
                value={oficios}
                onChange={cambiarOficios}
                multiple
                opciones={catalogoOficios}
              />
            </div>

            {oficios.length > 0 && (
              <div className="space-y-3 border-t border-line pt-4">
                <div>
                  <h2 className="font-bold">Especialidades (opcional)</h2>
                  <p className="mt-1 text-xs text-muted">
                    Elegí qué hacés dentro de cada oficio. Mejora tu posición en las búsquedas y
                    le da más contexto al cliente. Podés proponer una nueva: quedará pendiente de
                    aprobación.
                  </p>
                </div>

                {oficios.map((oficioId) => {
                  const nombreOficio =
                    catalogoOficios.find((o) => o.id === oficioId)?.nombre ?? 'Oficio'
                  const seleccionadas = subareas.filter((s) => s.oficioId === oficioId)
                  return (
                    <EspecialidadesOficio
                      key={oficioId}
                      oficioId={oficioId}
                      nombreOficio={nombreOficio}
                      seleccionadas={seleccionadas}
                      opciones={opcionesSubareas[oficioId] ?? []}
                      onCambiar={(nuevosIds, oficioCreado) =>
                        cambiarSubareas(oficioId, nuevosIds, oficioCreado)
                      }
                      onCrear={(nombre) => crearSubarea(oficioId, nombre)}
                    />
                  )
                })}
              </div>
            )}
          </Card>

          {error && <p className="text-sm font-semibold text-danger">{error}</p>}

          <Button className="w-full sm:w-auto" onClick={guardar} disabled={guardando}>
            {guardando
              ? 'Guardando…'
              : modo === 'onboarding'
                ? 'Guardar y continuar'
                : 'Guardar cambios'}
          </Button>

          {modo !== 'onboarding' && (
            <Button variante="outline" className="w-full sm:w-auto" onClick={salir}>
              Cerrar sesión
            </Button>
          )}
        </div>

        <div className="order-1 lg:order-2">
          <div className="lg:sticky lg:top-20">
            <Completitud perfil={{ descripcion, ubicacion, oficios }} />
          </div>
        </div>
      </div>
    </div>
  )
}
