import type { WindowId } from '../types'

const S = { stroke: '#3B2560', strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

export function AppIcon({ id, className }: { id: WindowId; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {id === 'dressing' && (
        <g {...S}>
          <ellipse cx="24" cy="22" rx="15" ry="18" fill="#FFF8FD" />
          <ellipse cx="24" cy="22" rx="11" ry="14" fill="#C9E9FF" />
          <path d="M18 14 L22 12 M17 19 L25 13" stroke="#FFFFFF" strokeWidth={2.5} />
          <path d="M14 46 L24 38 L34 46 Z" fill="#FF7EB6" />
        </g>
      )}
      {id === 'closet' && (
        <g {...S}>
          <path d="M24 8 a4 4 0 1 1 4 4 L24 16" fill="none" />
          <path d="M24 16 L6 30 L42 30 Z" fill="none" />
          <path d="M14 22 L10 26 L13 30 L16 28 L16 44 L32 44 L32 28 L35 30 L38 26 L34 22 Q24 28 14 22 Z" fill="#FF9EC7" />
        </g>
      )}
      {id === 'shuffle' && (
        <g {...S}>
          <rect x="7" y="7" width="34" height="34" rx="8" fill="#FFE98A" />
          <circle cx="16" cy="16" r="3" fill="#3B2560" />
          <circle cx="32" cy="16" r="3" fill="#3B2560" />
          <circle cx="24" cy="24" r="3" fill="#FF7EB6" />
          <circle cx="16" cy="32" r="3" fill="#3B2560" />
          <circle cx="32" cy="32" r="3" fill="#3B2560" />
        </g>
      )}
      {id === 'runway' && (
        <g {...S}>
          <path d="M18 44 L22 14 L26 14 L30 44 Z" fill="#FFB0D0" />
          <path d="M8 22 L40 22 L36 30 L12 30 Z" fill="#FFF8FD" />
          <path d="M24 3 l2.6 5.4 5.9 0.8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -0.8 Z" fill="#FFE98A" strokeWidth={2} />
          <text x="24" y="29" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#3B2560" stroke="none">10</text>
        </g>
      )}
      {id === 'lookbook' && (
        <g {...S}>
          <path d="M8 10 L22 12 L22 42 L8 40 Z" fill="#C4B2F7" />
          <path d="M40 10 L26 12 L26 42 L40 40 Z" fill="#8EEBC8" />
          <path d="M22 12 Q24 10 26 12 L26 42 Q24 40 22 42" fill="#FFF8FD" />
          <path d="M31 20 l2 -4 l2 4 l4 0.5 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 Z" fill="#FFE98A" strokeWidth={1.5} />
        </g>
      )}
      {id === 'me' && (
        <g {...S}>
          <circle cx="24" cy="22" r="14" fill="#F6D2B8" />
          <path d="M10 22 Q10 6 24 7 Q38 6 38 22 Q30 14 18 16 Q14 18 10 22 Z" fill="#5B3A2E" />
          <circle cx="19" cy="23" r="2" fill="#3B2560" stroke="none" />
          <circle cx="29" cy="23" r="2" fill="#3B2560" stroke="none" />
          <path d="M21 29 Q24 31 27 29" fill="none" />
          <path d="M12 46 Q24 34 36 46" fill="#FF9EC7" />
        </g>
      )}
    </svg>
  )
}

export const WINDOW_META: Record<WindowId, { title: string; short: string }> = {
  dressing: { title: 'Dressing room', short: 'Dress' },
  closet: { title: 'My closet', short: 'Closet' },
  shuffle: { title: 'Pick for me', short: 'Pick' },
  runway: { title: 'Street show', short: 'Show' },
  lookbook: { title: 'Lookbook', short: 'Looks' },
  me: { title: 'My doll', short: 'Me' },
}
