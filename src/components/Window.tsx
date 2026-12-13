import { motion, useDragControls } from 'framer-motion'
import type { ReactNode, RefObject } from 'react'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import type { WindowId } from '../types'
import { AppIcon, WINDOW_META } from './Icons'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

interface Props {
  id: WindowId
  rect: Rect
  mobile: boolean
  bounds: RefObject<HTMLDivElement | null>
  children: ReactNode
}

/** A pastel Win98 window. Draggable by its title bar on desktop, full-screen on mobile. */
export function Window({ id, rect, mobile, bounds, children }: Props) {
  const win = useStore((s) => s.windows[id])
  const focused = useStore((s) => s.focused === id)
  const focusWindow = useStore((s) => s.focusWindow)
  const closeWindow = useStore((s) => s.closeWindow)
  const drag = useDragControls()
  const { title } = WINDOW_META[id]
  const titleId = `win-title-${id}`

  const close = () => {
    sfx.hanger()
    closeWindow(id)
  }

  return (
    <motion.section
      role="dialog"
      aria-labelledby={titleId}
      aria-modal={false}
      drag={!mobile}
      dragControls={drag}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={bounds}
      onPointerDownCapture={() => focusWindow(id)}
      onFocusCapture={() => focusWindow(id)}
      initial={mobile ? { opacity: 0, y: 6 } : { opacity: 0, scale: 0.92, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 14, transition: { duration: 0.14 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      className="win absolute flex flex-col overflow-hidden"
      style={
        mobile
          ? { inset: 8, zIndex: win.z }
          : { left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: win.z }
      }
    >
      <header
        className="win-title flex h-9 shrink-0 items-center gap-2 pl-2 pr-1.5 select-none"
        data-inactive={!focused}
        onPointerDown={(e) => !mobile && drag.start(e)}
        style={{ cursor: mobile ? 'default' : 'grab', touchAction: 'none' }}
      >
        <AppIcon id={id} className="h-6 w-6 drop-shadow-[1px_1px_0_rgba(59,37,96,0.4)]" />
        <h2 id={titleId} className="flex-1 truncate text-[15px] tracking-wide">
          {title}
        </h2>
        {!mobile && (
          <button type="button" className="tb-btn" aria-label={`Close ${title}`} onClick={close}>
            ✕
          </button>
        )}
      </header>
      <div className="relative min-h-0 flex-1">{children}</div>
    </motion.section>
  )
}
