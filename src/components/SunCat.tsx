import { AnimatePresence, animate, motion, useMotionValue, type AnimationPlaybackControls } from 'framer-motion'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactElement } from 'react'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import { burstEl } from './burst'

/**
 * Sún: the family's grey cat, who lives in the app.
 * She wanders along the floor of the desktop, naps when nobody plays with her,
 * reacts to what you do, and loves being petted.
 */

type Pose = 'sit' | 'walk' | 'jump' | 'groom' | 'sleep' | 'happy' | 'carried'

const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const CAT_W = 72 // 3 screen pixels per art pixel
const SPEED = 85 // px / s
const SLEEP_AFTER = 70_000 // nap after this long without anyone playing

const rand = (a: number, b: number) => a + Math.random() * (b - a)
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

/* ---------------- what Sún says ---------------- */

const firstName = (name: string) => name.trim().split(/\s+/).pop() || 'Chi'

const NEVER_WITHOUT = 'Không bao giờ thiếu Sún đâu nhé 🐾'
const HELLO = (n: string) => [`Meo~ Sún đây! Chào chị ${n} ♡`, `Chị ${n} về rồi! Sún nhớ chị quá 🐾`]
const TAPPED = [
  'Meo! ♡',
  'Sún thương chị nhất!',
  'Gãi cằm cho Sún đi mà~',
  'Meo meo? Có cá không?',
  'Sún là mèo xám đẹp nhất nhà đó nha 😼',
  'Hì hì, nhột quá!',
  NEVER_WITHOUT,
]
const PETTED = ['Grừ grừ… sướng quá ♡', 'Purrr… vuốt nữa đi chị~', 'Sún tan chảy rồi… 🫠']
const WOKEN = ['Meo…? Sún đang mơ thấy cá…', 'Ơ… Sún ngủ quên mất 😪', 'Ai đánh thức Sún đó…']
const CARRIED = ['Ơ ơ! Thả Sún xuống!', 'Bay nè~ 🐾', 'Chị bế Sún đi đâu vậy?']
const DROPPED = ['Phịch! Sún tiếp đất an toàn 🐾', 'Chỗ này cũng được nè ♡']
const AMBIENT = (n: string) => [
  NEVER_WITHOUT,
  'Anh Phễu làm app này tặng chị đó ♡',
  `Anh Phễu nhờ Sún trông chị ${n} nè 🐾`,
  'Đừng quên anh Phễu nha… với cả Sún nữa!',
  'Bơ, Dứa với Chim đâu rồi? Sún nhớ mấy bạn ấy!',
  'Thử bấm “Pick for me” đi, Sún chọn đồ giúp cho!',
  'Mặc đồ xong thì ra “Street show” cho cả nhà chấm điểm nha!',
  'Hôm nay chị mặc gì đây? Sún hóng quá~',
  'Sún đói… à không, Sún chỉ muốn được ôm thôi 🥺',
  'Meo~ Uống nước chưa chị ơi?',
]
const DRESSED = ['Bộ này xinh nha! 😻', 'Sún duyệt! ♡', 'Woa, chị đổi đồ nhanh ghê!', 'Màu này hợp với chị lắm~', 'Sún cũng muốn mặc thử…']
const SAVED = ['Lưu look rồi nè! Chị mặc gì cũng xinh ♡', 'Sún nhớ bộ này giùm chị rồi 🐾']
const BEST = ['Kỷ lục mới!! Sún nhảy múa nè 🎉', 'Chị là nữ hoàng! Sún tự hào quá 😻']
const SHOW = ['Đi diễn hả? Sún ngồi hàng ghế đầu cổ vũ!', 'Cố lên chị ơi! Sún cổ vũ nè 📣']

/* ---------------- the cat drawing (pixel art) ---------------- */

const INK = '#3B2560'
/** One letter per pixel colour; '.' is see-through. */
const PAL: Record<string, string> = {
  o: INK, // outline
  k: INK, // eyes, mouth
  g: '#9EA3B1', // grey fur
  d: '#7D8292', // darker stripes
  l: '#D9DBE3', // light chest and muzzle
  p: '#FFB3CF', // inside the ears
  n: '#FF7EB6', // nose
  b: '#FF9EC7', // blush
  w: '#FFFFFF', // eye shine
  c: '#FF7EB6', // collar
  y: '#FFD84D', // little gold bell
}

/** Draws a pixel map as merged horizontal runs of 1×1 squares. */
function Px({ rows, x = 0, y = 0 }: { rows: string[]; x?: number; y?: number }) {
  const rects: ReactElement[] = []
  rows.forEach((row, j) => {
    let i = 0
    while (i < row.length) {
      const ch = row[i]
      let k = i + 1
      while (k < row.length && row[k] === ch) k++
      if (PAL[ch]) rects.push(<rect key={`${j}-${i}`} x={x + i} y={y + j} width={k - i} height={1} fill={PAL[ch]} />)
      i = k
    }
  })
  return <>{rects}</>
}

const EYES = {
  open: ['ogkwggggkwgo', 'ogkkggggkkgo'],
  closed: ['oggggggggggo', 'ogkkggggkkgo'],
  happy: ['oggkggggkggo', 'ogkgkggkgkgo'],
}
const head = (eyes: keyof typeof EYES) => [
  'oo........oo',
  'opo......opo',
  'opgoooooogpo',
  'ogggdggdgggo',
  'oggggggggggo',
  ...EYES[eyes],
  'obgggnngggbo',
  'ogglkllklggo',
  '.oggggggggo.',
  '..occyycco..',
]
const BODY = [
  '..oooooooooooooo..',
  '.o' + 'ggdggdggggggggg' + 'o',
  'o' + 'ggdggdggggggllll' + 'o',
  'o' + 'ggggggggggglllll' + 'o',
  'o' + 'ggggggggggggllgg' + 'o',
  '.o' + 'gggggggggggggg' + 'o.',
]
const TAIL_TOP = ['.oo.', 'ogdo', 'ogo.', 'ogo.', 'ogo.', 'ogo.']
const TAIL_BASE = ['.ogo', '.ogo', '..og']
const TAIL_ASLEEP = ['.ooo', 'ogdg', '.ooo']
const PAW_UP = ['olo', 'ogo', 'ogo']
const LEG = (fur: 'g' | 'd') => [`o${fur}o`, `o${fur}o`, 'ooo']
const LEG_UP = (fur: 'g' | 'd') => [`o${fur}o`, 'ooo']
/** x position and fur shade of each leg: back-near, back-far, front-near, front-far. */
const LEGS: [number, 'g' | 'd'][] = [
  [3, 'g'],
  [6, 'd'],
  [13, 'g'],
  [16, 'd'],
]

/** Four legs; `lifted` says which ones are mid-step (walk frames A and B). */
function Legs({ lifted, hide = -1, className }: { lifted: number[]; hide?: number; className: string }) {
  return (
    <g className={className}>
      {LEGS.map(([x, fur], i) => (i === hide ? null : <Px key={i} x={x} y={15} rows={lifted.includes(i) ? LEG_UP(fur) : LEG(fur)} />))}
    </g>
  )
}

function CatSvg({ pose, blink, size }: { pose: Pose; blink: boolean; size: number }) {
  const asleep = pose === 'sleep'
  const eyes = pose === 'happy' ? 'happy' : asleep || pose === 'groom' || blink ? 'closed' : 'open'
  return (
    <svg viewBox="0 0 24 18" width={size} height={(size * 18) / 24} shapeRendering="crispEdges" className={`sun sun-${pose}`} aria-hidden>
      {asleep ? (
        <Px x={0} y={15} rows={TAIL_ASLEEP} />
      ) : (
        <g>
          <g className="sun-tail">
            <Px x={0} y={1} rows={TAIL_TOP} />
          </g>
          <Px x={0} y={7} rows={TAIL_BASE} />
        </g>
      )}
      {!asleep && (
        <>
          {/* standing still, then the two walk frames that take turns */}
          <Legs className="sun-legs-n" lifted={[]} hide={pose === 'groom' ? 2 : -1} />
          <Legs className="sun-legs-a" lifted={[0, 3]} />
          <Legs className="sun-legs-b" lifted={[1, 2]} />
        </>
      )}
      <g transform={asleep ? 'translate(0 3)' : undefined}>
        <Px x={2} y={9} rows={BODY} />
      </g>
      <g className="sun-head" transform={asleep ? 'translate(0 4)' : undefined}>
        <Px x={12} y={0} rows={head(eyes)} />
      </g>
      {pose === 'groom' && (
        <g className="sun-paw">
          <Px x={15} y={8} rows={PAW_UP} />
        </g>
      )}
    </svg>
  )
}

/* ---------------- where Sún can be ---------------- */

/** Where she stands: her box's top-left inside the desktop, and the window she sits on, if any. */
type Spot = { x: number; y: number; perch?: HTMLElement }

const PERCH_LINES = ['Chỗ này view đẹp ghê!', 'Sún nằm đây xíu nha~', 'Cao quá nè! 🐾', 'Sún canh cửa sổ này cho chị!']
const FALL_LINES = ['Ơ! Sún té! 🙀', 'Ối, cửa sổ biến mất rồi!', 'Hú hồn… Sún không sao!']
const NAP_LINES = ['Sún chợp mắt xíu nha… 💤', 'Ấm quá, buồn ngủ ghê…']

type Box = { x: number; y: number; w: number; h: number }
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/* ---------------- the cat ---------------- */

export function SunCat({ mobile }: { mobile: boolean }) {
  const layer = useRef<HTMLDivElement>(null)
  const catRef = useRef<HTMLButtonElement>(null)
  const name = firstName(useStore((s) => s.me.name))
  const nameRef = useRef(name)
  const W = mobile ? 48 : CAT_W
  const H = (W * 18) / 24

  const [pose, setPose] = useState<Pose>('walk')
  const xMV = useMotionValue(-W)
  const yMV = useMotionValue(0)
  const moves = useRef<AnimationPlaybackControls[]>([])
  const [facing, setFacing] = useState<1 | -1>(1)
  const [blink, setBlink] = useState(false)
  const [line, setLine] = useState<{ key: number; text: string } | null>(null)
  const [bubble, setBubble] = useState({ below: false, right: false })

  const poseRef = useRef(pose)
  const perch = useRef<{ el: HTMLElement; dx: number } | null>(null)
  const moving = useRef(false)
  const brain = useRef(0)
  const lineTimer = useRef(0)
  const lastPlay = useRef(0)
  const lastChat = useRef(0)
  const petDist = useRef(0)
  const justDropped = useRef(false)
  const saidNever = useRef(false)
  const lineKey = useRef(0)

  const later = (ms: number, fn: () => void) => {
    clearTimeout(brain.current)
    brain.current = window.setTimeout(fn, ms)
  }
  const say = useCallback((text: string, ms = 4200) => {
    clearTimeout(lineTimer.current)
    setLine({ key: ++lineKey.current, text })
    lastChat.current = Date.now()
    lineTimer.current = window.setTimeout(() => setLine(null), ms)
  }, [])

  /* ---- reading the desktop ---- */

  const area = () => layer.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 800, 600)
  const windowEls = () => [...(layer.current?.parentElement?.querySelectorAll<HTMLElement>('section[aria-labelledby^="win-title-"]') ?? [])]
  const rel = (r: DOMRect): Box => {
    const a = area()
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }
  }
  /** Windows and desktop icons: places she must not sit on top of. */
  const obstacles = (): Box[] => {
    const nav = layer.current?.parentElement?.querySelector('nav[aria-label="Desktop"]')
    return [...windowEls(), ...(nav ? [nav] : [])].map((el) => rel(el.getBoundingClientRect()))
  }
  const isFree = (x: number, y: number) => {
    const a = area()
    if (x < 0 || y < 0 || x + W > a.width || y + H > a.height) return false
    const me = { x: x - 6, y: y - 6, w: W + 12, h: H + 12 }
    return !obstacles().some((o) => hits(me, o))
  }
  /** Is the top edge of this window visible at her spot (not covered by another window)? */
  const exposed = (el: HTMLElement, x: number) => {
    const a = area()
    const r = el.getBoundingClientRect()
    const under = document.elementsFromPoint(a.left + x + W / 2, r.top + 5).find((e) => !layer.current?.contains(e))
    const above = document.elementsFromPoint(a.left + x + W / 2, r.top - H / 2).find((e) => !layer.current?.contains(e))
    return under?.closest('section') === el && !above?.closest('section')
  }
  const floorY = () => area().height - H - 2
  const freeSpot = (preferFloor = Math.random() < 0.45): Spot | null => {
    const a = area()
    for (let i = 0; i < 40; i++) {
      const x = rand(8, a.width - W - 8)
      const y = preferFloor && i < 20 ? floorY() : rand(8, a.height - H - 2)
      if (isFree(x, y)) return { x, y }
    }
    return null
  }
  const perchSpot = (): Spot | null => {
    const els = windowEls().sort(() => Math.random() - 0.5)
    for (const el of els) {
      const r = rel(el.getBoundingClientRect())
      if (r.y - H < 0) continue
      for (let i = 0; i < 6; i++) {
        const x = rand(r.x + 8, r.x + r.w - W - 48) // keep clear of the close button
        if (x > r.x && exposed(el, x)) return { x, y: r.y - H + 1, perch: el }
      }
    }
    return null
  }

  /* ---- moving ---- */

  const stopMoving = () => {
    moves.current.forEach((m) => m.stop())
    moves.current = []
    moving.current = false
  }
  const land = (to: Spot) => {
    perch.current = to.perch ? { el: to.perch, dx: to.x - rel(to.perch.getBoundingClientRect()).x } : null
    moving.current = false
  }
  /** Walks there, leaping when getting onto or off a window. */
  const travel = (to: Spot, then: () => void) => {
    stopMoving()
    const wasPerched = !!perch.current
    perch.current = null
    const x0 = xMV.get()
    const y0 = yMV.get()
    const dist = Math.hypot(to.x - x0, to.y - y0)
    setFacing(to.x >= x0 ? 1 : -1)
    if (dist < 4 || reducedMotion) {
      xMV.set(to.x)
      yMV.set(to.y)
      land(to)
      then()
      return
    }
    moving.current = true
    const leap = !!to.perch || wasPerched
    if (leap && dist > 520) {
      // long trip: walk most of the way, then leap the last bit
      const k = (dist - 240) / dist
      const mid = { x: x0 + (to.x - x0) * k, y: y0 + (to.y - y0) * k }
      if (wasPerched) {
        const first = { x: x0 + (to.x - x0) * (240 / dist), y: y0 + (to.y - y0) * (240 / dist) }
        jump(first, () => walk(to, then))
      } else walk(mid, () => jump(to, then))
      return
    }
    if (leap) jump(to, then)
    else walk(to, then)
  }
  const walk = (to: Spot, then: () => void) => {
    const dist = Math.hypot(to.x - xMV.get(), to.y - yMV.get())
    const s = dist / SPEED
    setFacing(to.x >= xMV.get() ? 1 : -1)
    setPose('walk')
    moves.current = [animate(xMV, to.x, { duration: s, ease: 'linear' }), animate(yMV, to.y, { duration: s, ease: 'linear' })]
    later(s * 1000, () => {
      land(to)
      then()
    })
  }
  const jump = (to: Spot, then: () => void) => {
    const x0 = xMV.get()
    const y0 = yMV.get()
    const dist = Math.hypot(to.x - x0, to.y - y0)
    const s = 0.5 + dist / 1400
    const peak = Math.min(y0, to.y) - 40 - dist * 0.08
    setFacing(to.x >= x0 ? 1 : -1)
    setPose('jump')
    sfx.boop()
    moves.current = [
      animate(xMV, to.x, { duration: s, ease: 'linear' }),
      animate(yMV, [y0, peak, to.y], { duration: s, times: [0, 0.45, 1], ease: ['easeOut', 'easeIn'] }),
    ]
    later(s * 1000, () => {
      sfx.pop()
      land(to)
      then()
    })
  }
  const settle = (ms = rand(2500, 6000)) => {
    setPose('sit')
    later(ms, () => thinkRef.current())
  }

  /** Decides what to do next: wander, climb onto a window, wash, nap, or chat. */
  const think = () => {
    if (poseRef.current === 'carried' || moving.current) return
    if (Date.now() - lastPlay.current > SLEEP_AFTER) {
      setPose('sleep')
      return
    }
    // right after hello, a promise; then now and then, something sweet
    if (!saidNever.current) {
      saidNever.current = true
      say(NEVER_WITHOUT, 5000)
    } else if (Date.now() - lastChat.current > rand(45_000, 80_000)) say(pick(AMBIENT(nameRef.current)))
    if (mobile) {
      setPose(Math.random() < 0.3 ? 'groom' : 'sit')
      later(rand(3000, 7000), () => thinkRef.current())
      return
    }
    const r = Math.random()
    if (r < 0.3) {
      const to = perchSpot()
      if (to) {
        travel(to, () => {
          if (Math.random() < 0.5) say(pick(PERCH_LINES), 3500)
          // sometimes she lies down up there for a little nap
          if (Math.random() < 0.4) {
            setPose('sleep')
            if (Math.random() < 0.5) say(pick(NAP_LINES), 3500)
            later(rand(9000, 16000), () => settle(1500))
          } else settle()
        })
        return
      }
    }
    if (r < 0.65) {
      const to = freeSpot()
      if (to) {
        travel(to, () => settle())
        return
      }
    }
    if (r < 0.85) {
      setPose('groom')
      later(2600, () => settle(rand(2000, 4000)))
    } else settle(rand(3000, 7000))
  }
  const thinkRef = useRef(think)

  const react = (text: string, happy = true) => {
    lastPlay.current = Date.now()
    if (poseRef.current === 'carried') return
    say(text)
    if (happy || poseRef.current === 'sleep') {
      clearTimeout(brain.current)
      if (moving.current) {
        // stop right where she is
        stopMoving()
        perch.current = null
      }
      setPose('happy')
      later(1300, () => settle(rand(2000, 4000)))
    }
  }
  const reactRef = useRef(react)
  const fallRef = useRef<() => void>(() => {})
  // keep the "latest" refs in step with this render, for timers and listeners
  useLayoutEffect(() => {
    nameRef.current = name
    poseRef.current = pose
    thinkRef.current = think
    reactRef.current = react
    fallRef.current = () => {
      // perch is still set, so travel() leaps down instead of walking through the air
      const x = Math.min(Math.max(8, xMV.get()), area().width - W - 8)
      const to = isFree(x, floorY()) ? { x, y: floorY() } : (freeSpot(true) ?? { x, y: floorY() })
      say(pick(FALL_LINES), 3000)
      travel(to, () => settle())
    }
  })

  // walk in and say hello
  useEffect(() => {
    lastPlay.current = Date.now()
    yMV.set(mobile ? 0 : floorY())
    const t = window.setTimeout(() => {
      const target = mobile ? { x: 0, y: 0 } : { x: Math.min(area().width * 0.3, 260), y: floorY() }
      const hello = () => {
        setPose('happy')
        sfx.meow()
        say(pick(HELLO(nameRef.current)))
        later(1400, () => settle(4000))
      }
      if (mobile) {
        moving.current = true
        setPose('walk')
        moves.current = [animate(xMV, 0, { duration: 0.8, ease: 'linear' })]
        later(800, () => {
          moving.current = false
          hello()
        })
      } else walk(target, hello)
    }, 1200)
    return () => {
      clearTimeout(t)
      clearTimeout(brain.current)
      clearTimeout(lineTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ride along when her window is dragged; tumble down if it closes or gets covered;
  // and never sit on top of a window's buttons
  useEffect(() => {
    if (mobile) return
    let tick = 0
    const t = window.setInterval(() => {
      tick++
      if (moving.current || poseRef.current === 'carried') return
      const p = perch.current
      if (p) {
        if (!p.el.isConnected) return fallRef.current()
        const r = rel(p.el.getBoundingClientRect())
        const x = Math.min(Math.max(r.x, r.x + p.dx), r.x + r.w - W)
        xMV.set(x)
        yMV.set(r.y - H + 1)
        if (r.y - H < 0 || (tick % 4 === 0 && !exposed(p.el, x))) fallRef.current()
      } else if (tick % 3 === 0 && !isFree(xMV.get(), yMV.get())) {
        const to = freeSpot(true)
        if (to) {
          clearTimeout(brain.current)
          travel(to, () => settle())
        }
      }
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobile])

  // blink every few seconds
  useEffect(() => {
    let t = 0
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        window.setTimeout(() => setBlink(false), 140)
        loop()
      }, rand(2500, 5500))
    }
    loop()
    return () => clearTimeout(t)
  }, [])

  // react to what's happening in the app
  useEffect(() => {
    let lastDress = 0
    return useStore.subscribe((s, prev) => {
      const now = Date.now()
      if (s.bestScore > prev.bestScore) {
        sfx.meow()
        reactRef.current(pick(BEST))
      } else if (s.looks.length > prev.looks.length) reactRef.current(pick(SAVED))
      else if (s.windows.runway.open && !prev.windows.runway.open) reactRef.current(pick(SHOW), false)
      else if (s.outfit !== prev.outfit && now - lastDress > 15_000 && Math.random() < 0.4) {
        lastDress = now
        reactRef.current(pick(DRESSED), false)
      } else if (s.outfit !== prev.outfit) lastPlay.current = now
    })
  }, [])

  // keep the speech bubble on screen: below her near the top, to the left near the right edge
  useEffect(() => {
    if (mobile) return
    const update = () => {
      const below = yMV.get() < 70
      const right = xMV.get() > area().width - 240
      setBubble((b) => (b.below === below && b.right === right ? b : { below, right }))
    }
    const a = xMV.on('change', update)
    const b = yMV.on('change', update)
    return () => (a(), b())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobile])

  /* ---- touching Sún: tap to meow, stroke to purr, drag to carry her anywhere ---- */

  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (mobile) return
    drag.current = { sx: e.clientX, sy: e.clientY, ox: e.clientX - xMV.get(), oy: e.clientY - yMV.get(), moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (d) {
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) {
        d.moved = true
        clearTimeout(brain.current)
        stopMoving()
        perch.current = null
        setPose('carried')
        sfx.meow()
        say(pick(CARRIED), 2500)
      }
      if (d.moved) {
        const a = area()
        const nx = Math.min(Math.max(0, e.clientX - d.ox), a.width - W)
        const ny = Math.min(Math.max(0, e.clientY - d.oy), a.height - H)
        if (Math.abs(nx - xMV.get()) > 1) setFacing(nx >= xMV.get() ? 1 : -1)
        xMV.set(nx)
        yMV.set(ny)
      }
      return
    }
    // stroking her (mouse moving over her without pressing)
    if (e.pointerType !== 'mouse') return
    petDist.current += Math.abs(e.movementX) + Math.abs(e.movementY)
    if (petDist.current > 260) {
      petDist.current = 0
      sfx.purr()
      burstEl(catRef.current, 6)
      if (poseRef.current !== 'sleep') reactRef.current(pick(PETTED))
    }
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    justDropped.current = true
    window.setTimeout(() => (justDropped.current = false), 50)
    lastPlay.current = Date.now()
    const x = xMV.get()
    const y = yMV.get()
    // dropped near the top of a window? she sits on it
    const top = windowEls().find((el) => {
      const r = rel(el.getBoundingClientRect())
      return Math.abs(y + H - r.y) < 34 && x + W / 2 > r.x && x + W / 2 < r.x + r.w && r.y - H >= 0
    })
    if (top) {
      const r = rel(top.getBoundingClientRect())
      const to = { x: Math.min(Math.max(r.x + 4, x), r.x + r.w - W - 4), y: r.y - H + 1, perch: top }
      xMV.set(to.x)
      yMV.set(to.y)
      land(to)
      sfx.pop()
      setPose('sit')
      say(pick(PERCH_LINES), 2600)
      later(3500, () => thinkRef.current())
    } else if (isFree(x, y)) {
      sfx.pop()
      setPose('sit')
      say(pick(DROPPED), 2600)
      later(3500, () => thinkRef.current())
    } else {
      // over a window: hop down to somewhere comfy
      const to = freeSpot(true) ?? { x, y: floorY() }
      say(pick(DROPPED), 2600)
      travel(to, () => settle())
    }
  }
  const onClick = () => {
    if (poseRef.current === 'carried' || justDropped.current) return
    const wasAsleep = poseRef.current === 'sleep'
    sfx.meow()
    burstEl(catRef.current, 10)
    reactRef.current(pick(wasAsleep ? WOKEN : TAPPED))
  }

  return (
    <div ref={layer} className={mobile ? 'relative h-12 w-14 shrink-0' : 'pointer-events-none absolute inset-0 z-[450]'}>
      <motion.div className={mobile ? 'absolute bottom-0.5 left-0' : 'absolute left-0 top-0'} initial={false} style={mobile ? { x: xMV } : { x: xMV, y: yMV }}>
        <AnimatePresence>
          {line && (
            <motion.p
              key={line.key}
              role="status"
              initial={{ y: bubble.below ? -8 : 8, opacity: 0, scale: 0.85 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 26 }}
              className={`absolute w-max max-w-[220px] rounded-none border-2 border-grape bg-milk px-2.5 py-1 text-[13px] leading-snug text-grape shadow-[3px_3px_0_#3B2560] ${
                mobile
                  ? 'right-[-40px] top-[calc(100%+6px)]'
                  : `${bubble.below ? 'top-[calc(100%+4px)]' : 'bottom-[calc(100%+2px)]'} ${bubble.right ? 'right-0' : 'left-2'}`
              }`}
            >
              {line.text}
            </motion.p>
          )}
        </AnimatePresence>
        {pose === 'sleep' && (
          <span aria-hidden className="sun-zzz absolute -top-3 right-1 font-pixel text-sm text-grape-soft">
            z<span className="text-xs">z</span>
            <span className="text-[10px]">z</span>
          </span>
        )}
        <button
          ref={catRef}
          type="button"
          data-testid="sun-cat"
          aria-label={pose === 'sleep' ? 'Sún the cat is napping. Tap to wake her up.' : 'Sún the cat. Tap to pet her.'}
          className={`pointer-events-auto block touch-none focus-visible:outline-offset-0 ${pose === 'carried' ? 'cursor-grabbing' : 'cursor-pointer'}`}
          style={{ transform: `scaleX(${facing})` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => (petDist.current = 0)}
          onClick={onClick}
        >
          <CatSvg pose={pose} blink={blink} size={W} />
        </button>
      </motion.div>
    </div>
  )
}
