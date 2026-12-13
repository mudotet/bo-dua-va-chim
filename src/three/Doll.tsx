import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { shade } from '../lib/shade'
import type { Build, ClothingItem, Kind, Me } from '../types'

const INK = '#3B2560'
const PI = Math.PI

/** Shared toon gradient: 3 soft bands, the cute "cel" look. */
const ramp = (() => {
  const tex = new THREE.DataTexture(new Uint8Array([175, 225, 255]), 3, 1, THREE.RedFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
})()

function Mat({ color, side }: { color: string; side?: THREE.Side }) {
  return <meshToonMaterial color={color} gradientMap={ramp} side={side} />
}

const BUILD: Record<Build, { w: number; h: number }> = {
  slim: { w: 0.9, h: 0.92 },
  regular: { w: 1, h: 1 },
  curvy: { w: 1.04, h: 1.18 },
}

// Skeleton landmarks (world units, ground at y = 0).
const TORSO_BOTTOM = 0.63
const TORSO_TOP = 1.13
const HEAD_Y = 1.62
const HEAD_R = 0.5

interface Body {
  w: number
  h: number
  /** Torso radius at height y. */
  rAt: (y: number) => number
  shoulderX: number
  hipX: number
}

function makeBody(build: Build): Body {
  const { w, h } = BUILD[build]
  const rTop = 0.24 * w
  const rBot = 0.27 * h
  const rAt = (y: number) => rBot + (rTop - rBot) * THREE.MathUtils.clamp((y - TORSO_BOTTOM) / (TORSO_TOP - TORSO_BOTTOM), 0, 1)
  return { w, h, rAt, shoulderX: rTop + 0.05, hipX: 0.12 * h }
}

/** A tapered shell hugging the torso between y0 and y1. */
function TorsoShell({ body, y0, y1, pad, color, gap = 0 }: { body: Body; y0: number; y1: number; pad: number; color: string; gap?: number }) {
  return (
    <mesh position={[0, (y0 + y1) / 2, 0]}>
      <cylinderGeometry args={[body.rAt(y1) + pad, body.rAt(y0) + pad, y1 - y0, 28, 1, false, gap, PI * 2 - gap * 2]} />
      <Mat color={color} side={gap ? THREE.DoubleSide : THREE.FrontSide} />
    </mesh>
  )
}

/** Renders children once for each arm, inside the arm's local space (shoulder at origin, arm hanging along -y). */
function Arms({ body, children }: { body: Body; children: (side: 1 | -1) => ReactNode }) {
  return (
    <>
      {([1, -1] as const).map((s) => (
        <group key={s} position={[s * body.shoulderX, 1.07, 0]} rotation={[0, 0, s * 0.16]}>
          {children(s)}
        </group>
      ))}
    </>
  )
}

/** Same idea for legs: hip at origin, leg hanging along -y, foot near y = -0.56. */
function Legs({ body, children }: { body: Body; children: (side: 1 | -1) => ReactNode }) {
  return (
    <>
      {([1, -1] as const).map((s) => (
        <group key={s} position={[s * body.hipX, 0.62, 0]}>
          {children(s)}
        </group>
      ))}
    </>
  )
}

interface Look {
  lashes: boolean
  clip: boolean
  glasses: boolean
}

function BaseBody({
  me,
  body,
  blinkRef,
  mouthRef,
  showClip,
  look,
}: {
  me: Me
  body: Body
  blinkRef: RefObject<THREE.Group | null>
  mouthRef: RefObject<THREE.Group | null>
  showClip: boolean
  look: Look
}) {
  const skin = me.skin
  const blush = '#FF86B4'
  return (
    <group>
      {/* torso + neck */}
      <TorsoShell body={body} y0={TORSO_BOTTOM} y1={TORSO_TOP} pad={0} color={skin} />
      <mesh position={[0, 1.17, 0]}>
        <cylinderGeometry args={[0.08, 0.09, 0.14, 12]} />
        <Mat color={skin} />
      </mesh>
      {/* simple underwear so the doll is never bare */}
      <TorsoShell body={body} y0={0.6} y1={0.72} pad={0.008} color="#FFFFFF" />
      <TorsoShell body={body} y0={0.95} y1={1.08} pad={0.008} color="#FFFFFF" />

      <Arms body={body}>
        {() => (
          <>
            <mesh position={[0, -0.22, 0]}>
              <capsuleGeometry args={[0.075, 0.32, 6, 14]} />
              <Mat color={skin} />
            </mesh>
            <mesh position={[0, -0.47, 0]}>
              <sphereGeometry args={[0.088, 16, 12]} />
              <Mat color={skin} />
            </mesh>
          </>
        )}
      </Arms>

      <Legs body={body}>
        {() => (
          <>
            <mesh position={[0, -0.24, 0]}>
              <capsuleGeometry args={[0.1, 0.36, 6, 14]} />
              <Mat color={skin} />
            </mesh>
            <mesh position={[0, -0.55, 0.04]} scale={[1, 0.7, 1.5]}>
              <sphereGeometry args={[0.1, 16, 12]} />
              <Mat color={skin} />
            </mesh>
          </>
        )}
      </Legs>

      {/* head */}
      <group position={[0, HEAD_Y, 0]}>
        <mesh>
          <sphereGeometry args={[HEAD_R, 40, 32]} />
          <Mat color={skin} />
        </mesh>
        {/* ears */}
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * 0.49, -0.04, 0]} scale={[0.6, 1, 0.8]}>
            <sphereGeometry args={[0.08, 12, 10]} />
            <Mat color={skin} />
          </mesh>
        ))}
        {/* eyes (blink by scaling this group) */}
        <group ref={blinkRef} position={[0, -0.04, 0]}>
          {[1, -1].map((s) => (
            <group key={s} position={[s * 0.17, 0, 0.452]}>
              <mesh scale={[1, 1.32, 0.5]}>
                <sphereGeometry args={[0.079, 18, 14]} />
                <meshBasicMaterial color={INK} />
              </mesh>
              {/* big + small shine = sparkly eyes */}
              <mesh position={[0.026, 0.042, 0.04]}>
                <sphereGeometry args={[0.027, 10, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[-0.024, -0.036, 0.04]}>
                <sphereGeometry args={[0.012, 8, 6]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              {/* eyelashes flicking outward */}
              {look.lashes && [
                [0.075, 0.085, 0.55],
                [0.092, 0.05, 0.18],
              ].map(([x, y, r], i) => (
                <mesh key={i} position={[s * x, y, 0.01]} rotation={[0, 0, s * r]}>
                  <boxGeometry args={[0.055, 0.014, 0.014]} />
                  <meshBasicMaterial color={INK} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
        {look.glasses && (
          <group position={[0, -0.04, 0.47]}>
            {[1, -1].map((s) => (
              <mesh key={s} position={[s * 0.17, 0, 0]}>
                <torusGeometry args={[0.105, 0.014, 8, 24]} />
                <meshBasicMaterial color={INK} />
              </mesh>
            ))}
            <mesh position={[0, 0.02, 0.02]}>
              <boxGeometry args={[0.13, 0.016, 0.016]} />
              <meshBasicMaterial color={INK} />
            </mesh>
          </group>
        )}
        {/* blush */}
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * 0.29, -0.13, 0.385]} rotation={[0, s * 0.64, 0]} scale={[1, 0.6, 0.25]}>
            <sphereGeometry args={[0.078, 14, 10]} />
            <meshBasicMaterial color={blush} transparent opacity={0.85} />
          </mesh>
        ))}
        {/* mouth: [0] smile, [1] open "talking" mouth (toggled in Doll's frame loop) */}
        <group ref={mouthRef} position={[0, -0.16, 0.468]}>
          <mesh rotation={[0, 0, PI]}>
            <torusGeometry args={[0.04, 0.011, 8, 16, PI]} />
            <meshBasicMaterial color={INK} />
          </mesh>
          <mesh visible={false} position={[0, -0.01, -0.004]} scale={[1, 1, 0.4]}>
            <sphereGeometry args={[0.04, 14, 10]} />
            <meshBasicMaterial color="#B8326A" />
          </mesh>
        </group>
        <Hair me={me} />
        {showClip && look.clip && (
          <group position={[0.27, 0.36, 0.33]} rotation={[0.2, 0.5, -0.45]}>
            <BowShape color="#FF7EB6" />
          </group>
        )}
      </group>
    </group>
  )
}

/** A little ribbon bow: two puffy loops, a knot and two tails. */
function BowShape({ color }: { color: string }) {
  const d = shade(color, -0.2)
  return (
    <group>
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * 0.085, 0, 0]} rotation={[0, 0, -s * 0.35]} scale={[1, 0.72, 0.5]}>
          <sphereGeometry args={[0.09, 16, 12]} />
          <Mat color={color} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`t${s}`} position={[s * 0.04, -0.085, -0.005]} rotation={[0, 0, s * 0.35]}>
          <boxGeometry args={[0.04, 0.1, 0.02]} />
          <Mat color={d} />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[0.042, 12, 10]} />
        <Mat color={d} />
      </mesh>
    </group>
  )
}

function Hair({ me }: { me: Me }) {
  const c = me.hairColor
  const backReach = { bob: 2.05, buns: 1.75, pony: 1.7, short: 1.6 }[me.hairStyle]
  return (
    <group>
      {/* top cap */}
      <mesh rotation={[-0.12, 0, 0]}>
        <sphereGeometry args={[HEAD_R + 0.03, 40, 24, 0, PI * 2, 0, 1.25]} />
        <Mat color={c} side={THREE.DoubleSide} />
      </mesh>
      {/* back of the head */}
      <mesh>
        <sphereGeometry args={[HEAD_R + 0.035, 40, 24, PI, PI, 0, backReach]} />
        <Mat color={c} side={THREE.DoubleSide} />
      </mesh>
      {/* bangs */}
      {[-0.2, 0, 0.2].map((x, i) => (
        <mesh key={i} position={[x, 0.16, 0.44 - Math.abs(x) * 0.25]} rotation={[0.5, x * 1.4, 0]} scale={[1, 0.55, 0.45]}>
          <sphereGeometry args={[0.15, 16, 12]} />
          <Mat color={c} />
        </mesh>
      ))}
      {me.hairStyle === 'bob' &&
        [1, -1].map((s) => (
          <mesh key={s} position={[s * 0.42, -0.16, 0.08]} scale={[0.55, 1, 0.9]}>
            <sphereGeometry args={[0.2, 16, 12]} />
            <Mat color={c} />
          </mesh>
        ))}
      {me.hairStyle === 'buns' &&
        [1, -1].map((s) => (
          <group key={s} position={[s * 0.33, 0.38, -0.06]}>
            <mesh>
              <sphereGeometry args={[0.17, 20, 16]} />
              <Mat color={c} />
            </mesh>
            <mesh position={[0, -0.12, 0]} rotation={[PI / 2, 0, 0]}>
              <torusGeometry args={[0.1, 0.03, 8, 20]} />
              <Mat color="#FF7EB6" />
            </mesh>
          </group>
        ))}
      {me.hairStyle === 'pony' && (
        <group position={[0, 0.12, -0.52]} rotation={[0.35, 0, 0]}>
          <mesh rotation={[PI / 2, 0, 0]}>
            <torusGeometry args={[0.07, 0.03, 8, 16]} />
            <Mat color="#8EEBC8" />
          </mesh>
          <mesh position={[0, -0.28, -0.04]}>
            <capsuleGeometry args={[0.11, 0.38, 6, 14]} />
            <Mat color={c} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/* ---------------- garments ---------------- */

function Top({ kind, color, body }: { kind: Kind; color: string; body: Body }) {
  const d = shade(color, -0.18)
  const shell = <TorsoShell body={body} y0={0.71} y1={1.16} pad={0.045} color={color} />
  const shortSleeve = (
    <Arms body={body}>
      {() => (
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[0.105, 0.1, 0.2, 16]} />
          <Mat color={color} />
        </mesh>
      )}
    </Arms>
  )
  const longSleeve = (
    <Arms body={body}>
      {() => (
        <>
          <mesh position={[0, -0.19, 0]}>
            <cylinderGeometry args={[0.1, 0.092, 0.42, 16]} />
            <Mat color={color} />
          </mesh>
          <mesh position={[0, -0.39, 0]}>
            <cylinderGeometry args={[0.097, 0.097, 0.05, 16]} />
            <Mat color={d} />
          </mesh>
        </>
      )}
    </Arms>
  )
  switch (kind) {
    case 'tank':
      return <TorsoShell body={body} y0={0.71} y1={1.12} pad={0.045} color={color} />
    case 'tee':
      return (
        <>
          {shell}
          {shortSleeve}
        </>
      )
    case 'sweater':
      return (
        <>
          {shell}
          <TorsoShell body={body} y0={0.7} y1={0.76} pad={0.06} color={d} />
          {longSleeve}
        </>
      )
    case 'hoodie':
      return (
        <>
          {shell}
          {longSleeve}
          <mesh position={[0, 1.2, -0.14]} rotation={[PI / 2 - 0.5, 0, 0]}>
            <torusGeometry args={[0.2, 0.08, 10, 24]} />
            <Mat color={d} />
          </mesh>
          <RoundedBox args={[0.3, 0.13, 0.05]} radius={0.02} position={[0, 0.84, body.rAt(0.84) + 0.06]}>
            <Mat color={d} />
          </RoundedBox>
          {[1, -1].map((s) => (
            <mesh key={s} position={[s * 0.06, 1.04, body.rAt(1.04) + 0.06]}>
              <cylinderGeometry args={[0.01, 0.01, 0.16, 6]} />
              <Mat color="#FFFFFF" />
            </mesh>
          ))}
        </>
      )
    case 'blouse':
      return (
        <>
          {shell}
          <Arms body={body}>
            {() => (
              <mesh position={[0, -0.04, 0]}>
                <sphereGeometry args={[0.135, 16, 12]} />
                <Mat color={color} />
              </mesh>
            )}
          </Arms>
          {[1, -1].map((s) => (
            <mesh key={s} position={[s * 0.07, 1.13, 0.17]} rotation={[0.9, 0, s * 0.5]} scale={[1, 0.35, 0.8]}>
              <sphereGeometry args={[0.09, 12, 10]} />
              <Mat color="#FFFFFF" />
            </mesh>
          ))}
        </>
      )
    default:
      return shell
  }
}

function Bottom({ kind, color, body }: { kind: Kind; color: string; body: Body }) {
  const d = shade(color, -0.2)
  const band = <TorsoShell body={body} y0={0.56} y1={0.76} pad={0.03} color={color} />
  const legs = (len: number, r: number) => (
    <Legs body={body}>
      {() => (
        <mesh position={[0, -len / 2 + 0.02, 0]}>
          <cylinderGeometry args={[r, r - 0.008, len, 16]} />
          <Mat color={color} />
        </mesh>
      )}
    </Legs>
  )
  switch (kind) {
    case 'jeans':
      return (
        <>
          {band}
          {legs(0.5, 0.122)}
          <TorsoShell body={body} y0={0.72} y1={0.76} pad={0.035} color={d} />
        </>
      )
    case 'cargo':
      return (
        <>
          {band}
          {legs(0.52, 0.13)}
          <Legs body={body}>
            {(s) => (
              <RoundedBox args={[0.05, 0.12, 0.1]} radius={0.015} position={[s * 0.13, -0.22, 0]}>
                <Mat color={d} />
              </RoundedBox>
            )}
          </Legs>
        </>
      )
    case 'shorts':
      return (
        <>
          {band}
          {legs(0.18, 0.128)}
        </>
      )
    case 'skirt':
      return (
        <>
          <TorsoShell body={body} y0={0.66} y1={0.76} pad={0.03} color={d} />
          <mesh position={[0, 0.53, 0]}>
            <cylinderGeometry args={[body.rAt(0.66) + 0.03, 0.42 * body.h, 0.26, 24, 1, true]} />
            <Mat color={color} side={THREE.DoubleSide} />
          </mesh>
        </>
      )
    default:
      return band
  }
}

function Outer({ kind, color, body }: { kind: Kind; color: string; body: Body }) {
  const d = shade(color, -0.18)
  const sleeves = (r: number) => (
    <Arms body={body}>
      {() => (
        <mesh position={[0, -0.19, 0]}>
          <cylinderGeometry args={[r, r - 0.01, 0.44, 16]} />
          <Mat color={color} />
        </mesh>
      )}
    </Arms>
  )
  if (kind === 'puffer') {
    return (
      <>
        {[0.68, 0.82, 0.96, 1.1].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[PI / 2, 0, 0]}>
            <torusGeometry args={[body.rAt(y) + 0.06, 0.075, 12, 28]} />
            <Mat color={color} />
          </mesh>
        ))}
        <TorsoShell body={body} y0={0.64} y1={1.16} pad={0.07} color={color} />
        <mesh position={[0, 1.18, 0]} rotation={[PI / 2, 0, 0]}>
          <torusGeometry args={[0.15, 0.06, 10, 24]} />
          <Mat color={d} />
        </mesh>
        <Arms body={body}>
          {() => (
            <mesh position={[0, -0.18, 0]}>
              <capsuleGeometry args={[0.125, 0.28, 6, 14]} />
              <Mat color={color} />
            </mesh>
          )}
        </Arms>
      </>
    )
  }
  const isJacket = kind === 'jacket'
  return (
    <>
      <TorsoShell body={body} y0={0.6} y1={1.17} pad={isJacket ? 0.08 : 0.065} color={color} gap={0.32} />
      {sleeves(isJacket ? 0.12 : 0.11)}
      {isJacket ? (
        <>
          {[1, -1].map((s) => (
            <mesh key={s} position={[s * 0.1, 1.1, body.rAt(1.1) + 0.07]} rotation={[0.3, 0, s * 0.6]}>
              <boxGeometry args={[0.07, 0.16, 0.02]} />
              <Mat color={d} />
            </mesh>
          ))}
          {[1, -1].map((s) => (
            <RoundedBox key={`p${s}`} args={[0.1, 0.08, 0.03]} radius={0.01} position={[s * 0.17, 0.86, body.rAt(0.86) + 0.05]} rotation={[0, s * 0.5, 0]}>
              <Mat color={d} />
            </RoundedBox>
          ))}
        </>
      ) : (
        [0.75, 0.88, 1.01].map((y) => (
          <mesh key={y} position={[0.1, y, body.rAt(y) + 0.045]}>
            <sphereGeometry args={[0.018, 8, 6]} />
            <Mat color="#FFFFFF" />
          </mesh>
        ))
      )}
    </>
  )
}

function Shoes({ kind, color, body }: { kind: Kind; color: string; body: Body }) {
  const d = shade(color, -0.25)
  return (
    <Legs body={body}>
      {() => {
        switch (kind) {
          case 'sneakers':
            return (
              <>
                <mesh position={[0, -0.52, 0.05]} scale={[1, 0.75, 1.45]}>
                  <sphereGeometry args={[0.125, 18, 14]} />
                  <Mat color={color} />
                </mesh>
                <RoundedBox args={[0.24, 0.07, 0.4]} radius={0.03} position={[0, -0.585, 0.05]}>
                  <Mat color="#FFFFFF" />
                </RoundedBox>
              </>
            )
          case 'boots':
            return (
              <>
                <mesh position={[0, -0.4, 0]}>
                  <cylinderGeometry args={[0.122, 0.13, 0.3, 16]} />
                  <Mat color={color} />
                </mesh>
                <mesh position={[0, -0.53, 0.05]} scale={[1, 0.75, 1.45]}>
                  <sphereGeometry args={[0.125, 18, 14]} />
                  <Mat color={color} />
                </mesh>
                <RoundedBox args={[0.24, 0.06, 0.38]} radius={0.02} position={[0, -0.59, 0.05]}>
                  <Mat color={d} />
                </RoundedBox>
              </>
            )
          case 'sandals':
            return (
              <>
                <RoundedBox args={[0.2, 0.04, 0.34]} radius={0.015} position={[0, -0.6, 0.05]}>
                  <Mat color={color} />
                </RoundedBox>
                {[-0.02, 0.1].map((z) => (
                  <mesh key={z} position={[0, -0.55, z]} rotation={[0, 0, 0]} scale={[1, 0.8, 0.5]}>
                    <torusGeometry args={[0.1, 0.018, 8, 20, PI]} />
                    <Mat color={d} />
                  </mesh>
                ))}
              </>
            )
          default: // maryjanes
            return (
              <>
                <mesh position={[0, -0.53, 0.05]} scale={[1, 0.7, 1.4]}>
                  <sphereGeometry args={[0.118, 18, 14]} />
                  <Mat color={color} />
                </mesh>
                <mesh position={[0, -0.5, 0.02]} rotation={[0, 0, 0]} scale={[1, 0.9, 0.6]}>
                  <torusGeometry args={[0.115, 0.014, 8, 20, PI]} />
                  <Mat color={d} />
                </mesh>
                <RoundedBox args={[0.22, 0.05, 0.36]} radius={0.02} position={[0, -0.59, 0.05]}>
                  <Mat color={d} />
                </RoundedBox>
              </>
            )
        }
      }}
    </Legs>
  )
}

function Accessory({ kind, color, body }: { kind: Kind; color: string; body: Body }) {
  const d = shade(color, -0.2)
  if (kind === 'bag') {
    return (
      <group>
        <RoundedBox args={[0.1, 0.2, 0.32]} radius={0.04} position={[body.shoulderX + 0.17, 0.74, 0.04]}>
          <Mat color={color} />
        </RoundedBox>
        <mesh position={[0.07, 0.98, 0]} rotation={[0, 0, 0.72]} scale={[1, 1.12, 0.62]}>
          <torusGeometry args={[0.4, 0.016, 8, 48]} />
          <Mat color={d} />
        </mesh>
      </group>
    )
  }
  return (
    <group position={[0, HEAD_Y, 0]}>
      {kind === 'cap' && (
        <group rotation={[-0.15, 0, 0]}>
          <mesh>
            <sphereGeometry args={[HEAD_R + 0.07, 36, 20, 0, PI * 2, 0, PI / 2]} />
            <Mat color={color} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.02, 0.5]} scale={[1, 1, 0.75]}>
            <cylinderGeometry args={[0.34, 0.34, 0.035, 28, 1, false, -PI / 2, PI]} />
            <Mat color={d} />
          </mesh>
          <mesh position={[0, HEAD_R + 0.07, 0]}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <Mat color={d} />
          </mesh>
        </group>
      )}
      {kind === 'beanie' && (
        <group rotation={[-0.12, 0, 0]}>
          <mesh>
            <sphereGeometry args={[HEAD_R + 0.08, 36, 20, 0, PI * 2, 0, 1.35]} />
            <Mat color={color} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[PI / 2, 0, 0]}>
            <torusGeometry args={[HEAD_R + 0.03, 0.075, 12, 36]} />
            <Mat color={d} />
          </mesh>
          <mesh position={[0, HEAD_R + 0.12, 0]}>
            <sphereGeometry args={[0.13, 16, 12]} />
            <Mat color="#FFFFFF" />
          </mesh>
        </group>
      )}
      {kind === 'bucket' && (
        <group position={[0, 0.06, 0]} rotation={[-0.1, 0, 0]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.38, 0.55, 0.36, 30]} />
            <Mat color={color} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.56, 0.8, 0.14, 30, 1, true]} />
            <Mat color={color} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.5, 0.53, 0.07, 30]} />
            <Mat color={d} />
          </mesh>
        </group>
      )}
      {kind === 'bow' && (
        <group position={[0, 0.5, -0.06]} rotation={[-0.3, 0, 0]} scale={2}>
          <BowShape color={color} />
        </group>
      )}
      {kind === 'sunglasses' && (
        <group position={[0, -0.04, 0.5]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[s * 0.17, 0, 0]} scale={[1, 0.85, 0.3]}>
              <sphereGeometry args={[0.115, 18, 14]} />
              <meshToonMaterial color={color} gradientMap={ramp} transparent opacity={0.92} />
            </mesh>
          ))}
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.12, 0.025, 0.02]} />
            <Mat color={d} />
          </mesh>
        </group>
      )}
    </group>
  )
}

function Garment({ item, body }: { item: ClothingItem; body: Body }) {
  const props = { kind: item.kind, color: item.color, body }
  switch (item.category) {
    case 'top':
      return <Top {...props} />
    case 'bottom':
      return <Bottom {...props} />
    case 'outer':
      return <Outer {...props} />
    case 'shoes':
      return <Shoes {...props} />
    case 'accessory':
      return <Accessory {...props} />
  }
}

interface DollProps {
  me: Me
  worn: ClothingItem[]
  hopKey: number
  reducedMotion: boolean
  /** Called with the screen point when the doll is tapped (not dragged). */
  onTap?: (x: number, y: number) => void
  /** Change this number to make the doll twirl. */
  twirlKey?: number
  /** Chatter: mouth flaps and head bobs. */
  talking?: boolean
  lashes?: boolean
  clip?: boolean
  glasses?: boolean
}

const HEADWEAR = new Set<Kind>(['cap', 'beanie', 'bucket', 'bow'])
const TWIRL_S = 0.9

export function Doll({ me, worn, hopKey, reducedMotion, onTap, twirlKey = 0, talking = false, lashes = true, clip = true, glasses = false }: DollProps) {
  const body = useMemo(() => makeBody(me.build), [me.build])
  const root = useRef<THREE.Group>(null)
  const blink = useRef<THREE.Group>(null)
  const mouth = useRef<THREE.Group>(null)
  const hopStart = useRef(-10)
  const nextBlink = useRef(2)
  const twirlStart = useRef(-10)
  const showClip = !worn.some((i) => HEADWEAR.has(i.kind))

  useEffect(() => {
    hopStart.current = performance.now() / 1000
  }, [hopKey])
  useEffect(() => {
    if (twirlKey) twirlStart.current = performance.now() / 1000
  }, [twirlKey])
  const look = useMemo(() => ({ lashes, clip, glasses }), [lashes, clip, glasses])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const g = root.current
    if (!g) return
    if (reducedMotion) {
      g.position.y = 0
      return
    }
    // talking: mouth flaps, head bobs
    const m = mouth.current
    if (m) {
      const [smile, open] = m.children
      smile.visible = !talking
      open.visible = talking
      if (talking) open.scale.y = 0.35 + Math.abs(Math.sin(t * 17)) * 0.9
    }
    g.rotation.x = talking ? Math.sin(t * 9) * 0.035 : 0
    // idle: gentle breathing sway
    g.rotation.z = Math.sin(t * 1.3) * 0.025
    let y = Math.sin(t * 2.6) * 0.01
    let squash = 1
    // hop when the outfit changes
    const since = performance.now() / 1000 - hopStart.current
    if (since < 0.45) {
      const p = since / 0.45
      y += Math.sin(p * PI) * 0.18
      squash = 1 + Math.sin(p * PI * 2) * 0.05
    }
    // happy twirl when tapped
    const tw = performance.now() / 1000 - twirlStart.current
    if (tw < TWIRL_S) {
      const p = tw / TWIRL_S
      g.rotation.y = (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2) * PI * 2
      y += Math.sin(p * PI) * 0.22
    } else g.rotation.y = 0
    g.position.y = y
    g.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))
    // blink
    if (blink.current) {
      if (t > nextBlink.current) nextBlink.current = t + 2.5 + Math.random() * 2.5
      const b = nextBlink.current - t
      blink.current.scale.y = b > 0.12 ? 1 : 0.15
    }
  })

  return (
    <group
      ref={root}
      onClick={(e) => {
        if (e.delta > 6) return // that was a drag to spin the camera
        e.stopPropagation()
        twirlStart.current = performance.now() / 1000
        onTap?.(e.nativeEvent.clientX, e.nativeEvent.clientY)
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <BaseBody me={me} body={body} blinkRef={blink} mouthRef={mouth} showClip={showClip} look={look} />
      {worn.map((item) => (
        <Garment key={item.id} item={item} body={body} />
      ))}
    </group>
  )
}
