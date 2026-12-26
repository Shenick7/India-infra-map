import type { Category } from '../data/types'

interface CategoryIconProps {
  category: Category
  color?: string
  size?: number
}

export function CategoryIcon({ category, color = 'currentColor', size = 14 }: CategoryIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'cat-icon',
  }

  if (category === 'expressway') {
    return (
      <svg {...common}>
        <path d="M5 2.5L2.5 13.5M11 2.5L13.5 13.5M8 3v2.2M8 7.4v2.2M8 11.8V13.5" />
      </svg>
    )
  }
  if (category === 'hsr') {
    return (
      <svg {...common}>
        <path d="M2.5 11.5h11M3 10L5.5 4.5h5.2c1.8 0 2.8 1.2 2.8 2.8V10H3zM6.5 7h4.5" />
      </svg>
    )
  }
  if (category === 'metro') {
    return (
      <svg {...common}>
        <rect x="4" y="2.5" width="8" height="9" rx="2" />
        <path d="M4 7.5h8M6 9.5h.01M10 9.5h.01M5.5 13.5L4.5 11.5M10.5 13.5l1-2" />
      </svg>
    )
  }
  if (category === 'rail') {
    return (
      <svg {...common}>
        <path d="M5 2.5v11M11 2.5v11M5 4.5h6M5 8h6M5 11.5h6" />
      </svg>
    )
  }
  if (category === 'bridge') {
    return (
      <svg {...common}>
        <path d="M1.5 10.5h13M3 10.5V7M13 10.5V7M3 7c2 2.5 8 2.5 10 0M8 8.9v1.6M1.5 13c1.2-.8 2.3-.8 3.5 0s2.3.8 3.5 0 2.3-.8 3.5 0" />
      </svg>
    )
  }
  if (category === 'port') {
    return (
      <svg {...common}>
        <circle cx="8" cy="3.5" r="1.3" />
        <path d="M8 4.8v8.7M5.5 7h5M3 10c0 2.2 2.2 3.5 5 3.5s5-1.3 5-3.5" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path d="M8 2v12M8 6.5l5 2.2v1.3l-5-1.1-5 1.1V8.7l5-2.2zM6 13.2l2-.8 2 .8" />
    </svg>
  )
}
