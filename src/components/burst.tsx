import { AnimatePresence, motion } from 'framer-motion'
import { create } from 'zustand'

interface Particle {
  id: number
  x: number
  y: number
  dx: number
  dy: number
  rot: number
  glyph: string
  color: string
  size: number
}

const GLYPHS = ['♡', '♥', '✦', '✿', '⋆']
const COLORS = ['#FF7EB6', '#A98BFF', '#8EEBC8', '#FFD84D', '#FF9EC7']
const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let seq = 0
const useBursts = create<{ particles: Particle[] }>(() => ({ particles: [] }))

/** Pops a little cloud of hearts and sparkles at a screen point. */
export function burst(x: number, y: number, count = 9) {
  if (reducedMotion) return
  const fresh: Particle[] = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6
    const dist = 38 + Math.random() * 46
    return {
      id: ++seq,
      x,
      y,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist - 26,
      rot: (Math.random() - 0.5) * 90,
      glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: 14 + Math.random() * 12,
    }
  })
  useBursts.setState((s) => ({ particles: [...s.particles, ...fresh] }))
  const ids = new Set(fresh.map((p) => p.id))
  setTimeout(() => useBursts.setState((s) => ({ particles: s.particles.filter((p) => !ids.has(p.id)) })), 950)
}

/** Burst from the center of an element, or from where the pointer clicked. */
export function burstAt(e: { clientX: number; clientY: number; currentTarget: Element }) {
  if (e.clientX || e.clientY) return burst(e.clientX, e.clientY)
  const r = e.currentTarget.getBoundingClientRect() // keyboard "click": use the element's center
  burst(r.left + r.width / 2, r.top + r.height / 2)
}

/** Burst from the center of an element. */
export function burstEl(el: Element | null | undefined, count?: number) {
  if (!el) return
  const r = el.getBoundingClientRect()
  burst(r.left + r.width / 2, r.top + r.height / 2, count)
}

export function BurstLayer() {
  const particles = useBursts((s) => s.particles)
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[1500]">
      <AnimatePresence>
        {particles.map((p) => (
          <motion.span
            key={p.id}
            initial={{ x: p.x, y: p.y, scale: 0.2, opacity: 1, rotate: 0 }}
            animate={{ x: p.x + p.dx, y: p.y + p.dy, scale: 1, opacity: 0, rotate: p.rot }}
            transition={{ duration: 0.85, ease: [0.2, 0.8, 0.3, 1] }}
            className="absolute -ml-2 -mt-3 font-bold"
            style={{ color: p.color, fontSize: p.size, textShadow: '1px 1px 0 #3B2560' }}
          >
            {p.glyph}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  )
}
