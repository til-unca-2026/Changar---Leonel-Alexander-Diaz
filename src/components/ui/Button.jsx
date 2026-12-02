import Spinner from './Spinner.jsx'

const VARIANTES = {
  primary: 'bg-primary text-white hover:bg-primary-dark active:bg-primary-dark',
  accent: 'bg-accent text-white hover:bg-accent-dark active:bg-accent-dark',
  soft: 'bg-accent-soft text-accent-dark hover:brightness-95',
  outline: 'border border-line bg-surface text-ink hover:bg-canvas',
  ghost: 'text-primary hover:bg-primary-soft',
  danger: 'bg-danger text-white hover:opacity-90',
}

const TAMANOS = {
  sm: 'rounded-xl px-3.5 py-2 text-sm',
  md: 'rounded-2xl px-5 py-3 text-[15px]',
  lg: 'rounded-2xl px-6 py-3.5 text-base',
}

const CUADRADOS = {
  sm: 'h-9 w-9 rounded-xl p-0',
  md: 'h-11 w-11 rounded-2xl p-0',
  lg: 'h-12 w-12 rounded-2xl p-0',
}

const TAMANO_ICONO = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-5 w-5',
}

/**
 * Botón base de ChangAr.
 *
 * `as` permite renderizar un Link de React Router con el mismo estilo:
 * <Button as={Link} to="/ruta">Publicar</Button>
 */
export default function Button({
  as: Etiqueta = 'button',
  variante = 'primary',
  tamano = 'md',
  tipo = 'button',
  className = '',
  children,
  cargando = false,
  icono = null,
  soloIcono = false,
  disabled,
  ...props
}) {
  const esBoton = Etiqueta === 'button'
  const bloqueado = disabled || cargando

  return (
    <Etiqueta
      {...(esBoton ? { type: tipo } : {})}
      {...(esBoton ? { disabled: bloqueado } : {})}
      aria-busy={cargando || undefined}
      aria-disabled={!esBoton && bloqueado ? true : undefined}
      className={`inline-flex items-center justify-center gap-2 font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        soloIcono ? CUADRADOS[tamano] : TAMANOS[tamano]
      } ${VARIANTES[variante] ?? VARIANTES.primary} ${className}`}
      {...props}
    >
      {cargando ? (
        <>
          <Spinner className={TAMANO_ICONO[tamano]} />
          {!soloIcono && children}
        </>
      ) : soloIcono ? (
        children
      ) : (
        <>
          {icono && <span className={TAMANO_ICONO[tamano]}>{icono}</span>}
          {children}
        </>
      )}
    </Etiqueta>
  )
}
