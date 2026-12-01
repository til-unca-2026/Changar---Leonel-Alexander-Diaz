import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase.js'
import * as notifRepo from '@/lib/data/notificaciones.repo.js'

const NotificacionesContext = createContext(null)

const POLL_MS = 60_000

export function NotificacionesProvider({ children, usuario }) {
  const [noLeidas, setNoLeidas] = useState(0)
  const [evento, setEvento] = useState(null)
  const canalRef = useRef(null)
  const pollRef = useRef(null)

  const refrescarNoLeidas = useCallback(async () => {
    if (!usuario?.id) {
      setNoLeidas(0)
      return
    }
    try {
      const n = await notifRepo.noLeidas(usuario.id)
      setNoLeidas(n)
    } catch {
      // Fallback silencioso: el badge se reintenta en el próximo poll/foco.
    }
  }, [usuario?.id])

  useEffect(() => {
    if (!usuario?.id) {
      setNoLeidas(0)
      setEvento(null)
      return undefined
    }

    let activo = true
    refrescarNoLeidas()

    const canal = supabase
      .channel(`notif:${usuario.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificaciones',
          filter: `usuario_id=eq.${usuario.id}`,
        },
        (payload) => {
          if (!activo) return
          const n = payload.new
          if (!n) return
          if (n.leida === false) setNoLeidas((c) => c + 1)
          setEvento({ kind: 'insert', notificacion: n, at: Date.now() })
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notificaciones',
          filter: `usuario_id=eq.${usuario.id}`,
        },
        (payload) => {
          if (!activo) return
          const n = payload.new
          const old = payload.old
          if (!n) return
          if (old?.leida === false && n.leida === true) {
            setNoLeidas((c) => Math.max(0, c - 1))
          }
          setEvento({ kind: 'update', notificacion: n, at: Date.now() })
        },
      )
      .subscribe((status) => {
        if (!activo) return
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Fallback: el polling mantiene el badge actualizado.
          refrescarNoLeidas()
        }
        if (status === 'SUBSCRIBED') {
          refrescarNoLeidas()
        }
      })

    canalRef.current = canal

    const iniciarPoll = () => {
      if (pollRef.current) clearInterval(pollRef.current)
      pollRef.current = setInterval(() => {
        if (document.visibilityState === 'visible') refrescarNoLeidas()
      }, POLL_MS)
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') refrescarNoLeidas()
    }

    iniciarPoll()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    return () => {
      activo = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }
      if (canalRef.current) {
        supabase.removeChannel(canalRef.current)
        canalRef.current = null
      }
    }
  }, [usuario?.id, refrescarNoLeidas])

  const value = { noLeidas, setNoLeidas, evento, refrescarNoLeidas }
  return <NotificacionesContext.Provider value={value}>{children}</NotificacionesContext.Provider>
}

export function useNotificaciones() {
  const ctx = useContext(NotificacionesContext)
  if (!ctx) throw new Error('useNotificaciones debe usarse dentro de NotificacionesProvider')
  return ctx
}
