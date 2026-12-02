import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import * as propuestasRepo from '@/lib/data/propuestas.repo.js'
import Button from '@/components/ui/Button.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'
import TarjetaPropuesta from './TarjetaPropuesta.jsx'

function IconoPropuesta() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  )
}

export default function MisPropuestas() {
  const { usuario } = useAuth()
  const [propuestas, setPropuestas] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let activo = true
    propuestasRepo
      .listarPorTrabajador(usuario.id)
      .then((data) => activo && setPropuestas(data))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [usuario.id])

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Mis propuestas"
        descripcion="Seguí el estado de las postulaciones que enviaste."
        accion={
          <Button as={Link} to="/trabajador/explorar" className="w-full sm:w-auto">
            Explorar solicitudes
          </Button>
        }
      />

      {cargando ? (
        <div className="grid gap-3 xl:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : propuestas.length === 0 ? (
        <EmptyState
          icono={<IconoPropuesta />}
          titulo="Todavía no enviaste propuestas"
          descripcion="Explorá las solicitudes abiertas y postulate a la que mejor se adapte a tus oficios."
          accion={
            <Button as={Link} to="/trabajador/explorar">
              Explorar solicitudes
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {propuestas.map((p) => (
            <TarjetaPropuesta key={p.id} propuesta={p} />
          ))}
        </div>
      )}
    </div>
  )
}
