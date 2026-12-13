import { RoundedBox } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import type { JudgeId, SpeakerId } from '../lib/judges'
import { JUDGES } from '../lib/judges'
import type { Category, ClothingItem, Kind, Me } from '../types'
import { Doll } from './Doll'
import { seededRandom } from '../lib/shuffle'

export type ShowPhase = 'ready' | 'intro' | 'walk' | 'pose' | 'judging' | 'banter' | 'result'

const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const PI = Math.PI

// Layout (world units): the model walks toward the camera on a pink carpet,
// the judges stand behind a table on the right, facing her.
const MARK: [number, number, number] = [-1.4, 0, 0.7]
const START_Z = -8
const JUDGE_X = [0.65, 1.65, 2.65, 3.65, 4.65]
const JUDGE_Z = 0.15
export const WALK_MS = 3600

/* ---------------- judges' looks ---------------- */

const wear = (category: Category, kind: Kind, color: string): ClothingItem => ({
  id: `j-${kind}-${color}`,
  name: '',
  category,
  kind,
  color,
  weather: [],
  occasions: [],
})

type DollJudge = { me: Me; worn: ClothingItem[]; lashes: boolean; glasses?: boolean }

const DOLL_JUDGES: Record<Exclude<JudgeId, 'bop'>, DollJudge> = {
  uyen: {
    me: { name: 'Mẹ Uyên', skin: '#F6D2B8', hairStyle: 'bob', hairColor: '#2B1E1A', build: 'regular' },
    worn: [wear('top', 'blouse', '#FFC2DC'), wear('outer', 'cardigan', '#C4B2F7'), wear('bottom', 'skirt', '#A98BFF')],
    lashes: true,
  },
  hoa: {
    me: { name: 'Bố Hòa', skin: '#E8B48F', hairStyle: 'short', hairColor: '#2B1E1A', build: 'regular' },
    worn: [wear('top', 'sweater', '#8EC5F2'), wear('bottom', 'jeans', '#3A4A78')],
    lashes: false,
    glasses: true,
  },
  nhi: {
    me: { name: 'Chị Nhi', skin: '#FFE4D2', hairStyle: 'pony', hairColor: '#A8673B', build: 'slim' },
    worn: [wear('top', 'tee', '#FFE98A'), wear('bottom', 'skirt', '#26232B'), wear('accessory', 'bucket', '#FF9EC7')],
    lashes: true,
  },
  pheu: {
    me: { name: 'Phễu', skin: '#F0C7A5', hairStyle: 'short', hairColor: '#3A2A22', build: 'regular' },
    worn: [wear('top', 'hoodie', '#8EEBC8'), wear('bottom', 'jeans', '#6F93C4'), wear('accessory', 'cap', '#6B5394')],
    lashes: false,
  },
}

/** Bốp: a chubby little bunny. */
function Bunny({ hopKey, talking }: { hopKey: number; talking: boolean }) {
  const root = useRef<THREE.Group>(null)
  const ears = useRef<THREE.Group>(null)
  const hopStart = useRef(-10)
  useEffect(() => {
    if (hopKey) hopStart.current = performance.now() / 1000
  }, [hopKey])
  useFrame(({ clock }) => {
    if (!root.current || !ears.current || reducedMotion) return
    const t = clock.elapsedTime
    const since = performance.now() / 1000 - hopStart.current
    // bunnies hop twice when excited
    root.current.position.y =
      since < 0.8 ? Math.abs(Math.sin((since / 0.8) * PI * 2)) * 0.3 : talking ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.abs(Math.sin(t * 2)) * 0.03
    ears.current.rotation.z = Math.sin(t * (talking ? 12 : 3)) * (talking ? 0.14 : 0.06)
  })
  const fur = '#FFFDFE'
  const pink = '#FFB3D1'
  const mat = (c: string) => <meshToonMaterial color={c} />
  return (
    <group ref={root}>
      <mesh position={[0, 0.5, 0]} scale={[1, 1.05, 0.95]}>
        <sphereGeometry args={[0.45, 28, 22]} />
        {mat(fur)}
      </mesh>
      <mesh position={[0, 0.48, 0.36]} scale={[1, 1.1, 0.5]}>
        <sphereGeometry args={[0.24, 20, 16]} />
        {mat('#FFF1F7')}
      </mesh>
      {/* bow tie */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * 0.08, 0.88, 0.36]} rotation={[0, 0, -s * 0.4]} scale={[1, 0.7, 0.5]}>
          <sphereGeometry args={[0.08, 12, 10]} />
          {mat('#FFD84D')}
        </mesh>
      ))}
      <group position={[0, 1.18, 0]}>
        <mesh>
          <sphereGeometry args={[0.4, 32, 24]} />
          {mat(fur)}
        </mesh>
        <group ref={ears} position={[0, 0.3, -0.04]}>
          {[1, -1].map((s) => (
            <group key={s} position={[s * 0.15, 0.25, 0]} rotation={[0.1, 0, -s * 0.18]}>
              <mesh>
                <capsuleGeometry args={[0.09, 0.42, 6, 12]} />
                {mat(fur)}
              </mesh>
              <mesh position={[0, 0, 0.055]} scale={[0.55, 0.85, 0.4]}>
                <capsuleGeometry args={[0.09, 0.42, 6, 12]} />
                {mat(pink)}
              </mesh>
            </group>
          ))}
        </group>
        {[1, -1].map((s) => (
          <group key={s} position={[s * 0.15, 0.02, 0.35]}>
            <mesh scale={[1, 1.2, 0.5]}>
              <sphereGeometry args={[0.06, 14, 10]} />
              <meshBasicMaterial color="#3B2560" />
            </mesh>
            <mesh position={[0.018, 0.03, 0.03]}>
              <sphereGeometry args={[0.02, 8, 6]} />
              <meshBasicMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[s * 0.1, -0.1, -0.03]} scale={[1, 0.6, 0.3]}>
              <sphereGeometry args={[0.065, 12, 8]} />
              <meshBasicMaterial color="#FF86B4" transparent opacity={0.8} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.07, 0.39]} scale={[1.3, 1, 0.8]}>
          <sphereGeometry args={[0.035, 10, 8]} />
          {mat('#FF7EB6')}
        </mesh>
      </group>
    </group>
  )
}

/* ---------------- the street ---------------- */

function Shop({ position, w = 2.4, h = 2.6, wall, awning, rotY = 0 }: { position: [number, number, number]; w?: number; h?: number; wall: string; awning: string; rotY?: number }) {
  const stripes = 6
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, 1.4]} />
        <meshToonMaterial color={wall} />
      </mesh>
      <mesh position={[0, h + 0.08, 0]}>
        <boxGeometry args={[w + 0.12, 0.16, 1.5]} />
        <meshToonMaterial color="#FFF8FD" />
      </mesh>
      {/* door + windows */}
      <RoundedBox args={[0.5, 0.95, 0.06]} radius={0.05} position={[-w * 0.25, 0.48, 0.71]}>
        <meshToonMaterial color="#8A6FB3" />
      </RoundedBox>
      <RoundedBox args={[w * 0.38, 0.6, 0.06]} radius={0.05} position={[w * 0.18, 0.95, 0.71]}>
        <meshToonMaterial color="#C9E9FF" />
      </RoundedBox>
      {[-0.3, 0.3].map((x) => (
        <RoundedBox key={x} args={[0.5, 0.5, 0.06]} radius={0.04} position={[x * w, h - 0.6, 0.71]}>
          <meshToonMaterial color="#C9E9FF" />
        </RoundedBox>
      ))}
      {/* striped awning */}
      {Array.from({ length: stripes }, (_, i) => (
        <mesh key={i} position={[-w / 2 + (w / stripes) * (i + 0.5), 1.62, 0.92]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[w / stripes, 0.05, 0.6]} />
          <meshToonMaterial color={i % 2 ? '#FFFFFF' : awning} />
        </mesh>
      ))}
    </group>
  )
}

function Lamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.04, 0.06, 2.2, 10]} />
        <meshToonMaterial color="#6B5394" />
      </mesh>
      <mesh position={[0, 2.3, 0]}>
        <sphereGeometry args={[0.17, 16, 12]} />
        <meshBasicMaterial color="#FFF3B8" />
      </mesh>
    </group>
  )
}

function SakuraTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.08, 0.13, 1.6, 10]} />
        <meshToonMaterial color="#9C6644" />
      </mesh>
      {[
        [0, 1.9, 0, 0.7],
        [0.45, 1.65, 0.1, 0.5],
        [-0.42, 1.7, -0.05, 0.52],
        [0.1, 2.35, -0.1, 0.45],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 18, 14]} />
          <meshToonMaterial color={i % 2 ? '#FFC2DC' : '#FFB0D0'} />
        </mesh>
      ))}
    </group>
  )
}

/** Sakura petals drifting down over the street. */
function Petals({ count = 70 }: { count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: -7 + Math.random() * 15,
        y: Math.random() * 6,
        z: -9 + Math.random() * 11,
        speed: 0.25 + Math.random() * 0.35,
        sway: Math.random() * PI * 2,
        spin: 0.5 + Math.random() * 2,
      })),
    [count],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }, dt) => {
    const m = mesh.current
    if (!m) return
    const t = clock.elapsedTime
    seeds.forEach((p, i) => {
      if (!reducedMotion) {
        p.y -= p.speed * dt
        if (p.y < 0) p.y = 6
      }
      dummy.position.set(p.x + Math.sin(t * 0.8 + p.sway) * 0.4, p.y, p.z)
      dummy.rotation.set(t * p.spin, t * p.spin * 0.7, p.sway)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <planeGeometry args={[0.09, 0.06]} />
      <meshBasicMaterial color="#FF9EC7" side={THREE.DoubleSide} transparent opacity={0.85} />
    </instancedMesh>
  )
}

function Street() {
  return (
    <group>
      <mesh rotation={[-PI / 2, 0, 0]} position={[1, -0.01, -4]}>
        <planeGeometry args={[40, 30]} />
        <meshToonMaterial color="#F6E6F1" />
      </mesh>
      {/* runway carpet with stitched edges */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[MARK[0], 0.005, -3.8]}>
        <planeGeometry args={[1.5, 11]} />
        <meshToonMaterial color="#FFB0D0" />
      </mesh>
      {[-0.78, 0.78].map((dx) => (
        <mesh key={dx} rotation={[-PI / 2, 0, 0]} position={[MARK[0] + dx, 0.008, -3.8]}>
          <planeGeometry args={[0.06, 11]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      ))}
      {/* the "stop here" star mark */}
      <mesh rotation={[-PI / 2, 0, 0]} position={[MARK[0], 0.012, MARK[2]]}>
        <circleGeometry args={[0.42, 5]} />
        <meshBasicMaterial color="#FFE98A" />
      </mesh>

      <Shop position={[-4.5, 0, -10]} wall="#FFD3E6" awning="#FF7EB6" />
      <Shop position={[-1.6, 0, -10.4]} w={2.6} h={3.2} wall="#D9CCF2" awning="#A98BFF" />
      <Shop position={[1.4, 0, -10]} wall="#C9F2E1" awning="#5FD6A8" />
      <Shop position={[4.3, 0, -10.3]} h={3} wall="#FFF1B8" awning="#FFB347" />
      <Shop position={[7.2, 0, -10]} wall="#FFD3E6" awning="#A98BFF" />
      <Shop position={[-5.6, 0, -5.5]} wall="#C9E9FF" awning="#FF7EB6" rotY={PI / 2} />
      <Shop position={[-5.6, 0, -2.4]} w={2.2} wall="#FFF1B8" awning="#5FD6A8" rotY={PI / 2} />

      <Lamp position={[MARK[0] - 1.1, 0, -6]} />
      <Lamp position={[MARK[0] + 1.1, 0, -6]} />
      <Lamp position={[MARK[0] - 1.1, 0, -2.5]} />
      <SakuraTree position={[-3.4, 0, -4.2]} />
      <SakuraTree position={[-3.2, 0, -8]} />
      <SakuraTree position={[6.4, 0, -3]} />
      <SakuraTree position={[3.8, 0, -6.6]} />
    </group>
  )
}

/* ---------------- DOM label anchors ---------------- */

/** DOM elements (owned by the window) keyed by anchor id; the scene moves them every frame. */
export type AnchorEls = Record<string, HTMLElement | null>
type AnchorObjs = Map<string, THREE.Object3D>

const anchorRef = (objs: AnchorObjs, id: string) => (o: THREE.Object3D | null) => {
  if (o) objs.set(id, o)
  else objs.delete(id)
}

function AnchorSync({ objs, els }: { objs: AnchorObjs; els: RefObject<AnchorEls> }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const [id, obj] of objs) {
      const el = els.current?.[id]
      if (!el) continue
      obj.getWorldPosition(v).project(camera)
      const x = ((v.x + 1) / 2) * size.width
      const y = ((1 - v.y) / 2) * size.height
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
      el.style.visibility = v.z > 1 ? 'hidden' : 'visible'
    }
  })
  return null
}

/* ---------------- camera director ---------------- */

export type Shot = { kind: 'wide' } | { kind: 'intro' } | { kind: 'follow' } | { kind: 'model' } | { kind: 'judge'; index: number } | { kind: 'finale' }

/** Live positions the director needs (updated every frame by the model). */
type Shared = { model: THREE.Vector3 }

/** Moves the camera smoothly between shots, like a TV crew. */
function Director({ shot, shared }: { shot: Shot; shared: Shared }) {
  const { camera, size } = useThree()
  const pos = useMemo(() => new THREE.Vector3(1.5, 4, 12), [])
  const look = useMemo(() => new THREE.Vector3(1.5, 1, -0.5), [])
  const wantPos = useMemo(() => new THREE.Vector3(), [])
  const wantLook = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = clock.elapsedTime
    const aspect = size.width / size.height
    const back = Math.max(1, 1.15 / aspect) // portrait screens: step back so everyone fits
    const m = shared.model
    switch (shot.kind) {
      case 'intro':
        wantPos.set(MARK[0] + 0.4, 3.4, 5.5 * back)
        wantLook.set(MARK[0], 0.9, -6)
        break
      case 'follow':
        wantPos.set(m.x + 0.9, 1.9, m.z + 5.2 * back)
        wantLook.set(m.x, 1.05, m.z)
        break
      case 'model':
        wantPos.set(MARK[0] + 0.8, 1.6, MARK[2] + 4.3 * back)
        wantLook.set(MARK[0], 1.1, MARK[2])
        break
      case 'judge': {
        const jx = JUDGE_X[shot.index]
        wantPos.set(jx - 1.0, 1.7, JUDGE_Z + 3.7 * back)
        wantLook.set(jx - 0.15, 1.15, JUDGE_Z)
        break
      }
      case 'finale': {
        // swing gently in a front arc (a full circle would fly through the judges)
        const a = -0.15 + Math.sin(t * 0.45) * 0.55
        const r = 4.6 * back
        wantPos.set(MARK[0] + Math.sin(a) * r, 1.9, MARK[2] + Math.cos(a) * r)
        wantLook.set(MARK[0], 1.2, MARK[2])
        break
      }
      default: {
        // Fit Mai Chi (x -1.4) and the whole judges' table (to x 4.65) across the screen.
        // Tall phone screens get a higher, downward view so the street fills the height.
        const portrait = aspect < 0.85
        const dist = portrait ? 9.6 / (0.73 * aspect) : Math.max(7.4, 8.4 / (0.73 * aspect))
        const sway = portrait ? 0.15 : 0.35
        wantPos.set(1.6 + Math.sin(t * 0.25) * sway, portrait ? 1.2 + dist * 0.42 : 1.5 + dist * 0.09, portrait ? dist * 0.92 : dist)
        wantLook.set(1.6, portrait ? 0.2 : 1.05, portrait ? -1.5 : -0.5)
      }
    }
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * (shot.kind === 'follow' ? 9 : 2.8))
    pos.lerp(wantPos, k)
    look.lerp(wantLook, k)
    camera.position.copy(pos)
    camera.lookAt(look)
  })
  return null
}

/* ---------------- sparkle props ---------------- */

/** A little gold crown that pops onto the queen's head. */
function Crown() {
  const g = useRef<THREE.Group>(null)
  const born = useRef(-1)
  useFrame(({ clock }) => {
    if (!g.current) return
    if (born.current < 0) born.current = clock.elapsedTime
    const p = Math.min(1, (clock.elapsedTime - born.current) / 0.6)
    const pop = reducedMotion ? 1 : 1 + Math.sin(p * PI) * 0.4
    g.current.scale.setScalar(p * pop)
    g.current.rotation.y = clock.elapsedTime * 0.8
    g.current.position.y = Math.sin(clock.elapsedTime * 2) * 0.03
  })
  return (
    <group ref={g}>
      <mesh>
        <cylinderGeometry args={[0.26, 0.24, 0.12, 24, 1, true]} />
        <meshToonMaterial color="#FFD84D" side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * PI * 2
        return (
          <group key={i} position={[Math.sin(a) * 0.24, 0.12, Math.cos(a) * 0.24]}>
            <mesh>
              <coneGeometry args={[0.06, 0.16, 8]} />
              <meshToonMaterial color="#FFD84D" />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.03, 8, 6]} />
              <meshToonMaterial color={i % 2 ? '#FF7EB6' : '#8EEBC8'} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

/** Soft spotlight beam over the model. */
function Spotlight({ on }: { on: boolean }) {
  const m = useRef<THREE.MeshBasicMaterial>(null)
  useFrame((_, dt) => {
    if (m.current) m.current.opacity += ((on ? 0.07 : 0) - m.current.opacity) * Math.min(1, dt * 4)
  })
  return (
    <mesh position={[MARK[0], 2.6, MARK[2]]}>
      <coneGeometry args={[1.05, 5.2, 32, 1, true]} />
      <meshBasicMaterial ref={m} color="#FFF3B8" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
    </mesh>
  )
}

const CONFETTI_COLORS = ['#FF7EB6', '#A98BFF', '#8EEBC8', '#FFD84D', '#FF9EC7', '#8EC5F2']

/** Confetti shower around the model for the finale. */
function Confetti({ on, count = 150 }: { on: boolean; count?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const bits = useMemo(() => {
    const rand = seededRandom(7)
    return Array.from({ length: count }, () => ({
      x: MARK[0] + (rand() - 0.5) * 5,
      y: 3 + rand() * 4,
      z: MARK[2] + (rand() - 0.5) * 4,
      speed: 0.8 + rand() * 0.9,
      spin: 2 + rand() * 5,
      phase: rand() * PI * 2,
    }))
  }, [count])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    const m = mesh.current
    if (!m) return
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) m.setColorAt(i, c.set(CONFETTI_COLORS[i % CONFETTI_COLORS.length]))
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [count])
  useEffect(() => {
    if (on) bits.forEach((b) => (b.y = 3 + Math.random() * 4)) // restart the shower
  }, [on, bits])
  useFrame(({ clock }, dt) => {
    const m = mesh.current
    if (!m) return
    m.visible = on
    if (!on) return
    const t = clock.elapsedTime
    bits.forEach((b, i) => {
      b.y -= b.speed * Math.min(dt, 0.05)
      if (b.y < 0) b.y = 3.5 + Math.random() * 2
      dummy.position.set(b.x + Math.sin(t * 1.5 + b.phase) * 0.25, b.y, b.z)
      dummy.rotation.set(t * b.spin, t * b.spin * 0.6, b.phase)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} visible={false}>
      <planeGeometry args={[0.07, 0.11]} />
      <meshBasicMaterial side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

/* ---------------- model + judges ---------------- */

interface ModelProps {
  me: Me
  worn: ClothingItem[]
  phase: ShowPhase
  phaseStart: number
  twirlKey: number
  hopKey: number
  talking: boolean
  crown: boolean
  objs: AnchorObjs
  shared: Shared
}

function Model({ me, worn, phase, phaseStart, twirlKey, hopKey, talking, crown, objs, shared }: ModelProps) {
  const group = useRef<THREE.Group>(null)
  useFrame(() => {
    const g = group.current
    if (!g) return
    if (phase === 'intro') {
      g.position.set(MARK[0], 0, START_Z) // waiting at the far end of the street
      g.rotation.set(0, 0, 0)
    } else if (phase === 'walk' && !reducedMotion) {
      const p = Math.min(1, (performance.now() - phaseStart) / WALK_MS)
      const ease = 1 - (1 - p) ** 2
      g.position.set(MARK[0], Math.abs(Math.sin(p * PI * 12)) * 0.09, START_Z + (MARK[2] - START_Z) * ease)
      g.rotation.set(0, Math.sin(p * PI * 6) * 0.12, Math.sin(p * PI * 12) * 0.06) // catwalk sway
    } else {
      g.position.set(MARK[0], 0, MARK[2])
      g.rotation.set(0, 0.25, 0) // turned a little toward the judges
    }
    shared.model.copy(g.position)
  })
  return (
    <group ref={group}>
      <Doll me={me} worn={worn} hopKey={hopKey} twirlKey={twirlKey} talking={talking} reducedMotion={reducedMotion} />
      {crown && (
        <group position={[0, 2.2, -0.02]}>
          <Crown />
        </group>
      )}
      <object3D ref={anchorRef(objs, 'model')} position={[0, crown ? 2.55 : 2.25, 0]} />
    </group>
  )
}

function JudgesTable({ hops, talking, objs }: { hops: number[]; talking: SpeakerId | null; objs: AnchorObjs }) {
  return (
    <group>
      {/* the judges' table, skirted in pastel */}
      <RoundedBox args={[5.1, 0.1, 0.75]} radius={0.04} position={[2.65, 0.56, 0.75]}>
        <meshToonMaterial color="#FFF8FD" />
      </RoundedBox>
      <mesh position={[2.65, 0.27, 1.08]}>
        <boxGeometry args={[5.0, 0.54, 0.06]} />
        <meshToonMaterial color="#FFB0D0" />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[0.35 + i * 0.51, 0.5, 1.12]}>
          <sphereGeometry args={[0.1, 12, 8, 0, PI * 2, 0, PI / 2]} />
          <meshToonMaterial color="#FFFFFF" side={THREE.DoubleSide} />
        </mesh>
      ))}

      {JUDGES.map((j, i) => {
        const hop = hops[i] ?? 0
        const isTalking = talking === j.id
        return (
          <group key={j.id} position={[JUDGE_X[i], 0, JUDGE_Z]} rotation={[0, -0.35, 0]} scale={0.82}>
            {j.id === 'bop' ? (
              <Bunny hopKey={hop} talking={isTalking} />
            ) : (
              <Doll
                me={DOLL_JUDGES[j.id].me}
                worn={DOLL_JUDGES[j.id].worn}
                hopKey={hop}
                talking={isTalking}
                reducedMotion={reducedMotion}
                lashes={DOLL_JUDGES[j.id].lashes}
                glasses={DOLL_JUDGES[j.id].glasses}
                clip={false}
              />
            )}
            <object3D ref={anchorRef(objs, j.id)} position={[0, j.id === 'bop' ? 2.15 : 2.25, 0]} />
          </group>
        )
      })}
    </group>
  )
}

interface Props {
  me: Me
  worn: ClothingItem[]
  phase: ShowPhase
  phaseStart: number
  shot: Shot
  twirlKey: number
  modelHop: number
  /** Bump an entry to make that judge hop. */
  hops: number[]
  talking: SpeakerId | null
  crown: boolean
  anchors: RefObject<AnchorEls>
  /** Animate nonstop (window focused or show running); otherwise redraw only on change. */
  active: boolean
}

export default function RunwayScene(props: Props) {
  const objs = useMemo<AnchorObjs>(() => new Map(), [])
  const shared = useMemo<Shared>(() => ({ model: new THREE.Vector3(...MARK) }), [])
  const spot = props.phase === 'pose' || props.phase === 'result'
  return (
    <Canvas frameloop={props.active ? 'always' : 'demand'} dpr={[1, 1.75]} camera={{ fov: 40, position: [1.5, 4, 12] }} gl={{ antialias: true, alpha: true }}>
      <fog attach="fog" args={['#F6E6F7', 17, 34]} />
      <hemisphereLight args={['#FFF7FC', '#C9BCF5', 1.35]} />
      <directionalLight position={[3, 6, 5]} intensity={1.7} />
      <Director shot={props.shot} shared={shared} />
      <Street />
      <Petals />
      <Spotlight on={spot} />
      <Confetti on={props.phase === 'result'} />
      <Model
        me={props.me}
        worn={props.worn}
        phase={props.phase}
        phaseStart={props.phaseStart}
        twirlKey={props.twirlKey}
        hopKey={props.modelHop}
        talking={props.talking === 'model'}
        crown={props.crown}
        objs={objs}
        shared={shared}
      />
      <JudgesTable hops={props.hops} talking={props.talking} objs={objs} />
      <AnchorSync objs={objs} els={props.anchors} />
    </Canvas>
  )
}
