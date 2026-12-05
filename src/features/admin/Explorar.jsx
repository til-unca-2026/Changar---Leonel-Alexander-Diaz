import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import * as adminRepo from '@/lib/data/admin.repo.js'
import { fechaRelativa } from '@/lib/format.js'
import Avatar from '@/components/ui/Avatar.jsx'
import Badge from '@/components/ui/Badge.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import Input from '@/components/ui/Input.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import Select from '@/components/ui/Select.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'

function IconoBuscar() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

const ROL = { cliente: 'Cliente', trabajador: 'Trabajador', admin: 'Administrador' }

export default function Explorar() {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [query, setQuery] = useState('')
  const [filtroRol, setFiltroRol] = useState('todos')

  useEffect(() => {
    let activo = true
    adminRepo
      .listarUsuarios()
      .then((data) => activo && setUsuarios(data))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [])

  const filtrados = useMemo(() => {
    return usuarios.filter((u) => {
      if (filtroRol !== 'todos' && u.rol !== filtroRol) return false
      if (!query) return true
      const q = query.toLowerCase()
      const nombre = `${u.nombre} ${u.apellido}`.toLowerCase()
      return nombre.includes(q) || (u.email ?? '').toLowerCase().includes(q)
    })
  }, [usuarios, query, filtroRol])

  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Explorar perfiles"
        descripcion="Todos los usuarios de la plataforma, con su rol y estado."
      />

      <Card className="space-y-3" padding="lg">
        <Input
          aria-label="Buscar perfiles por nombre o email"
          placeholder="Buscar por nombre o email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          aria-label="Filtrar por rol"
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value)}
        >
          <option value="todos">Todos los roles</option>
          <option value="cliente">Clientes</option>
          <option value="trabajador">Trabajadores</option>
          <option value="admin">Administradores</option>
        </Select>
      </Card>

      {cargando ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtrados.length === 0 ? (
        <EmptyState
          icono={<IconoBuscar />}
          titulo="No hay perfiles que coincidan"
          descripcion="Probá con otro nombre o rol."
        />
      ) : (
        <>
          <p className="text-sm font-semibold text-muted">
            {filtrados.length} {filtrados.length === 1 ? 'perfil encontrado' : 'perfiles encontrados'}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtrados.map((u) => (
              <Card key={u.id}>
                <div className="flex items-start gap-3">
                  <Avatar usuario={u} tamano="md" />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/admin/usuarios/${u.id}`}
                      className="block truncate font-bold text-ink hover:underline"
                    >
                      {u.nombre} {u.apellido}
                    </Link>
                    <p className="truncate text-xs text-muted">{u.email}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Badge estado="neutral">{ROL[u.rol]}</Badge>
                      {!u.activo ? (
                        <Badge estado="cancelado">Baneado</Badge>
                      ) : u.baneadoHasta && new Date(u.baneadoHasta) > new Date() ? (
                        <Badge estado="asignada">Suspendido</Badge>
                      ) : (
                        <Badge estado="activo">Activo</Badge>
                      )}
                      {u.marcas > 0 && <Badge estado="asignada">{u.marcas} ⚠</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      En ChangAr {fechaRelativa(u.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                  <Link
                    to={`/admin/usuarios/${u.id}`}
                    className="text-sm font-bold text-link hover:underline"
                  >
                    Ver ficha completa →
                  </Link>
                  <Link
                    to={`/perfiles/${u.id}`}
                    className="text-sm font-bold text-link hover:underline"
                  >
                    Perfil público →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
