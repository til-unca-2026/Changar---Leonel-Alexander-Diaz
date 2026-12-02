import { Link } from 'react-router-dom'
import Logo from '@/components/ui/Logo.jsx'

function Check() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  )
}

const BENEFICIOS = [
  'Profesionales de tu zona',
  'Propuestas claras y comparables',
  'Reputación construida con cada trabajo',
]

/**
 * Layout compartido para login, registro y recuperación de contraseña.
 */
export default function AuthLayout({ titulo, descripcion, children, pie }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="fondo-oscuro relative hidden overflow-hidden bg-primary-dark p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          aria-hidden="true"
          className="absolute -right-28 -top-32 h-96 w-96 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-accent/30 blur-3xl"
        />

        <Link to="/login" className="relative inline-flex items-center gap-3 rounded-xl">
          <img
            src="/logo-mascota.png"
            alt=""
            aria-hidden="true"
            draggable="false"
            className="h-11 w-11 select-none object-contain"
          />
          <span className="text-2xl font-extrabold tracking-tight">ChangAr</span>
        </Link>

        <div className="relative max-w-lg">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-white/60">
            Trabajo de confianza
          </p>
          <h2 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight xl:text-5xl">
            Tu barrio, tus oficios, las personas correctas.
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/75">
            Publicá lo que necesitás, compará propuestas y coordiná con profesionales de tu zona.
          </p>

          <ul className="mt-8 space-y-3">
            {BENEFICIOS.map((beneficio) => (
              <li key={beneficio} className="flex items-center gap-3 text-sm font-semibold text-white/85">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Check />
                </span>
                {beneficio}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          ChangAr · Conectando trabajo de confianza en tu barrio.
        </p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo tamano="md" />
          </div>

          <div className="rounded-card border border-line bg-surface p-6 shadow-card sm:p-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{titulo}</h1>
            {descripcion && <p className="mt-2 text-sm leading-relaxed text-muted">{descripcion}</p>}
            <div className="mt-6">{children}</div>
          </div>

          {pie && <div className="mt-5 text-center text-sm text-muted">{pie}</div>}
        </div>
      </main>
    </div>
  )
}
