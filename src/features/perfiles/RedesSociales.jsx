import Card from '@/components/ui/Card.jsx'
import { enlacesDeRedes } from '@/lib/redes.js'
import IconoRed from './IconoRed.jsx'

function textoEnlace(url) {
  try {
    const destino = new URL(url)
    const ruta = destino.pathname === '/' ? '' : destino.pathname.replace(/\/$/, '')
    return `${destino.hostname.replace(/^www\./, '')}${ruta}`
  } catch {
    return url
  }
}

export default function RedesSociales({ redes, nombre, className = '' }) {
  const enlaces = enlacesDeRedes(redes)
  if (enlaces.length === 0) return null

  return (
    <Card className={`space-y-4 ${className}`}>
      <div>
        <h2 className="font-bold">Redes sociales</h2>
        <p className="mt-1 text-sm text-muted">Visitá sus redes y sitio web.</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {enlaces.map((enlace) => (
          <a
            key={enlace.id}
            href={enlace.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Abrir ${enlace.nombre} de ${nombre ?? 'este perfil'} en una pestaña nueva`}
            className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5 transition-colors hover:border-accent/40 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-accent-dark shadow-sm ring-1 ring-line">
              <IconoRed id={enlace.id} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-ink">{enlace.nombre}</span>
              <span className="block truncate text-xs text-muted">{textoEnlace(enlace.url)}</span>
            </span>
            <span
              className="text-muted transition-colors group-hover:text-accent-dark"
              aria-hidden="true"
            >
              ↗
            </span>
          </a>
        ))}
      </div>
    </Card>
  )
}
