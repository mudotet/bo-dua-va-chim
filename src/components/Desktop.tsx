import { AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import type { WindowId } from '../types'
import { ClosetWindow } from '../windows/ClosetWindow'
import { DressingWindow } from '../windows/DressingWindow'
import { LookbookWindow } from '../windows/LookbookWindow'
import { MeWindow } from '../windows/MeWindow'
import { RunwayWindow } from '../windows/RunwayWindow'
import { ShuffleWindow } from '../windows/ShuffleWindow'
import { Logo } from './BootScreen'
import { AppIcon, WINDOW_META } from './Icons'
import { MobileTabs, SoundTray, Taskbar } from './Taskbar'
import { SunCat } from './SunCat'
import { useIsMobile } from './useIsMobile'
import { Window, type Rect } from './Window'

const CONTENT: Record<WindowId, () => ReactNode> = {
  dressing: () => <DressingWindow />,
  closet: () => <ClosetWindow />,
  shuffle: () => <ShuffleWindow />,
  runway: () => <RunwayWindow />,
  lookbook: () => <LookbookWindow />,
  me: () => <MeWindow />,
}
const ORDER: WindowId[] = ['dressing', 'closet', 'shuffle', 'runway', 'lookbook', 'me']
const ICON_COL = 104
/** Room under the windows where Sún walks. */
const FLOOR = 72
/** Room above the windows so Sún can sit on their title bars. */
const TOP = 60
const FLOATIES = [
  { g: '♡', x: '8%', y: '78%', c: '#FF7EB6', s: 26, d: 9 },
  { g: '✦', x: '22%', y: '88%', c: '#FFFFFF', s: 18, d: 7 },
  { g: '♡', x: '46%', y: '84%', c: '#A98BFF', s: 20, d: 11 },
  { g: '✿', x: '63%', y: '90%', c: '#FF9EC7', s: 24, d: 10 },
  { g: '✦', x: '78%', y: '76%', c: '#FFE98A', s: 20, d: 8 },
  { g: '♡', x: '88%', y: '88%', c: '#8EEBC8', s: 22, d: 12 },
  { g: '⋆', x: '34%', y: '70%', c: '#FFFFFF', s: 24, d: 9.5 },
  { g: '✦', x: '93%', y: '66%', c: '#FF7EB6', s: 16, d: 8.5 },
]

/** Initial window placement for the current viewport. */
function layout(W: number, H: number): Record<WindowId, Rect> {
  const usable = W - ICON_COL
  const dressW = Math.max(340, Math.min(440, usable * 0.4))
  const fullH = Math.max(420, H - TOP - 16 - FLOOR)
  const closetW = Math.max(360, Math.min(720, usable - dressW - 48))
  return {
    dressing: { x: 16, y: TOP, w: dressW, h: Math.min(fullH, 680) },
    closet: { x: 16 + dressW + 16, y: TOP, w: closetW, h: Math.min(fullH, 680) },
    shuffle: { x: Math.min(usable - 460, dressW + 60), y: TOP + 24, w: 440, h: Math.min(fullH - 24, 540) },
    runway: { x: Math.max(16, usable * 0.08), y: TOP, w: Math.min(900, usable - 40), h: Math.min(fullH, 660) },
    lookbook: { x: Math.max(16, usable * 0.18), y: TOP + 14, w: Math.min(660, usable - 40), h: Math.min(fullH - 14, 560) },
    me: { x: Math.max(16, dressW - 100), y: TOP + 40, w: 340, h: Math.min(fullH - 40, 480) },
  }
}

export function Desktop() {
  const mobile = useIsMobile()
  const windows = useStore((s) => s.windows)
  const focused = useStore((s) => s.focused)
  const openWindow = useStore((s) => s.openWindow)
  const bounds = useRef<HTMLDivElement>(null)
  const [rects, setRects] = useState<Record<WindowId, Rect> | null>(null)

  useEffect(() => {
    const el = bounds.current
    if (!el) return
    setRects(layout(el.clientWidth, el.clientHeight))
  }, [])

  // On mobile only the focused window is shown (full screen).
  const visible = ORDER.filter((id) => windows[id].open && (!mobile || id === focused))

  return (
    <div className="desktop-bg flex h-full flex-col">
      {mobile && (
        <header className="bevel-out z-[500] flex h-[calc(3rem+env(safe-area-inset-top))] shrink-0 items-center justify-between border-b-2 border-grape bg-milk px-[max(0.75rem,env(safe-area-inset-left))] pt-[env(safe-area-inset-top)]">
          <Logo size="sm" />
          <div className="flex items-center gap-1">
            <SunCat mobile />
            <SoundTray compact />
          </div>
        </header>
      )}
      <main ref={bounds} className="relative min-h-0 flex-1 overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {FLOATIES.map((f, i) => (
            <span
              key={i}
              className="floaty absolute select-none"
              style={{ left: f.x, top: f.y, color: f.c, fontSize: f.s, animationDuration: `${f.d}s`, animationDelay: `${-i * 1.7}s` }}
            >
              {f.g}
            </span>
          ))}
        </div>
        {!mobile && (
          <nav aria-label="Desktop" className="absolute right-3 top-3 flex flex-col gap-3" style={{ width: ICON_COL - 16 }}>
            {ORDER.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sfx.pop()
                  openWindow(id)
                }}
                className="group flex flex-col items-center gap-1 rounded-lg p-1.5 text-center hover:bg-white/40 focus-visible:bg-white/40"
              >
                <AppIcon id={id} className="h-11 w-11 transition-transform group-hover:-translate-y-0.5 group-active:scale-90" />
                <span className="rounded bg-milk/90 px-1.5 font-pixel text-xs leading-tight">{WINDOW_META[id].title}</span>
              </button>
            ))}
          </nav>
        )}

        {mobile && visible.length === 0 && (
          <p className="grid h-full place-items-center p-6 text-center font-pixel text-grape-soft">Tap a tab below to open it.</p>
        )}

        {rects &&
          (mobile ? (
            // tabs swap instantly on phones: no exit animation to wait on
            visible.map((id) => (
              <Window key={id} id={id} rect={rects[id]} mobile bounds={bounds}>
                {CONTENT[id]()}
              </Window>
            ))
          ) : (
            <AnimatePresence>
              {visible.map((id) => (
                <Window key={id} id={id} rect={rects[id]} mobile={false} bounds={bounds}>
                  {CONTENT[id]()}
                </Window>
              ))}
            </AnimatePresence>
          ))}
        {!mobile && <SunCat mobile={false} />}
      </main>
      {mobile ? <MobileTabs /> : <Taskbar />}
    </div>
  )
}
