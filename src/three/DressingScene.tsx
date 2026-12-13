import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { useMemo, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { useStore } from '../store'
import { CATEGORIES, type ClothingItem } from '../types'
import { Doll } from './Doll'
import { burst } from '../components/burst'
import { sfx } from '../lib/sound'
import type { SpinState } from './spin'

const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const PI = Math.PI


const AUTO_SPEED = 1.2
const FRICTION = 1.5 // higher = stops sooner
const CLICK_STEP = PI / 8 // a soft ratchet click every 22.5°

function Turntable() {
  return (
    <group position={[0, -0.07, 0]}>
      <mesh>
        <cylinderGeometry args={[0.95, 1.02, 0.12, 48]} />
        <meshToonMaterial color="#FFD3E6" />
      </mesh>
      <mesh position={[0, 0.062, 0]} rotation={[-PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 0.86, 48]} />
        <meshBasicMaterial color="#8EEBC8" />
      </mesh>
      {/* little pastel studs around the rim make the spin easy to see */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * PI * 2
        return (
          <mesh key={i} position={[Math.sin(a) * 0.9, 0.07, Math.cos(a) * 0.9]}>
            <sphereGeometry args={[0.045, 12, 8]} />
            <meshToonMaterial color={['#FF7EB6', '#A98BFF', '#FFE98A', '#8EEBC8'][i % 4]} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Applies turntable physics: momentum, friction, a lean into the spin, and a lift while held. */
function Spinner({ spin, base, children }: { spin: RefObject<SpinState>; base: ReactNode; children: ReactNode }) {
  const group = useRef<THREE.Group>(null)
  const lean = useRef<THREE.Group>(null)
  const lastClick = useRef(0)
  const lastClickAt = useRef(0)

  useFrame((_, rawDt) => {
    const s = spin.current
    const g = group.current
    const l = lean.current
    if (!s || !g || !l) return
    const dt = Math.min(rawDt, 0.05)

    if (!s.grabbing) {
      if (s.auto) s.vel += (AUTO_SPEED - s.vel) * (1 - Math.exp(-dt * 2))
      else s.vel *= Math.exp(-dt * FRICTION)
      if (Math.abs(s.vel) < 0.01 && !s.auto) s.vel = 0
      s.angle += s.vel * dt
    }
    g.rotation.y = s.angle

    if (reducedMotion) return
    // lean into the spin and float up a little while held
    const k = 1 - Math.exp(-dt * 10)
    l.rotation.z += (THREE.MathUtils.clamp(-s.vel * 0.035, -0.22, 0.22) - l.rotation.z) * k
    l.position.y += ((s.grabbing ? 0.1 : 0) - l.position.y) * k

    // soft ratchet clicks, brighter when spinning faster
    const click = Math.floor(s.angle / CLICK_STEP)
    const now = performance.now()
    if (click !== lastClick.current) {
      lastClick.current = click
      if (Math.abs(s.vel) > 0.25 && now - lastClickAt.current > 35) {
        lastClickAt.current = now
        sfx.ratchet(Math.abs(s.vel))
      }
    }
  })

  return (
    <group ref={group}>
      {base}
      {/* only the doll leans and lifts; the platform just spins */}
      <group ref={lean}>{children}</group>
    </group>
  )
}

export default function DressingScene({ spin }: { spin: RefObject<SpinState> }) {
  const items = useStore((s) => s.items)
  const outfit = useStore((s) => s.outfit)
  const me = useStore((s) => s.me)
  const dressTick = useStore((s) => s.dressTick)
  // only animate nonstop while the dressing room is the active window (saves battery + keeps other 3D smooth)
  const active = useStore((s) => s.focused === 'dressing' || !s.windows.runway.open)

  const worn = useMemo(() => {
    const byId = new Map(items.map((i) => [i.id, i]))
    return CATEGORIES.map((c) => (outfit[c] ? byId.get(outfit[c]!) : undefined)).filter((i): i is ClothingItem => Boolean(i))
  }, [items, outfit])

  return (
    <Canvas frameloop={active ? 'always' : 'demand'} dpr={[1, 1.75]} camera={{ position: [0, 1.2, 5.6], fov: 33 }} gl={{ antialias: true, alpha: true }}>
      <hemisphereLight args={['#FFF7FC', '#C9BCF5', 2.1]} />
      <directionalLight position={[2.5, 4, 4]} intensity={2.2} />
      <directionalLight position={[-3, 2, -2]} intensity={0.5} color="#BFF5E0" />
      <Spinner spin={spin} base={<Turntable />}>
        <Doll
          me={me}
          worn={worn}
          hopKey={dressTick}
          reducedMotion={reducedMotion}
          onTap={(x, y) => {
            sfx.giggle()
            burst(x, y, 12)
          }}
        />
      </Spinner>
      <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={3} blur={2.4} far={1.5} color="#3B2560" />
      {/* camera only zooms; spinning is done by grabbing the doll */}
      <OrbitControls target={[0, 0.98, 0]} enablePan={false} enableRotate={false} minDistance={2.6} maxDistance={6} />
    </Canvas>
  )
}
