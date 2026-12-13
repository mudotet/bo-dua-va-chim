import type { ReactNode } from 'react'
import type { Kind } from '../types'
import { shade } from '../lib/shade'

type Paint = (c: string) => string

/** Draws the garment. `p` maps a fill to the right paint for the current layer. */
function shape(kind: Kind, c: string, p: Paint): ReactNode {
  const d = shade(c, -0.22)
  const line = { fill: 'none' as const }
  switch (kind) {
    case 'tee':
      return (
        <>
          <path fill={p(c)} d="M30 18 L18 25 L8 42 L22 50 L28 43 L28 86 L72 86 L72 43 L78 50 L92 42 L82 25 L70 18 Q50 30 30 18 Z" />
          <path {...line} d="M38 21 Q50 28 62 21" />
        </>
      )
    case 'tank':
      return (
        <>
          <path fill={p(c)} d="M34 12 L34 26 Q29 36 28 44 L28 88 L72 88 L72 44 Q71 36 66 26 L66 12 L60 12 Q58 30 50 30 Q42 30 40 12 Z" />
          <path {...line} d="M32 50 L68 50" strokeDasharray="2 4" />
        </>
      )
    case 'sweater':
      return (
        <>
          <path fill={p(c)} d="M30 16 L14 24 L6 78 L20 80 L26 44 L27 88 L73 88 L74 44 L80 80 L94 78 L86 24 L70 16 Q50 26 30 16 Z" />
          <path fill={p(d)} d="M27 80 L73 80 L73 88 L27 88 Z" />
          <path {...line} d="M36 40 L36 72 M50 38 L50 72 M64 40 L64 72" strokeDasharray="3 5" />
        </>
      )
    case 'hoodie':
      return (
        <>
          <path fill={p(d)} d="M32 20 Q50 0 68 20 Q50 30 32 20 Z" />
          <path fill={p(c)} d="M30 18 L14 26 L6 78 L20 80 L26 46 L27 88 L73 88 L74 46 L80 80 L94 78 L86 26 L70 18 Q50 30 30 18 Z" />
          <path fill={p(d)} d="M36 62 L64 62 L60 78 L40 78 Z" />
          <path {...line} d="M45 26 L44 42 M55 26 L56 42" />
        </>
      )
    case 'blouse':
      return (
        <>
          <ellipse fill={p(c)} cx="24" cy="32" rx="15" ry="13" />
          <ellipse fill={p(c)} cx="76" cy="32" rx="15" ry="13" />
          <path fill={p(c)} d="M32 20 L30 88 L70 88 L68 20 Q50 28 32 20 Z" />
          <path fill={p('#FFFFFF')} d="M36 20 Q42 34 50 26 Q58 34 64 20 Q50 28 36 20 Z" />
          <circle fill={p(d)} cx="50" cy="44" r="2.5" />
          <circle fill={p(d)} cx="50" cy="58" r="2.5" />
          <circle fill={p(d)} cx="50" cy="72" r="2.5" />
        </>
      )
    case 'jeans':
      return (
        <>
          <path fill={p(c)} d="M26 10 L74 10 L79 92 L58 92 L50 38 L42 92 L21 92 Z" />
          <path fill={p(d)} d="M26 10 L74 10 L74.6 18 L25.4 18 Z" />
          <path {...line} d="M32 18 Q34 30 42 30 M68 18 Q66 30 58 30" strokeDasharray="2 3" />
        </>
      )
    case 'shorts':
      return (
        <>
          <path fill={p(c)} d="M24 20 L76 20 L83 66 L56 70 L50 46 L44 70 L17 66 Z" />
          <path fill={p(d)} d="M24 20 L76 20 L77 28 L23 28 Z" />
        </>
      )
    case 'skirt':
      return (
        <>
          <path fill={p(c)} d="M32 18 L68 18 L87 78 L13 78 Z" />
          <path fill={p(d)} d="M32 18 L68 18 L69.5 25 L30.5 25 Z" />
          <path {...line} d="M42 25 L36 78 M50 25 L50 78 M58 25 L64 78" />
        </>
      )
    case 'cargo':
      return (
        <>
          <path fill={p(c)} d="M24 10 L76 10 L82 92 L58 92 L50 38 L42 92 L18 92 Z" />
          <path fill={p(d)} d="M24 10 L76 10 L76.5 18 L23.5 18 Z" />
          <rect fill={p(d)} x="20" y="48" width="14" height="16" rx="2" />
          <rect fill={p(d)} x="66" y="48" width="14" height="16" rx="2" />
        </>
      )
    case 'jacket':
      return (
        <>
          <path fill={p(c)} d="M30 14 L12 22 L4 80 L19 82 L25 44 L26 90 L74 90 L75 44 L81 82 L96 80 L88 22 L70 14 L50 40 Z" />
          <path fill={p(d)} d="M30 14 L50 40 L40 46 L36 20 Z M70 14 L50 40 L60 46 L64 20 Z" />
          <path {...line} d="M50 40 L50 90" />
          <rect fill={p(d)} x="31" y="56" width="12" height="9" rx="2" />
          <rect fill={p(d)} x="57" y="56" width="12" height="9" rx="2" />
        </>
      )
    case 'cardigan':
      return (
        <>
          <path fill={p(c)} d="M30 14 L14 22 L6 80 L20 82 L26 44 L27 90 L73 90 L74 44 L80 82 L94 80 L86 22 L70 14 L50 46 Z" />
          <path {...line} d="M50 46 L50 90" />
          <circle fill={p('#FFFFFF')} cx="54" cy="56" r="3" />
          <circle fill={p('#FFFFFF')} cx="54" cy="68" r="3" />
          <circle fill={p('#FFFFFF')} cx="54" cy="80" r="3" />
        </>
      )
    case 'puffer':
      return (
        <>
          <rect fill={p(c)} x="6" y="24" width="20" height="58" rx="10" />
          <rect fill={p(c)} x="74" y="24" width="20" height="58" rx="10" />
          <rect fill={p(c)} x="22" y="14" width="56" height="78" rx="14" />
          <rect fill={p(d)} x="34" y="8" width="32" height="12" rx="6" />
          <path {...line} d="M24 36 L76 36 M23 54 L77 54 M23 72 L77 72 M50 20 L50 92" />
        </>
      )
    case 'sneakers':
      return (
        <>
          <path fill={p(c)} d="M10 62 Q12 42 30 42 L44 38 Q56 52 76 54 Q92 56 92 68 L92 72 L10 72 Z" />
          <rect fill={p('#FFFFFF')} x="8" y="68" width="86" height="12" rx="5" />
          <path {...line} d="M36 44 L44 52 M42 42 L50 50 M48 41 L56 49" />
        </>
      )
    case 'boots':
      return (
        <>
          <path fill={p(c)} d="M30 12 L60 12 L60 54 Q86 56 88 72 L88 80 L30 80 Z" />
          <rect fill={p(d)} x="28" y="76" width="62" height="10" rx="3" />
          <path {...line} d="M36 22 L54 22 M36 32 L54 32 M36 42 L54 42" />
        </>
      )
    case 'sandals':
      return (
        <>
          <path fill={p(c)} d="M12 70 Q14 62 50 62 Q88 62 90 70 L90 78 L12 78 Z" />
          <path {...line} strokeWidth={6} stroke={p(d)} d="M24 64 Q34 40 46 64 M54 63 Q66 38 78 63" />
        </>
      )
    case 'maryjanes':
      return (
        <>
          <path fill={p(c)} d="M12 68 Q12 46 40 48 Q70 46 88 64 L88 74 L12 74 Z" />
          <rect fill={p(d)} x="10" y="72" width="80" height="8" rx="3" />
          <path {...line} strokeWidth={5} stroke={p(d)} d="M30 50 Q44 40 58 50" />
          <circle fill={p('#FFE98A')} cx="58" cy="50" r="3.5" />
        </>
      )
    case 'bow':
      return (
        <>
          <path fill={p(d)} d="M46 52 L34 86 L44 82 L50 90 L52 54 Z M54 52 L66 86 L56 82 L50 90 L48 54 Z" />
          <path fill={p(c)} d="M48 46 Q28 18 12 30 Q4 50 16 66 Q30 72 48 54 Z" />
          <path fill={p(c)} d="M52 46 Q72 18 88 30 Q96 50 84 66 Q70 72 52 54 Z" />
          <path fill="none" d="M20 36 Q30 40 38 48 M80 36 Q70 40 62 48" />
          <rect fill={p(d)} x="42" y="40" width="16" height="20" rx="6" />
        </>
      )
    case 'cap':
      return (
        <>
          <path fill={p(c)} d="M18 64 Q20 22 54 22 Q86 24 86 64 Z" />
          <path fill={p(d)} d="M60 60 Q92 56 98 70 Q74 74 52 66 Z" />
          <circle fill={p(d)} cx="52" cy="22" r="5" />
          <path {...line} d="M52 26 L52 62" />
        </>
      )
    case 'beanie':
      return (
        <>
          <circle fill={p('#FFFFFF')} cx="50" cy="18" r="10" />
          <path fill={p(c)} d="M20 64 Q22 24 50 24 Q78 24 80 64 Z" />
          <rect fill={p(d)} x="16" y="60" width="68" height="20" rx="6" />
          <path {...line} d="M28 62 L28 78 M40 62 L40 78 M52 62 L52 78 M64 62 L64 78 M76 62 L76 78" />
        </>
      )
    case 'bucket':
      return (
        <>
          <path fill={p(c)} d="M30 62 L34 28 Q50 22 66 28 L70 62 Z" />
          <path fill={p(c)} d="M10 66 Q50 50 90 66 Q50 82 10 66 Z" />
          <path {...line} d="M31 54 Q50 48 69 54" strokeDasharray="2 3" />
        </>
      )
    case 'sunglasses':
      return (
        <>
          <path {...line} strokeWidth={4} d="M6 44 L14 44 M86 44 L94 44 M44 46 Q50 40 56 46" />
          <path fill={p(c)} d="M30 70 L13 52 A9.5 9.5 0 0 1 30 39 A9.5 9.5 0 0 1 47 52 Z" />
          <path fill={p(c)} d="M70 70 L53 52 A9.5 9.5 0 0 1 70 39 A9.5 9.5 0 0 1 87 52 Z" />
          <path fill={p('#FFFFFF')} d="M20 48 Q22 44 26 44 L24 50 Z M60 48 Q62 44 66 44 L64 50 Z" />
        </>
      )
    case 'bag':
      return (
        <>
          <path {...line} strokeWidth={5} stroke={p(d)} d="M26 46 Q50 2 74 46" />
          <rect fill={p(c)} x="14" y="42" width="72" height="38" rx="12" />
          <path fill={p(d)} d="M14 54 Q14 42 26 42 L74 42 Q86 42 86 54 Q50 66 14 54 Z" />
          <circle fill={p('#FFE98A')} cx="50" cy="58" r="4" />
        </>
      )
  }
}

interface Props {
  kind: Kind
  color: string
  photo?: string
  className?: string
  title?: string
}

/** Flat, die-cut sticker illustration of a garment (or the user's photo if they added one). */
export function ClothSticker({ kind, color, photo, className, title }: Props) {
  if (photo) {
    return <img src={photo} alt={title ?? ''} className={`object-cover rounded-lg border-2 border-grape ${className ?? ''}`} />
  }
  return (
    <svg viewBox="-4 -4 108 108" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      {/* white die-cut outline */}
      <g
        stroke="#FFFFFF"
        strokeWidth={11}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="#FFFFFF"
        style={{ filter: 'drop-shadow(2px 3px 0 rgb(59 37 96 / 0.25))' }}
      >
        {shape(kind, color, () => '#FFFFFF')}
      </g>
      <g stroke="#3B2560" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
        {shape(kind, color, (c) => c)}
      </g>
    </svg>
  )
}
