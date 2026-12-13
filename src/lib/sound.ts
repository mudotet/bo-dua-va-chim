/**
 * Tiny ASMR sound kit, synthesized with Web Audio (no audio files).
 * The context is created lazily on the first user gesture (the boot screen click).
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let volume = 0.6
let muted = false

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    const warm = ctx.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 6500
    warm.Q.value = 0.4
    master.connect(warm).connect(ctx.destination)
    applyGain()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return { ctx, out: master! }
}

function applyGain() {
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : volume * 0.5, ctx.currentTime, 0.02)
}

export function setSound(opts: { volume?: number; muted?: boolean }) {
  if (opts.volume !== undefined) volume = opts.volume
  if (opts.muted !== undefined) muted = opts.muted
  applyGain()
}

/** Call from a click handler to unlock audio on browsers that require a gesture. */
export function unlockAudio() {
  audio()
}

function tone(freq: number, opts: { type?: OscillatorType; dur?: number; gain?: number; at?: number; slideTo?: number } = {}) {
  const a = audio()
  if (!a || muted) return
  const { type = 'sine', dur = 0.15, gain = 0.4, at = 0 } = opts
  const wobble = 1 + (Math.random() - 0.5) * 0.05
  freq *= wobble
  const slideTo = opts.slideTo ? opts.slideTo * wobble : undefined
  const t = a.ctx.currentTime + at
  const osc = a.ctx.createOscillator()
  const g = a.ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(a.out)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

let noiseBuffer: AudioBuffer | null = null
function noise(opts: { dur?: number; gain?: number; at?: number; from?: number; to?: number; q?: number } = {}) {
  const a = audio()
  if (!a || muted) return
  const { dur = 0.25, gain = 0.3, at = 0, from = 800, to = 2400, q = 0.8 } = opts
  if (!noiseBuffer) {
    noiseBuffer = a.ctx.createBuffer(1, a.ctx.sampleRate, a.ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const t = a.ctx.currentTime + at
  const src = a.ctx.createBufferSource()
  src.buffer = noiseBuffer
  const filter = a.ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = a.ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter).connect(g).connect(a.out)
  src.start(t)
  src.stop(t + dur + 0.05)
}

const TWINKLE = [1568, 1760, 2093, 2349, 2637, 3136] // pentatonic sparkle notes
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

export const sfx = {
  /** Fairy-dust twinkle: three random high pentatonic notes. */
  sparkle: () => [0, 0.06, 0.13].forEach((at) => tone(pick(TWINKLE), { type: 'triangle', dur: 0.28, gain: 0.09, at })),
  /** Putting a garment on: soft fabric swoosh + a little twinkle. */
  dress: () => {
    noise({ dur: 0.3, from: 500, to: 2600, gain: 0.3 })
    ;[0.14, 0.2, 0.27].forEach((at) => tone(pick(TWINKLE), { type: 'triangle', dur: 0.25, gain: 0.07, at }))
  },
  /** Soft little footstep (alternate `left` for a two-tone walk). */
  step: (left: boolean) => {
    noise({ dur: 0.07, from: left ? 380 : 460, to: left ? 700 : 820, gain: 0.16, q: 2 })
    tone(left ? 210 : 240, { dur: 0.06, gain: 0.08 })
  },
  /** Score card flipping up. */
  cardUp: () => {
    noise({ dur: 0.12, from: 900, to: 3800, gain: 0.18 })
    tone(420, { slideTo: 980, dur: 0.12, gain: 0.18, at: 0.05 })
  },
  /** Ding whose pitch rises with the score (1-10). */
  scoreDing: (score: number) => {
    const base = 392 * 2 ** (Math.round(score) / 12)
    tone(base, { type: 'triangle', dur: 0.4, gain: 0.22 })
    tone(base * 1.5, { type: 'triangle', dur: 0.35, gain: 0.12, at: 0.08 })
  },
  /** "Aww" heart sound for Phễu. */
  heart: () => {
    tone(659, { slideTo: 880, dur: 0.22, gain: 0.2 })
    tone(988, { slideTo: 1319, dur: 0.35, gain: 0.18, at: 0.16 })
    ;[0.3, 0.38, 0.47].forEach((at) => tone(pick(TWINKLE), { type: 'triangle', dur: 0.25, gain: 0.08, at }))
  },
  /** Soft little applause made of tiny noise claps. */
  applause: (ms = 1600) => {
    for (let i = 0; i < 34; i++) {
      const at = (Math.random() * ms) / 1000
      noise({ dur: 0.04 + Math.random() * 0.03, from: 1200, to: 2600, gain: 0.05 + Math.random() * 0.08, at, q: 1.4 })
    }
  },
  /** Cute victory fanfare. */
  fanfare: () => {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.3, gain: 0.2, at: i * 0.1 }))
    tone(1319, { type: 'triangle', dur: 0.7, gain: 0.2, at: 0.42 })
    tone(659, { type: 'sine', dur: 0.8, gain: 0.12, at: 0.42 })
  },
  /** Sún's little "mew-ow". */
  meow: () => {
    const p = 0.9 + Math.random() * 0.25
    tone(640 * p, { type: 'triangle', slideTo: 980 * p, dur: 0.13, gain: 0.16 })
    tone(980 * p, { type: 'triangle', slideTo: 560 * p, dur: 0.28, gain: 0.15, at: 0.12 })
    tone(1960 * p, { type: 'sine', slideTo: 1120 * p, dur: 0.26, gain: 0.03, at: 0.12 })
  },
  /** Soft rumbly purr (about a second). */
  purr: () => {
    for (let i = 0; i < 22; i++) noise({ dur: 0.035, from: 90, to: 160, gain: 0.07 + 0.05 * Math.sin((i / 22) * Math.PI), q: 1.5, at: i * 0.045 })
  },
  /** Animal Crossing–style babble blip for one syllable, at a character's voice pitch. */
  blip: (pitch: number) => tone(pitch * (0.9 + Math.random() * 0.25), { type: 'triangle', dur: 0.055, gain: 0.07 }),
  /** Turntable ratchet click; faster spins sound brighter. */
  ratchet: (speed: number) => tone(900 + Math.min(1400, speed * 160), { type: 'sine', dur: 0.025, gain: 0.05 }),
  /** Camera shutter for the paparazzi flashes. */
  shutter: () => {
    noise({ dur: 0.05, from: 3000, to: 6000, gain: 0.14, q: 2 })
    tone(2600, { type: 'square', dur: 0.015, gain: 0.03, at: 0.045 })
    noise({ dur: 0.04, from: 4000, to: 2500, gain: 0.1, q: 2, at: 0.06 })
  },
  /** Soft drumroll that swells for `ms`. */
  drumroll: (ms = 800) => {
    const n = Math.round(ms / 38)
    for (let i = 0; i < n; i++) noise({ dur: 0.05, from: 180, to: 320, gain: 0.05 + (i / n) * 0.12, q: 1.2, at: (i * ms) / 1000 / n })
  },
  /** Soft camera whoosh between shots. */
  whoosh: () => noise({ dur: 0.45, from: 300, to: 1400, gain: 0.12, q: 0.6 }),
  /** Little "oh no" for low scores. */
  wobble: () => tone(440, { slideTo: 300, dur: 0.3, gain: 0.15, type: 'triangle' }),
  /** Crown sparkle for the queen. */
  crown: () => [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.12, at: i * 0.07 })),
  /** Giggly chirps when you tap the doll. */
  giggle: () => [0, 0.08, 0.16, 0.25].forEach((at, i) => tone(720 + i * 90, { slideTo: 1100 + i * 120, dur: 0.07, gain: 0.16, at })),
  /** Soft bubble pop for taps. */
  pop: () => tone(520, { slideTo: 980, dur: 0.09, gain: 0.35 }),
  /** Fabric swoosh when a garment goes on. */
  swoosh: () => noise({ dur: 0.32, from: 500, to: 3200, gain: 0.35 }),
  /** Fabric swoosh in reverse, for taking something off. */
  unswoosh: () => noise({ dur: 0.26, from: 2800, to: 450, gain: 0.25 }),
  /** Plasticky hanger click. */
  hanger: () => {
    tone(2400, { type: 'triangle', dur: 0.04, gain: 0.25 })
    tone(1600, { type: 'triangle', dur: 0.05, gain: 0.18, at: 0.035 })
  },
  /** Slot-machine reel ticks over ~1s. */
  reels: (ms = 1000) => {
    const ticks = Math.round(ms / 55)
    for (let i = 0; i < ticks; i++) tone(1200 + (i % 3) * 140, { type: 'square', dur: 0.025, gain: 0.07, at: (i * ms) / 1000 / ticks })
  },
  /** Happy chime (saved / ding). */
  chime: () => [784, 988, 1319].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.35, gain: 0.22, at: i * 0.07 })),
  /** Gentle "nope" for empty results. */
  boop: () => tone(330, { slideTo: 220, dur: 0.18, gain: 0.25 }),
  /** Startup jingle for the boot screen. */
  boot: () => {
    const notes = [523, 659, 784, 1047, 988, 1319]
    notes.forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.18, at: i * 0.11 }))
    notes.slice(0, 3).forEach((f, i) => tone(f / 2, { type: 'sine', dur: 0.8, gain: 0.12, at: i * 0.22 }))
  },
  /** Tiny tick for loading lines. */
  tick: () => tone(1800, { type: 'sine', dur: 0.03, gain: 0.08 }),
}
