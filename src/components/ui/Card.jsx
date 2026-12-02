const RELLENOS = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
}

export default function Card({
  as: Etiqueta = 'div',
  padding = 'md',
  interactive = false,
  className = '',
  children,
  ...props
}) {
  // Respeta overrides existentes como className="p-0" o "py-10".
  const tienePaddingPropio = /(^|\s)p-/.test(className)
  const relleno = tienePaddingPropio ? '' : RELLENOS[padding] ?? RELLENOS.md

  return (
    <Etiqueta
      className={`rounded-card border border-line bg-surface ${relleno} shadow-card ${
        interactive
          ? 'transition duration-200 hover:-translate-y-0.5 hover:border-accent/35 hover:shadow-card-hover'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Etiqueta>
  )
}
