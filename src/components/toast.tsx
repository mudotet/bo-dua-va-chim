import { AnimatePresence, motion } from 'framer-motion'
import { create } from 'zustand'

interface ToastState {
  message: string | null
  key: number
  show: (message: string) => void
}

let timer: ReturnType<typeof setTimeout> | undefined

export const useToast = create<ToastState>((set) => ({
  message: null,
  key: 0,
  show: (message) => {
    clearTimeout(timer)
    set((s) => ({ message, key: s.key + 1 }))
    timer = setTimeout(() => set({ message: null }), 2600)
  },
}))

export function Toaster() {
  const { message, key } = useToast()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[1000] flex justify-center" aria-live="polite" role="status">
      <AnimatePresence>
        {message && (
          <motion.div
            key={key}
            initial={{ y: 16, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 28 }}
            className="win bevel-out px-4 py-2 font-pixel text-sm"
          >
            ✿ {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
