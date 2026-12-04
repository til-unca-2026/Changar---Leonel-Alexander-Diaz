import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import * as solicitudesRepo from '@/lib/data/solicitudes.repo.js'
import * as perfilRepo from '@/lib/data/perfilTrabajador.repo.js'
import { calcularCompletitud } from '@/lib/perfil.js'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import TarjetaOferta from './TarjetaOferta.jsx'

function IconoBuscar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

export default function Explorar() {
  const { usuario } = useAuth()
  const [solicitudes, setSolicitudes] = useState([])
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [verTodas, setVerTodas] = useState(false)

  useEffect(() => {
    let activo = true
    Promise.all([solicitudesRepo.listarAbiertas(), perfilRepo.obtener(usuario.id)])
      .then(([sols, p]) => {
        if (!activo) return
        setSolicitudes(sols)
        setPerfil(p)
      })
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [usuario.id])

  const oficios = perfil?.oficios ?? []
  const completitud = perfil ? calcularCompletitud(perfil) : null
  const sinOficios = oficios.length === 0

  const filtradas = useMemo(() => {
    if (verTodas || sinOficios) return solicitudes
    return solicitudes.filter((s) => oficios.includes(s.oficioId))
  }, [solicitudes, oficios, verTodas, sinOficios])

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Explorar solicitudes"
        descripcion="Encontrá trabajos que coincidan con tus oficios y postulate con una propuesta."
      />

      {completitud && !completitud.completo && (
        <Card className="border-warning/25 bg-amber-50/60">
          <p className="font-bold text-warning">Tu perfil está incompleto</p>
          <p className="mt-1 text-sm text-muted">
            Para postularte necesitás descripción, ubicación y al menos un oficio.
          </p>
          <Button as={Link} to="/trabajador/perfil" variante="outline" className="mt-3 w-full sm:w-auto">
            Completar perfil
          </Button>
        </Card>
      )}

      {/* Filtro */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setVerTodas(false)}
          className={`rounded-full px-4 py-2 text-sm font-bold transition ${
            !verTodas ? 'bg-accent text-white' : 'border border-line bg-surface text-muted hover:text-ink'
          }`}
        >
          Mis oficios
        </button>
        <button
          type="button"
          onClick={() => setVerTodas(true)}
          className={`rounded-full px-4 py-2 text-sm font-bold transition ${
            verTodas ? 'bg-accent text-white' : 'border border-line bg-surface text-muted hover:text-ink'
          }`}
        >
          Ver todas
        </button>
      </div>

      {cargando ? (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtradas.length === 0 ? (
        <EmptyState
          icono={<IconoBuscar />}
          titulo={
            sinOficios
              ? 'Todavía no elegiste oficios'
              : verTodas
                ? 'No hay solicitudes abiertas'
                : 'No hay solicitudes para tus oficios'
          }
          descripcion={
            sinOficios
              ? 'Agregá tus oficios en tu perfil para ver trabajos.'
              : 'Probá con "Ver todas" o volvé más tarde.'
          }
          accion={
            sinOficios ? (
              <Button as={Link} to="/trabajador/perfil">
                Completar perfil
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {filtradas.map((s) => (
            <TarjetaOferta key={s.id} solicitud={s} />
          ))}
        </div>
      )}
    </div>
  )
}
