import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext.jsx'
import { useNotificaciones } from '@/context/NotificacionesContext.jsx'
import { useToast } from '@/components/ui/Toast.jsx'
import Sheet from '@/components/ui/Sheet.jsx'
import { etiqueta } from '@/lib/notificaciones.js'
import UserMenu from './UserMenu.jsx'

function Icono({ d, className = 'h-6 w-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/logo-mascota.png"
        alt=""
        aria-hidden="true"
        draggable="false"
        className="h-9 w-9 select-none object-contain"
      />
      <span className="text-lg font-extrabold tracking-tight text-white">ChangAr</span>
    </div>
  )
}

const ICONOS = {
  inicio: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
  solicitudes: 'M4 4h16v16H4zM4 9h16M8 4v16',
  publicar: 'M12 5v14M5 12h14',
  perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  portafolio: 'M3 7h18v13H3zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18',
  explorar: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
  propuestas: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  oficios: 'M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3zM14.7 6.3 18 3l3 3-3.3 3.3',
  contrataciones: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  reportes: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7',
  actividad: 'M8 4h8v3H8zM6 6h2v3h8V6h2v14H6zM9 12h6M9 16h6',
  mas: 'M4 7h16M4 12h16M4 17h16',
}

const NAV_POR_ROL = {
  cliente: {
    cta: { a: '/cliente/solicitudes/nueva', texto: 'Publicar solicitud' },
    principal: [
      { a: '/cliente', icono: 'inicio', texto: 'Inicio' },
      { a: '/cliente/solicitudes', icono: 'solicitudes', texto: 'Solicitudes' },
      { a: '/cliente/explorar', icono: 'explorar', texto: 'Buscar profesional' },
      { a: '/cliente/contrataciones', icono: 'contrataciones', texto: 'Contrataciones' },
    ],
    cuenta: [{ a: '/perfil', icono: 'perfil', texto: 'Mi cuenta' }],
    mobile: [
      { a: '/cliente', icono: 'inicio', texto: 'Inicio' },
      { a: '/cliente/solicitudes', icono: 'solicitudes', texto: 'Solicitudes' },
      { a: '/cliente/solicitudes/nueva', icono: 'publicar', texto: 'Publicar', destacado: true },
      { a: '/cliente/contrataciones', icono: 'contrataciones', texto: 'Trabajos' },
      { a: '/cliente/explorar', icono: 'explorar', texto: 'Explorar' },
    ],
    extra: [],
  },
  trabajador: {
    principal: [
      { a: '/trabajador', icono: 'inicio', texto: 'Inicio' },
      { a: '/trabajador/explorar', icono: 'explorar', texto: 'Explorar' },
      { a: '/trabajador/propuestas', icono: 'propuestas', texto: 'Propuestas' },
      { a: '/trabajador/contrataciones', icono: 'contrataciones', texto: 'Contrataciones' },
    ],
    cuenta: [
      { a: '/trabajador/perfil', icono: 'perfil', texto: 'Mi perfil' },
      { a: '/trabajador/portfolio', icono: 'portafolio', texto: 'Portfolio' },
      { a: '/perfil', icono: 'perfil', texto: 'Mi cuenta' },
    ],
    mobile: [
      { a: '/trabajador', icono: 'inicio', texto: 'Inicio' },
      { a: '/trabajador/explorar', icono: 'explorar', texto: 'Explorar' },
      { a: '/trabajador/propuestas', icono: 'propuestas', texto: 'Propuestas' },
      { a: '/trabajador/contrataciones', icono: 'contrataciones', texto: 'Trabajos' },
      { a: '/trabajador/perfil', icono: 'perfil', texto: 'Mi perfil' },
    ],
    extra: [],
  },
  admin: {
    principal: [
      { a: '/admin', icono: 'inicio', texto: 'Panel' },
      { a: '/admin/explorar', icono: 'explorar', texto: 'Explorar' },
      { a: '/admin/usuarios', icono: 'perfil', texto: 'Usuarios' },
    ],
    moderacion: [
      { a: '/admin/oficios', icono: 'oficios', texto: 'Oficios' },
      { a: '/admin/reportes', icono: 'reportes', texto: 'Reportes' },
      { a: '/admin/actividad', icono: 'actividad', texto: 'Actividad' },
    ],
    cuenta: [{ a: '/perfil', icono: 'perfil', texto: 'Mi cuenta' }],
    mobile: [
      { a: '/admin', icono: 'inicio', texto: 'Panel' },
      { a: '/admin/explorar', icono: 'explorar', texto: 'Explorar' },
      { a: '/admin/usuarios', icono: 'perfil', texto: 'Usuarios' },
      { a: '/admin/reportes', icono: 'reportes', texto: 'Reportes' },
      { accion: 'mas', icono: 'mas', texto: 'Más' },
    ],
    extra: [
      {
        a: '/admin/oficios',
        icono: 'oficios',
        texto: 'Oficios',
        descripcion: 'Aprobar, editar y organizar especialidades.',
      },
      {
        a: '/admin/actividad',
        icono: 'actividad',
        texto: 'Actividad',
        descripcion: 'Revisar el historial de cambios y acciones.',
      },
      {
        a: '/perfil',
        icono: 'perfil',
        texto: 'Mi cuenta',
        descripcion: 'Datos personales y seguridad.',
      },
    ],
  },
}

const INICIO_POR_ROL = {
  cliente: '/cliente',
  trabajador: '/trabajador',
  admin: '/admin',
}

const TEMA_POR_ROL = {
  cliente: 'tema-cliente',
  trabajador: '',
  admin: 'tema-admin',
}

const CONSEJO_POR_ROL = {
  cliente: {
    titulo: 'Mejores propuestas',
    texto: 'Cuanto más detalle y fotos incluyas, más fácil es que te entiendan.',
  },
  trabajador: {
    titulo: 'Perfil completo',
    texto: 'Un perfil con oficios, portfolio y experiencia genera más confianza.',
  },
  admin: {
    titulo: 'Moderación con contexto',
    texto: 'Revisá reportes y oficios pendientes antes de que se acumulen.',
  },
}

function NavGrupo({ titulo, items }) {
  if (!items?.length) return null

  return (
    <div className="mt-5 first:mt-0">
      <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted/80">
        {titulo}
      </p>
      <nav className="flex flex-col gap-1" aria-label={titulo}>
        {items.map((item) => (
          <NavLink
            key={item.a}
            to={item.a}
            end
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-accent-soft text-accent-dark'
                  : 'text-muted hover:bg-canvas hover:text-ink'
              }`
            }
          >
            <Icono d={ICONOS[item.icono]} className="h-5 w-5" />
            {item.texto}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default function AppLayout() {
  const { usuario } = useAuth()
  const { pathname } = useLocation()
  const nav = NAV_POR_ROL[usuario?.rol] ?? { mobile: [], principal: [], cuenta: [] }
  const inicio = INICIO_POR_ROL[usuario?.rol] ?? '/'
  const tema = TEMA_POR_ROL[usuario?.rol] ?? ''
  const consejo = CONSEJO_POR_ROL[usuario?.rol]
  const { noLeidas, evento } = useNotificaciones()
  const { mostrar } = useToast()
  const ultimoToastRef = useRef(0)
  const [masAbierto, setMasAbierto] = useState(false)

  useEffect(() => {
    if (!evento || evento.kind !== 'insert' || evento.at === ultimoToastRef.current) return
    ultimoToastRef.current = evento.at
    if (evento.notificacion?.leida === false) {
      mostrar(etiqueta(evento.notificacion.tipo), 'info')
    }
  }, [evento, mostrar])

  useEffect(() => {
    setMasAbierto(false)
  }, [pathname])

  const extras = nav.extra ?? []
  const masActivo = extras.some((item) => pathname === item.a || pathname.startsWith(`${item.a}/`))

  return (
    <div className={`min-h-screen bg-canvas ${tema}`.trim()}>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-ink focus:shadow-lg"
      >
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-30 border-b border-white/10 bg-primary-dark text-white shadow-lg shadow-primary-dark/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-5 lg:px-8">
          <Link to={inicio} aria-label="Inicio de ChangAr" className="rounded-lg">
            <Logo />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/notificaciones"
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-dark"
              aria-label={
                noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'
              }
            >
              <Icono
                d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"
                className="h-5 w-5"
              />
              {noLeidas > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white ring-2 ring-primary-dark">
                  {noLeidas > 9 ? '9+' : noLeidas}
                </span>
              )}
            </Link>
            <UserMenu />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col overflow-y-auto border-r border-line px-4 py-6 lg:flex">
          {nav.cta && (
            <Link
              to={nav.cta.a}
              className="mb-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-accent-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <Icono d={ICONOS.publicar} className="h-4 w-4" />
              {nav.cta.texto}
            </Link>
          )}

          <NavGrupo titulo="Menú" items={nav.principal} />
          <NavGrupo titulo="Moderación" items={nav.moderacion} />
          <NavGrupo titulo="Cuenta" items={nav.cuenta} />

          {consejo && (
            <div className="mt-auto rounded-2xl border border-accent/15 bg-accent-soft p-4">
              <p className="text-xs font-bold text-accent-dark">{consejo.titulo}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{consejo.texto}</p>
            </div>
          )}
        </aside>

        <main
          id="contenido"
          className="min-w-0 flex-1 px-4 py-6 pb-32 sm:px-5 lg:px-8 lg:py-8 lg:pb-12"
        >
          <Outlet />
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-safe shadow-[0_-8px_30px_-20px_rgba(15,23,42,0.35)] backdrop-blur lg:hidden"
        aria-label="Navegación principal"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around">
          {nav.mobile.map((item) => {
            if (item.accion === 'mas') {
              return (
                <button
                  key="mas"
                  type="button"
                  onClick={() => setMasAbierto(true)}
                  aria-haspopup="dialog"
                  aria-expanded={masAbierto}
                  className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                    masActivo ? 'text-accent-dark' : 'text-muted'
                  }`}
                >
                  <Icono d={ICONOS[item.icono]} className="h-6 w-6" />
                  {item.texto}
                </button>
              )
            }

            return (
              <NavLink
                key={item.a}
                to={item.a}
                end
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                    item.destacado || isActive ? 'text-accent-dark' : 'text-muted'
                  }`
                }
              >
                {item.destacado ? (
                  <span className="-mt-5 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-lg ring-4 ring-surface transition hover:bg-accent-dark">
                    <Icono d={ICONOS[item.icono]} className="h-5 w-5" />
                  </span>
                ) : (
                  <Icono d={ICONOS[item.icono]} className="h-6 w-6" />
                )}
                <span className={`w-full truncate text-center ${item.destacado ? '-mt-0.5' : ''}`}>
                  {item.texto}
                </span>
              </NavLink>
            )
          })}
        </div>
      </nav>

      <Sheet
        abierto={masAbierto}
        onCerrar={() => setMasAbierto(false)}
        titulo="Más opciones"
        descripcion="Accedé al resto de las secciones de tu cuenta."
      >
        <div className="space-y-1">
          {extras.map((item) => (
            <Link
              key={item.a}
              to={item.a}
              onClick={() => setMasAbierto(false)}
              className="flex items-start gap-3 rounded-xl px-3 py-3 transition hover:bg-canvas"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-dark">
                <Icono d={ICONOS[item.icono]} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-ink">{item.texto}</span>
                {item.descripcion && (
                  <span className="block text-sm text-muted">{item.descripcion}</span>
                )}
              </span>
            </Link>
          ))}
        </div>
      </Sheet>
    </div>
  )
}
