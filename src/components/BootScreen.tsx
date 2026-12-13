import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { APP_NAME } from '../brand'

const LINES = [
  'Warming up the iron…',
  'Fluffing the hoodies…',
  'Matching socks (found 1 of 2)…',
  'Polishing the Mary Janes…',
  'Untangling the necklaces…',
  'Waking up your doll…',
]
const BLOCKS = 18
const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const MIN_MS = reducedMotion ? 500 : 2600

export function Logo({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  const big = size === 'lg'
  return (
    <div className={`flex items-center ${big ? 'flex-col' : 'flex-row gap-1.5'}`}>
      <svg viewBox="0 0 64 40" className={big ? 'h-12 w-20' : 'h-5 w-8'} aria-hidden="true">
        <path d="M32 4 a5 5 0 1 1 5 5 L32 14" fill="none" stroke="#3B2560" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M32 14 L4 34 L60 34 Z" fill="#FFF8FD" stroke="#3B2560" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="20" cy="30" r="2.5" fill="#FF7EB6" />
        <circle cx="32" cy="30" r="2.5" fill="#8EEBC8" />
        <circle cx="44" cy="30" r="2.5" fill="#FFE98A" />
      </svg>
      <h1
        className={`whitespace-nowrap font-round font-extrabold leading-none text-milk ${big ? 'mt-3 text-[clamp(2rem,8vw,4.2rem)]' : 'text-lg'}`}
        style={{
          letterSpacing: big ? '0.01em' : '0',
          paintOrder: 'stroke fill',
          textShadow: big
            ? '3px 3px 0 #FF7EB6, 6px 6px 0 #A98BFF, 9px 9px 0 #3B2560'
            : '1px 1px 0 #FF7EB6, 2px 2px 0 #3B2560',
          WebkitTextStroke: big ? '5px #3B2560' : '3px #3B2560',
        }}
      >
        {APP_NAME}
      </h1>
    </div>
  )
}

interface Props {
  preload: () => Promise<unknown>
  onStart: () => void
}

/** Pastel Win98-style boot screen. Its progress bar waits for the 3D doll to actually load. */
export function BootScreen({ preload, onStart }: Props) {
  const [progress, setProgress] = useState(0)
  const [failed, setFailed] = useState(false)
  // once Start is pressed the screen fades out; it must not block clicks while it does
  const [leaving, setLeaving] = useState(false)
  const loaded = useRef(false)
  const startBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    preload()
      .then(() => (loaded.current = true))
      .catch(() => setFailed(true))
    const t0 = performance.now()
    const id = window.setInterval(() => {
      const timeP = Math.min(1, (performance.now() - t0) / MIN_MS)
      const p = loaded.current ? timeP : Math.min(timeP, 0.88)
      setProgress(p)
      if (p >= 1) clearInterval(id)
    }, 90)
    return () => clearInterval(id)
  }, [preload])

  const ready = progress >= 1
  useEffect(() => {
    if (ready) startBtn.current?.focus()
  }, [ready])

  const lit = Math.round(progress * BLOCKS)
  const line = failed ? 'Couldn’t load the doll. Check your connection and reload the page.' : ready ? 'All dressed up and ready.' : LINES[Math.min(LINES.length - 1, Math.floor(progress * LINES.length))]

  return (
    <motion.div
      className={`desktop-bg fixed inset-0 z-[2000] grid place-items-center p-4 ${leaving ? 'pointer-events-none' : ''}`}
      aria-hidden={leaving || undefined}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.45, ease: 'easeIn' } }}
    >
      <div className="flex w-full max-w-md flex-col items-center">
        <motion.div
          initial={reducedMotion ? false : { y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 14 }}
        >
          <Logo />
        </motion.div>
        <p className="mt-5 text-center text-grape">Pick outfits from your own closet.</p>

        <div className="win bevel-out mt-8 w-full p-4">
          <div
            className="bevel-in flex h-7 gap-[3px] rounded-md bg-white p-[5px]"
            role="progressbar"
            aria-label={`Loading ${APP_NAME}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            {Array.from({ length: BLOCKS }, (_, i) => (
              <span
                key={i}
                className="flex-1 rounded-[2px] transition-colors duration-150"
                style={{ background: i < lit ? (i % 3 === 0 ? '#FF7EB6' : i % 3 === 1 ? '#A98BFF' : '#8EEBC8') : 'transparent' }}
              />
            ))}
          </div>
          <p className="mt-3 h-5 text-center font-pixel text-sm text-grape-soft" aria-live="polite">
            {line}
          </p>
        </div>

        <div className="mt-6 h-14">
          {ready && !failed && (
            <motion.button
              ref={startBtn}
              type="button"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 16 }}
              onClick={() => {
                setLeaving(true)
                onStart()
              }}
              className="btn btn-pink px-7 py-2.5 text-xl"
            >
              ✿ Start dressing ✿
            </motion.button>
          )}
        </div>
        <p className="mt-2 text-xs text-grape-soft">Sound on · cozy with headphones</p>
      </div>
    </motion.div>
  )
}
