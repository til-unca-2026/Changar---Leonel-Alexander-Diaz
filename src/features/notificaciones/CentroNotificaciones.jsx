import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useToast } from '@/components/ui/Toast.jsx'
import { useNotificaciones } from '@/context/NotificacionesContext.jsx'
import * as notifRepo from '@/lib/data/notificaciones.repo.js'
import { destino, etiqueta } from '@/lib/notificaciones.js'
import { fechaRelativa } from '@/lib/format.js'
import Button from '@/components/ui/Button.jsx'
import Card from '@/components/ui/Card.jsx'
import EmptyState from '@/components/ui/EmptyState.jsx'
import PageHeader from '@/components/ui/PageHeader.jsx'
import { SkeletonCard } from '@/components/ui/Skeleton.jsx'

function IconoCampana() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  )
}

export default function CentroNotificaciones() {
  const { usuario } = useAuth()
  const { mostrar } = useToast()
  const { evento, refrescarNoLeidas } = useNotificaciones()
  const [notificaciones, setNotificaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const ultimoEventoRef = useRef(0)

  async function recargar() {
    setNotificaciones(await notifRepo.listar(usuario.id))
    setCargando(false)
  }

  useEffect(() => {
    recargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuario.id])

  useEffect(() => {
    if (!evento || evento.at === ultimoEventoRef.current) return
    ultimoEventoRef.current = evento.at

    if (evento.kind === 'insert') {
      const n = evento.notificacion
      setNotificaciones((actual) => (actual.some((x) => x.id === n.id) ? actual : [n, ...actual]))
    }

    if (evento.kind === 'update') {
      const n = evento.notificacion
      setNotificaciones((actual) => actual.map((x) => (x.id === n.id ? { ...x, ...n } : x)))
    }
  }, [evento])

  async function marcar(id) {
    await notifRepo.marcarLeida(id)
    await recargar()
  }

  async function marcarTodas() {
    await notifRepo.marcarTodas(usuario.id)
    await recargar()
    await refrescarNoLeidas()
    mostrar('Notificaciones marcadas como leídas.', 'info')
  }

  const hayNoLeidas = notificaciones.some((n) => !n.leida)

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        titulo="Notificaciones"
        descripcion="Novedades sobre propuestas, contrataciones y valoraciones."
        accion={
          hayNoLeidas ? (
            <Button variante="outline" tamano="sm" onClick={marcarTodas}>
              Marcar todas como leídas
            </Button>
          ) : null
        }
      />

      {cargando ? (
        <div className="space-y-2">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : notificaciones.length === 0 ? (
        <EmptyState
          icono={<IconoCampana />}
          titulo="No tenés notificaciones"
          descripcion="Acá vas a ver novedades sobre propuestas, contrataciones y valoraciones."
        />
      ) : (
        <div className="space-y-2">
          {notificaciones.map((n) => {
            const enlace = destino(n.tipo, n.referencia_id, usuario.rol)
            const texto = (
              <>
                <p className={`text-sm ${n.leida ? 'text-ink' : 'font-bold text-ink'}`}>
                  {etiqueta(n.tipo)}
                </p>
                <p className="text-xs text-muted">{fechaRelativa(n.created_at)}</p>
              </>
            )

            return (
              <Card
                key={n.id}
                interactive={Boolean(enlace)}
                className={`flex items-start gap-3 ${n.leida ? '' : 'border-accent/35 bg-accent-soft/40'}`}
              >
                {!n.leida && (
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
                )}
                <div className="min-w-0 flex-1">
                  {enlace ? (
                    <Link
                      to={enlace}
                      onClick={() => !n.leida && marcar(n.id)}
                      className="block rounded-lg"
                    >
                      {texto}
                    </Link>
                  ) : (
                    texto
                  )}
                </div>
                {!n.leida && (
                  <button
                    type="button"
                    onClick={() => marcar(n.id)}
                    className="shrink-0 text-xs font-bold text-accent-dark"
                  >
                    Marcar leída
                  </button>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
