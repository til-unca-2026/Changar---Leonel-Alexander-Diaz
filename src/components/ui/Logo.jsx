const TAMANOS = {
  sm: 'h-16',
  md: 'h-24',
  lg: 'h-40',
}

export default function Logo({ tamano = 'lg', className = '' }) {
  return (
    <img
      src="/logo-changar.png"
      alt="ChangAr"
      draggable="false"
      className={`mx-auto block w-auto select-none object-contain ${TAMANOS[tamano] ?? TAMANOS.lg} ${className}`}
    />
  )
}
