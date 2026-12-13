import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, lazy, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { ClothSticker } from '../components/ClothSticker'
import { useToast } from '../components/toast'
import { burstEl } from '../components/burst'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import { loadScene } from '../three/loadScene'
import { newSpinState, type SpinState } from '../three/spin'
import { CATEGORIES, CATEGORY_LABEL, EMPTY_OUTFIT } from '../types'

const DressingScene = lazy(loadScene)

export function DressingWindow() {
  const items = useStore((s) => s.items)
  const outfit = useStore((s) => s.outfit)
  const takeOff = useStore((s) => s.takeOff)
  const setOutfit = useStore((s) => s.setOutfit)
  const saveLook = useStore((s) => s.saveLook)
  const openWindow = useStore((s) => s.openWindow)
  const toast = useToast((s) => s.show)
  const dollName = useStore((s) => s.me.name)
  const [spin, setSpin] = useState(false)
  const spinState = useRef<SpinState>(newSpinState())
  const dragCleanup = useRef<() => void>(() => {})
  useEffect(() => () => dragCleanup.current(), [])

  /** Grab the doll: horizontal drag turns her; letting go keeps the momentum. */
  const onGrab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const s = spinState.current
    s.grabbing = true
    s.vel = 0
    let lastX = e.clientX
    let lastT = performance.now()
    const move = (ev: globalThis.PointerEvent) => {
      const now = performance.now()
      const dx = ev.clientX - lastX
      const dt = Math.max(1, now - lastT) / 1000
      s.angle += dx * 0.013
      s.vel += ((dx * 0.013) / dt - s.vel) * 0.5 // smoothed fling speed
      lastX = ev.clientX
      lastT = now
    }
    const up = () => {
      s.grabbing = false
      if (performance.now() - lastT > 90) s.vel = 0 // held still before letting go: no fling
      if (Math.abs(s.vel) > 5) sfx.whoosh()
      dragCleanup.current()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    dragCleanup.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }

  const onSpinKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const push = e.key === 'ArrowRight' ? 3.5 : e.key === 'ArrowLeft' ? -3.5 : 0
    if (!push) return
    e.preventDefault()
    spinState.current.vel += push
    sfx.ratchet(4)
  }
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')

  const byId = new Map(items.map((i) => [i.id, i]))
  const worn = CATEGORIES.map((c) => ({ cat: c, item: outfit[c] ? byId.get(outfit[c]!) : undefined }))
  const wearingAnything = worn.some((w) => w.item)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const look = saveLook(name.trim() || `Look ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`)
    sfx.chime()
    sfx.sparkle()
    burstEl(e.currentTarget as Element, 14)
    toast(`Saved “${look.name}” to your lookbook`)
    setName('')
    setNaming(false)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 bg-[radial-gradient(ellipse_at_50%_30%,#FFF1F8_0%,#F3E4FF_55%,#DCD3FA_100%)]">
        <div
          role="img"
          tabIndex={0}
          aria-label={`3D doll wearing your outfit. Drag or use the left and right arrow keys to spin ${dollName}.`}
          className="absolute inset-0 cursor-grab touch-none outline-offset-[-4px] active:cursor-grabbing"
          onPointerDown={onGrab}
          onKeyDown={onSpinKey}
        >
        <Suspense
          fallback={<p className="absolute inset-0 grid place-items-center font-pixel text-grape-soft">Waking up your doll…</p>}
        >
          <DressingScene spin={spinState} />
        </Suspense>
        </div>
        <p className="pointer-events-none absolute left-3 top-2 font-pixel text-xs text-grape-soft">Drag to spin · flick it · tap her to giggle</p>
        {dollName.trim() && (
          <p
            data-testid="doll-name"
            className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit max-w-[90%] truncate rounded-full border-2 border-grape bg-milk px-3.5 py-0.5 text-[15px] font-bold shadow-[2px_2px_0_#3B2560]"
          >
            <span aria-hidden className="mr-1 text-bubblegum">♡</span>
            {dollName}
          </p>
        )}
        <button
          type="button"
          className="btn absolute right-3 top-2 text-xs"
          aria-pressed={spin}
          onClick={() => {
            sfx.pop()
            setSpin((v) => {
              spinState.current.auto = !v
              return !v
            })
          }}
        >
          {spin ? '◼ Stop spin' : '↻ Spin'}
        </button>
      </div>

      {/* What's on right now */}
      <ul className="flex shrink-0 gap-1.5 overflow-x-auto border-t-2 border-grape bg-blush/60 px-2 py-2 scroll-cute" aria-label="Wearing now">
        <AnimatePresence initial={false}>
          {worn.map(({ cat, item }) =>
            item ? (
              <motion.li key={item.id} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
                <button
                  type="button"
                  className="group flex items-center gap-1 rounded-full border-2 border-grape bg-white py-0.5 pl-0.5 pr-2 text-xs"
                  onClick={() => {
                    sfx.unswoosh()
                    takeOff(cat)
                  }}
                  aria-label={`Take off ${item.name}`}
                  title={`Take off ${item.name}`}
                >
                  <ClothSticker kind={item.kind} color={item.color} photo={item.photo} className="h-7 w-7" />
                  <span className="max-w-24 truncate">{item.name}</span>
                  <span aria-hidden className="text-grape-soft group-hover:text-bubblegum">✕</span>
                </button>
              </motion.li>
            ) : null,
          )}
        </AnimatePresence>
        {!wearingAnything && <li className="py-1.5 text-sm text-grape-soft">Your doll is in its undies. Pick something from the closet.</li>}
      </ul>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t-2 border-grape p-2">
        {naming ? (
          <form onSubmit={submit} className="flex flex-1 items-center gap-2">
            <label htmlFor="look-name" className="sr-only">
              Look name
            </label>
            <input
              id="look-name"
              autoFocus
              className="field min-w-0 flex-1 text-sm"
              placeholder="Name this look (e.g. Rainy Monday)"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setNaming(false)}
            />
            <button type="submit" className="btn btn-mint text-sm">
              Save
            </button>
            <button type="button" className="btn text-sm" onClick={() => setNaming(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-pink text-sm"
              disabled={!wearingAnything}
              onClick={() => {
                sfx.pop()
                setNaming(true)
              }}
            >
              ♡ Save look
            </button>
            <button
              type="button"
              className="btn text-sm"
              disabled={!wearingAnything}
              onClick={() => {
                sfx.unswoosh()
                setOutfit(EMPTY_OUTFIT)
              }}
            >
              Undress
            </button>
            <button
              type="button"
              className="btn btn-butter text-sm"
              disabled={!wearingAnything}
              onClick={() => {
                sfx.sparkle()
                openWindow('runway')
              }}
            >
              ✦ Street show
            </button>
            <span className="ml-auto hidden text-xs text-grape-soft sm:inline">
              {worn.filter((w) => w.item).length} of {CATEGORIES.length} slots · {worn.filter((w) => !w.item).map((w) => CATEGORY_LABEL[w.cat]).join(', ') || 'all set'}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
