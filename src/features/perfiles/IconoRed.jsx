const PROPIEDADES = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
}

export default function IconoRed({ id, className = 'h-5 w-5' }) {
  switch (id) {
    case 'instagram':
      return (
        <svg {...PROPIEDADES} className={className}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'facebook':
      return (
        <svg {...PROPIEDADES} className={className}>
          <path d="M14 21v-7h3l.5-4H14V8.4c0-1.1.4-1.9 2-1.9h1.5V3.1c-.7-.1-1.6-.1-2.5-.1C12 3 10 4.7 10 8v2H7v4h3v7" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg {...PROPIEDADES} className={className}>
          <path d="M14 4v10.5a4.5 4.5 0 1 1-4.5-4.5" />
          <path d="M14 4c.7 2.2 2.4 3.7 4.5 4" />
        </svg>
      )
    case 'youtube':
      return (
        <svg {...PROPIEDADES} className={className}>
          <rect x="3" y="5.5" width="18" height="13" rx="4" />
          <path d="m10 9.5 5 2.5-5 2.5Z" />
        </svg>
      )
    case 'linkedin':
      return (
        <svg {...PROPIEDADES} className={className}>
          <rect x="4" y="9" width="3.5" height="11" rx="1" />
          <circle cx="5.75" cy="5.5" r="1.75" />
          <path d="M11.5 20V9H15v1.6A3.8 3.8 0 0 1 18.2 9c2.4 0 3.8 1.6 3.8 4.5V20" />
        </svg>
      )
    case 'whatsapp':
      return (
        <svg {...PROPIEDADES} className={className}>
          <path d="M20.5 11.8a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.3-4.4A8.5 8.5 0 1 1 20.5 11.8Z" />
          <path d="M8.6 8.4c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.4.5c-.1.2-.2.3-.1.5.3.6 1.5 2 2.6 2.4.2.1.4.1.5-.1l.5-.6c.1-.2.3-.2.5-.1l1.6.8c.2.1.4.2.3.5-.1.6-.5 1.7-1.4 1.8-1 .2-2.3-.4-3.8-1.6-1.2-1-2.2-2.2-2.8-3.5-.5-1.1-.4-2 .1-2.8Z" />
        </svg>
      )
    default:
      return (
        <svg {...PROPIEDADES} className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z" />
        </svg>
      )
  }
}
