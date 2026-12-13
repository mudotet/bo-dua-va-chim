import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { ClothSticker } from '../components/ClothSticker'
import { burstEl } from '../components/burst'
import { shuffleOutfit } from '../lib/shuffle'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import {
  CATEGORIES,
  CATEGORY_LABEL,
  OCCASIONS,
  OCCASION_LABEL,
  WEATHERS,
  WEATHER_LABEL,
  type Category,
  type ClothingItem,
} from '../types'

const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SPIN_MS = 900
const STAGGER_MS = 160

export function ShuffleWindow() {
  const items = useStore((s) => s.items)
  const outfit = useStore((s) => s.outfit)
  const locks = useStore((s) => s.locks)
  const weather = useStore((s) => s.weather)
  const occasion = useStore((s) => s.occasion)
  const toggleLock = useStore((s) => s.toggleLock)
  const setWeather = useStore((s) => s.setWeather)
  const setOccasion = useStore((s) => s.setOccasion)
  const setOutfit = useStore((s) => s.setOutfit)

  /** Items currently flashing in each reel while spinning. */
  const [reel, setReel] = useState<Partial<Record<Category, ClothingItem | null>>>({})
  const [spinning, setSpinning] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const timers = useRef<number[]>([])
  const spinBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const byId = new Map(items.map((i) => [i.id, i]))

  const spin = () => {
    const { outfit: next, harmonious, missing } = shuffleOutfit({ items, current: outfit, locks, weather, occasion })
    setNote(null)
    const finish = () => {
      setOutfit(next)
      setSpinning(false)
      setReel({})
      if (missing.length) {
        sfx.boop()
        setNote(
          `Nothing in your closet is tagged ${WEATHER_LABEL[weather].slice(2).toLowerCase()} + ${OCCASION_LABEL[occasion].toLowerCase()} for ${missing.map((m) => CATEGORY_LABEL[m].toLowerCase()).join(' and ')}. Tag more items or try another occasion.`,
        )
      } else if (!harmonious) {
        sfx.chime()
        setNote('Couldn’t find colors that fully match with these locks. Unlock a slot for a calmer mix.')
      } else {
        sfx.chime()
        sfx.sparkle()
        burstEl(spinBtn.current, 14)
      }
    }

    if (reducedMotion) return finish()

    setSpinning(true)
    sfx.reels(SPIN_MS + STAGGER_MS * 4)
    const unlocked = CATEGORIES.filter((c) => !locks[c])
    const stillSpinning = new Set(unlocked)
    const flash = window.setInterval(() => {
      setReel((r) => {
        const out = { ...r }
        for (const c of stillSpinning) {
          const pool = items.filter((i) => i.category === c)
          out[c] = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null
        }
        return out
      })
    }, 70)
    timers.current.push(flash)
    // stop reels one by one, left to right, landing on the picked item
    unlocked.forEach((c, i) => {
      timers.current.push(
        window.setTimeout(() => {
          sfx.hanger()
          stillSpinning.delete(c)
          setReel((r) => ({ ...r, [c]: next[c] ? (byId.get(next[c]!) ?? null) : null }))
        }, SPIN_MS + i * STAGGER_MS),
      )
    })
    timers.current.push(
      window.setTimeout(() => {
        clearInterval(flash)
        finish()
      }, SPIN_MS + unlocked.length * STAGGER_MS + 150),
    )
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto p-3 scroll-cute">
      <fieldset className="mb-2">
        <legend className="mb-1 font-pixel text-sm">What’s the weather?</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEATHERS.map((w) => (
            <button
              key={w}
              type="button"
              className="chip"
              aria-pressed={weather === w}
              onClick={() => {
                sfx.tick()
                setWeather(w)
              }}
            >
              {WEATHER_LABEL[w]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mb-3">
        <legend className="mb-1 font-pixel text-sm">Where are you going?</legend>
        <div className="flex flex-wrap gap-1.5">
          {OCCASIONS.map((o) => (
            <button
              key={o}
              type="button"
              className="chip"
              aria-pressed={occasion === o}
              onClick={() => {
                sfx.tick()
                setOccasion(o)
              }}
            >
              {OCCASION_LABEL[o]}
            </button>
          ))}
        </div>
      </fieldset>

      {/* The slot machine */}
      <div className="rounded-2xl border-2 border-grape bg-gradient-to-b from-bubblegum to-lavender p-2.5 shadow-[4px_4px_0_rgba(59,37,96,0.25)]">
        <ul className="grid grid-cols-5 gap-1.5" aria-label="Outfit slots">
          {CATEGORIES.map((c) => {
            const shown = c in reel ? reel[c] : outfit[c] ? byId.get(outfit[c]!) : null
            const locked = locks[c]
            return (
              <li key={c} className="flex flex-col items-center gap-1">
                <div className={`bevel-in relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-lg ${locked ? 'bg-butter' : 'bg-white'}`}>
                  <motion.div
                    key={shown?.id ?? 'none'}
                    initial={spinning && !locked ? { y: -24, opacity: 0.4 } : false}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.06 }}
                    className="w-[78%]"
                  >
                    {shown ? (
                      <ClothSticker kind={shown.kind} color={shown.color} photo={shown.photo} className="w-full" title={shown.name} />
                    ) : (
                      <span className="block text-center font-pixel text-grape-soft" aria-label="empty">
                        —
                      </span>
                    )}
                  </motion.div>
                </div>
                <button
                  type="button"
                  className="tb-btn !h-7 !w-full !rounded-md text-[11px]"
                  aria-pressed={locked}
                  aria-label={`${locked ? 'Unlock' : 'Lock'} ${CATEGORY_LABEL[c]}`}
                  disabled={spinning}
                  onClick={() => {
                    sfx.hanger()
                    toggleLock(c)
                  }}
                  style={{ background: locked ? '#FFE98A' : undefined }}
                >
                  {locked ? '🔒' : '🔓'}
                </button>
                <span className="text-center font-pixel text-[10px] leading-none text-white [text-shadow:1px_1px_0_#3B2560]">{CATEGORY_LABEL[c]}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        ref={spinBtn}
        disabled={spinning}
        onClick={spin}
        className="btn btn-butter mt-3 self-center px-6 py-2 text-lg"
      >
        {spinning ? 'Spinning…' : '✦ Pick for me ✦'}
      </motion.button>
      <p className="mt-2 text-center text-xs text-grape-soft">Lock the pieces you love. The rest get re-rolled to match the weather, occasion and colors.</p>
      {note && (
        <p role="status" className="mt-2 rounded-md border-2 border-grape bg-butter px-2 py-1 text-sm">
          {note}
        </p>
      )}
    </div>
  )
}
