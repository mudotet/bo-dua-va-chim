import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { APP_NAME } from '../brand'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import type { WindowId } from '../types'
import { AppIcon, WINDOW_META } from './Icons'
import { useToast } from './toast'

const ORDER: WindowId[] = ['dressing', 'closet', 'shuffle', 'runway', 'lookbook', 'me']

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(id)
  }, [])
  return <time className="font-pixel text-sm tabular-nums">{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
}

export function SoundTray({ compact = false }: { compact?: boolean }) {
  const volume = useStore((s) => s.volume)
  const muted = useStore((s) => s.muted)
  const setVolume = useStore((s) => s.setVolume)
  const setMuted = useStore((s) => s.setMuted)
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        className="tb-btn !h-7 !w-8"
        aria-label={muted ? 'Turn sound on' : 'Mute sound'}
        aria-pressed={muted}
        onClick={() => {
          setMuted(!muted)
          if (muted) setTimeout(sfx.pop, 30)
        }}
      >
        {muted ? '🔇' : '🔊'}
      </button>
      {!compact && (
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          aria-label="Volume"
          onChange={(e) => setVolume(Number(e.target.value))}
          onPointerUp={() => sfx.pop()}
          className="w-20 accent-bubblegum"
        />
      )}
    </div>
  )
}

export function Taskbar() {
  const windows = useStore((s) => s.windows)
  const focused = useStore((s) => s.focused)
  const openWindow = useStore((s) => s.openWindow)
  const focusWindow = useStore((s) => s.focusWindow)
  const resetCloset = useStore((s) => s.resetCloset)
  const toast = useToast((s) => s.show)
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const close = (e: PointerEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', esc)
    }
  }, [menu])

  return (
    <footer className="bevel-out relative z-[500] flex h-12 shrink-0 items-center gap-2 border-t-2 border-grape bg-milk px-2">
      <div ref={menuRef} className="relative">
        <button
          type="button"
          className="btn btn-pink flex items-center gap-1.5 !py-1"
          aria-expanded={menu}
          aria-haspopup="menu"
          onClick={() => {
            sfx.pop()
            setMenu((m) => !m)
          }}
        >
          ✿ Start
        </button>
        <AnimatePresence>
          {menu && (
            <motion.div
              role="menu"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ type: 'spring', stiffness: 520, damping: 30 }}
              className="win absolute bottom-12 left-0 flex w-60 overflow-hidden"
              style={{ transformOrigin: 'bottom left' }}
            >
              <div className="flex w-8 items-end justify-center bg-gradient-to-t from-bubblegum to-lavender pb-2">
                <span className="font-round text-sm font-extrabold text-white [writing-mode:vertical-rl] rotate-180 [text-shadow:1px_1px_0_#3B2560]">{APP_NAME}</span>
              </div>
              <ul className="flex-1 py-1">
                {ORDER.map((id) => (
                  <li key={id}>
                    <button
                      role="menuitem"
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-blush focus-visible:bg-blush"
                      onClick={() => {
                        sfx.pop()
                        openWindow(id)
                        setMenu(false)
                      }}
                    >
                      <AppIcon id={id} className="h-7 w-7" />
                      {WINDOW_META[id].title}
                    </button>
                  </li>
                ))}
                <li className="mx-2 my-1 border-t-2 border-dashed border-lilac-deep" role="separator" />
                <li>
                  <button
                    role="menuitem"
                    type="button"
                    className="w-full px-3 py-1.5 text-left text-sm hover:bg-blush focus-visible:bg-blush"
                    onClick={() => {
                      resetCloset()
                      sfx.chime()
                      toast('Closet reset to the demo clothes')
                      setMenu(false)
                    }}
                  >
                    Reset demo closet
                  </button>
                </li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav aria-label="Open windows" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
        {ORDER.filter((id) => windows[id].open).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={focused === id}
            onClick={() => {
              sfx.tick()
              focusWindow(id)
            }}
            className="btn flex shrink-0 items-center gap-1.5 !py-0.5 text-sm"
          >
            <AppIcon id={id} className="h-5 w-5" />
            {WINDOW_META[id].title}
          </button>
        ))}
      </nav>

      <div className="bevel-in flex items-center gap-3 rounded-md px-2 py-1">
        <SoundTray />
        <Clock />
      </div>
    </footer>
  )
}

export function MobileTabs() {
  const windows = useStore((s) => s.windows)
  const focused = useStore((s) => s.focused)
  const openWindow = useStore((s) => s.openWindow)
  return (
    <nav aria-label="Sections" className="bevel-out z-[500] grid shrink-0 grid-cols-6 border-t-2 border-grape bg-milk pb-[env(safe-area-inset-bottom)]">
      {ORDER.map((id) => {
        const active = focused === id && windows[id].open
        return (
          <button
            key={id}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              sfx.pop()
              openWindow(id)
            }}
            className={`flex flex-col items-center gap-0.5 py-1.5 font-pixel text-[11px] ${active ? 'bg-butter' : ''}`}
          >
            <AppIcon id={id} className="h-7 w-7" />
            {WINDOW_META[id].short}
          </button>
        )
      })}
    </nav>
  )
}
