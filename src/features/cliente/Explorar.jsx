import { useEffect, useState } from 'react'
import { useOficios } from '@/hooks/useSolicitudes.js'
import * as perfilesRepo from '@/lib/data/perfiles.repo.js'
import * as subareasRepo from '@/lib/data/subareas.repo.js'
import { aproximarCoordenadas } from '@/lib/geo.js'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import Input from '@/components/ui/Input.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import Select from '@/components/ui/Select.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import TarjetaProfesional from './TarjetaProfesional.jsx'

function IconoBuscar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

export default function Explorar() {
  const oficios = useOficios()
  const [query, setQuery] = useState('')
  const [oficioId, setOficioId] = useState('')
  const [subareaId, setSubareaId] = useState('')
  const [subareas, setSubareas] = useState([])
  const [cargandoSubareas, setCargandoSubareas] = useState(false)
  const [zona, setZona] = useState('')
  const [minRating, setMinRating] = useState(0)
  const [cerca, setCerca] = useState(null)
  const [radioKm, setRadioKm] = useState(10)
  const [ubicando, setUbicando] = useState(false)
  const [geoError, setGeoError] = useState('')
  const [resultados, setResultados] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let activo = true
    if (!oficioId) {
      setSubareas([])
      setCargandoSubareas(false)
      return undefined
    }
    setCargandoSubareas(true)
    subareasRepo
      .listarVisibles(oficioId)
      .then((lista) => activo && setSubareas(lista))
      .catch(() => activo && setSubareas([]))
      .finally(() => activo && setCargandoSubareas(false))
    return () => {
      activo = false
    }
  }, [oficioId])

  useEffect(() => {
    let activo = true
    setCargando(true)
    const timer = setTimeout(() => {
      perfilesRepo
        .buscarTrabajadores({
          query,
          oficioId,
          subareaId,
          zona,
          minRating,
          lat: cerca?.lat ?? null,
          lng: cerca?.lng ?? null,
          radioKm: cerca ? radioKm : null,
        })
        .then((r) => activo && setResultados(r))
        .catch(() => activo && setResultados([]))
        .finally(() => activo && setCargando(false))
    }, 300)
    return () => {
      activo = false
      clearTimeout(timer)
    }
  }, [query, oficioId, subareaId, zona, minRating, cerca, radioKm])

  function alternarCerca() {
    if (cerca) {
      setCerca(null)
      setGeoError('')
      return
    }
    setGeoError('')
    if (!navigator.geolocation) {
      setGeoError('Tu navegador no permite obtener la ubicación.')
      return
    }
    setUbicando(true)
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setCerca(
          aproximarCoordenadas(posicion.coords.latitude, posicion.coords.longitude),
        )
        setUbicando(false)
      },
      (err) => {
        setUbicando(false)
        setGeoError(
          err?.code === 1
            ? 'No diste permiso para usar tu ubicación. Podés buscar por zona.'
            : 'No pudimos obtener tu ubicación. Probá buscando por zona.',
        )
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  const especialidadSeleccionada =
    subareas.find((s) => s.id === subareaId)?.nombre ?? ''

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Buscar profesional"
        descripcion="Encontrá trabajadores con perfil completo y enviales una solicitud directa."
      />

      <Card className="space-y-3">
        <Input
          aria-label="Buscar profesionales por nombre, oficio, especialidad o zona"
          placeholder="Buscar por nombre, oficio, especialidad o zona…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Select
            aria-label="Filtrar por oficio"
            value={oficioId}
            onChange={(e) => {
              setOficioId(e.target.value)
              setSubareaId('')
            }}
          >
            <option value="">Todos los oficios</option>
            {oficios.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nombre}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filtrar por especialidad"
            className="min-w-0"
            title={especialidadSeleccionada || 'Todas las especialidades'}
            resumen={especialidadSeleccionada}
            value={subareaId}
            onChange={(e) => setSubareaId(e.target.value)}
            disabled={!oficioId || cargandoSubareas || subareas.length === 0}
          >
            <option value="">
              {!oficioId
                ? 'Elegí un oficio primero'
                : cargandoSubareas
                  ? 'Cargando especialidades…'
                  : subareas.length === 0
                    ? 'Sin especialidades'
                    : 'Todas las especialidades'}
            </option>
            {subareas.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </Select>
          <Input
            aria-label="Filtrar por zona"
            placeholder="Zona"
            value={zona}
            onChange={(e) => setZona(e.target.value)}
          />
          <Select
            aria-label="Filtrar por valoración mínima"
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
          >
            <option value={0}>Cualquier valoración</option>
            <option value={1}>1★ o más</option>
            <option value={2}>2★ o más</option>
            <option value={3}>3★ o más</option>
            <option value={4}>4★ o más</option>
            <option value={5}>5★</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <Button
            variante={cerca ? 'primary' : 'outline'}
            className="w-auto"
            onClick={alternarCerca}
            disabled={ubicando}
          >
            {ubicando ? 'Ubicando…' : cerca ? '✓ Cerca de mí' : 'Cerca de mí'}
          </Button>
          {cerca && (
            <Select
              aria-label="Radio de búsqueda"
              className="w-36"
              value={radioKm}
              onChange={(e) => setRadioKm(Number(e.target.value))}
            >
              <option value={5}>A 5 km</option>
              <option value={10}>A 10 km</option>
              <option value={20}>A 20 km</option>
              <option value={50}>A 50 km</option>
            </Select>
          )}
          {cerca && (
            <span className="text-xs text-muted">
              Mostramos profesionales que cubren tu zona, ordenados por cercanía.
            </span>
          )}
        </div>
        {geoError && <p className="text-xs font-semibold text-danger">{geoError}</p>}
      </Card>

      {cargando ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : resultados.length === 0 ? (
        <EmptyState
          icono={<IconoBuscar />}
          titulo="No encontramos profesionales"
          descripcion="Probá con otros filtros, otra especialidad o ampliá la zona. Solo mostramos perfiles completos."
        />
      ) : (
        <>
          <p className="text-sm font-semibold text-muted">
            {resultados.length} {resultados.length === 1 ? 'profesional encontrado' : 'profesionales encontrados'}
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {resultados.map((p) => (
              <TarjetaProfesional
                key={p.id}
                perfil={p}
                oficioFiltro={oficioId}
                subareaFiltro={subareaId}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
