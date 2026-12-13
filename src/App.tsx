import { AnimatePresence, MotionConfig } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BootScreen } from './components/BootScreen'
import { Desktop } from './components/Desktop'
import { Toaster } from './components/toast'
import { BurstLayer } from './components/burst'
import { setSound, sfx, unlockAudio } from './lib/sound'
import { useStore } from './store'
import { preloadScenes } from './three/loadScene'

export default function App() {
  const [booted, setBooted] = useState(false)
  const volume = useStore((s) => s.volume)
  const muted = useStore((s) => s.muted)

  useEffect(() => setSound({ volume, muted }), [volume, muted])

  const start = () => {
    unlockAudio()
    setSound({ volume, muted })
    sfx.boot()
    setBooted(true)
  }

  return (
    <MotionConfig reducedMotion="user">
      {booted && <Desktop />}
      <AnimatePresence>{!booted && <BootScreen key="boot" preload={preloadScenes} onStart={start} />}</AnimatePresence>
      <Toaster />
      <BurstLayer />
    </MotionConfig>
  )
}
