export default function Avatar({ usuario, tamano = 'md', className = '' }) {
  const tamanos = {
    sm: 'h-9 w-9 text-sm',
    md: 'h-10 w-10 text-base',
    lg: 'h-14 w-14 text-xl',
    xl: 'h-20 w-20 text-2xl',
    '2xl': 'h-24 w-24 text-3xl',
  }
  const iniciales = `${usuario?.nombre?.[0] ?? ''}${usuario?.apellido?.[0] ?? ''}`.toUpperCase()

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-soft font-extrabold text-accent-dark ${
        tamanos[tamano] ?? tamanos.md
      } ${className}`}
    >
      {usuario?.avatarUrl ? (
        <img src={usuario.avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        iniciales || '?'
      )}
    </span>
  )
}
