import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { burstEl } from '../components/burst'
import { APP_NAME } from '../brand'
import { JUDGES, MODEL_VOICE, isQueen, judgeOutfit, type Emote, type JudgeId, type SpeakerId, type Verdict } from '../lib/judges'
import { sfx } from '../lib/sound'
import { useStore } from '../store'
import { loadRunway } from '../three/loadScene'
import type { AnchorEls, Shot, ShowPhase } from '../three/RunwayScene'
import { CATEGORIES, OCCASIONS, OCCASION_LABEL, WEATHERS, WEATHER_LABEL, type ClothingItem } from '../types'

const RunwayScene = lazy(loadRunway)

const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Show timing (ms). Reduced motion keeps the story but drops the waiting. */
const T = reducedMotion
  ? { intro: 300, walk: 0, pose: 300, cut: 0, drum: 0, react: 200, charMs: 0, hold: 900, finale: 300 }
  : { intro: 2600, walk: 3600, pose: 1700, cut: 550, drum: 950, react: 450, charMs: 28, hold: 1000, finale: 1700 }
const speechMs = (text: string) => text.length * T.charMs + T.hold

const EMOTE_ICON: Record<Emote, string> = { love: '💗', happy: '⭐', hmm: '🤔', shock: '💦' }
const CHEERS = ['Xinh quá!', 'Đỉnh chóp!', 'Wow ✦', 'Mai Chi ơi!', '♡♡♡', 'Slay!', 'Nhìn bên này!', 'Cute xỉu!']
const POSE_LINES = ['Tèn ten! ✦', 'Mai Chi xin chào ♡', 'Nhìn đây nè! ✿', 'Pose thần thánh ✦']
const HELLO_LINES = ['Xin chào cả nhà! Mai Chi lên sàn đây ♡', 'Hôm nay Mai Chi mặc đẹp lắm nha!', 'Cả nhà chấm điểm nhẹ tay nha ♡']

type Line = { key: number; speaker: SpeakerId; text: string }
type Pop = { id: number; x: number; y: number; text?: string }

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const half = () => Math.round(1 + Math.random() * 18) / 2

/** A judge's card: numbers roll during the drumroll, then the real score lands with a bounce. */
function ScoreCard({ id, score, name, color, landed, emote }: { id: JudgeId; score: number; name: string; color: string; landed: boolean; emote: Emote }) {
  const ref = useRef<HTMLDivElement>(null)
  const [roll, setRoll] = useState(half)
  useEffect(() => {
    if (landed) return
    const t = window.setInterval(() => setRoll(half()), 70)
    return () => clearInterval(t)
  }, [landed])
  useEffect(() => {
    if (landed && id === 'pheu') burstEl(ref.current, 18) // Phễu's card comes with hearts
  }, [landed, id])
  return (
    <motion.div
      ref={ref}
      data-testid={`score-${id}`}
      initial={{ y: 40, scale: 0.2, rotate: -20, opacity: 0 }}
      animate={{ y: 0, scale: 1, rotate: [-20, 8, -4, 0], opacity: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 13 }}
      className="relative flex min-w-16 flex-col items-center rounded-xl border-[3px] border-grape bg-white px-2 pb-1 pt-0.5 text-center shadow-[3px_3px_0_#3B2560]"
      style={{ borderBottomColor: color, borderBottomWidth: 6 }}
    >
      <motion.span
        key={landed ? 'landed' : 'rolling'}
        initial={landed ? { scale: 1.7 } : false}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 500, damping: 12 }}
        className={`text-[28px] font-extrabold leading-none ${landed ? 'text-grape' : 'text-shade'}`}
      >
        {landed ? score : roll}
      </motion.span>
      <span className="whitespace-nowrap text-[11px] font-bold leading-tight text-grape">{name}</span>
      {landed && (
        <motion.span
          initial={{ scale: 0, y: 10 }}
          animate={{ scale: [0, 1.4, 1], y: [10, -4, 0] }}
          transition={{ duration: 0.5 }}
          className="absolute -right-3 -top-4 text-xl"
        >
          {EMOTE_ICON[emote]}
        </motion.span>
      )}
    </motion.div>
  )
}

/** Comic speech bubble that types itself out with a little babble voice. */
function Bubble({ line, name, color, voice }: { line: Line; name: string; color: string; voice: number }) {
  const [n, setN] = useState(reducedMotion ? line.text.length : 0)
  useEffect(() => {
    if (reducedMotion) return
    const chars = [...line.text]
    let i = 0
    const t = window.setInterval(() => {
      i++
      setN(i)
      if (i % 2 === 0 && /\p{L}/u.test(chars[i - 1] ?? '')) sfx.blip(voice)
      if (i >= chars.length) clearInterval(t)
    }, T.charMs)
    return () => clearInterval(t)
  }, [line.key, line.text, voice])
  const shown = [...line.text].slice(0, n).join('')
  return (
    <motion.div
      key={line.key}
      initial={{ y: 18, opacity: 0, scale: 0.85, rotate: -2 }}
      animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
      exit={{ y: -8, opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
      className="relative w-full max-w-md rounded-2xl border-[3px] border-grape bg-white px-3 pb-2 pt-1.5 shadow-[4px_4px_0_#3B2560]"
    >
      <span
        className="absolute -top-3.5 left-3 rounded-full border-2 border-grape px-2 text-xs font-extrabold text-grape"
        style={{ background: color }}
      >
        {name}
      </span>
      <p className="sr-only">
        {name}: {line.text}
      </p>
      <p aria-hidden className="min-h-[2.6em] pt-1 text-[15px] leading-snug">
        {shown}
        {n < line.text.length && <span className="ml-0.5 inline-block animate-pulse text-bubblegum">▍</span>}
      </p>
    </motion.div>
  )
}

export function RunwayWindow() {
  const items = useStore((s) => s.items)
  const outfit = useStore((s) => s.outfit)
  const me = useStore((s) => s.me)
  const weather = useStore((s) => s.weather)
  const occasion = useStore((s) => s.occasion)
  const setWeather = useStore((s) => s.setWeather)
  const setOccasion = useStore((s) => s.setOccasion)
  const bestScore = useStore((s) => s.bestScore)
  const setBestScore = useStore((s) => s.setBestScore)
  const openWindow = useStore((s) => s.openWindow)
  const focused = useStore((s) => s.focused === 'runway')

  const [phase, setPhase] = useState<ShowPhase>('ready')
  const [phaseStart, setPhaseStart] = useState(0)
  const [shot, setShot] = useState<Shot>({ kind: 'wide' })
  const [twirlKey, setTwirlKey] = useState(0)
  const [modelHop, setModelHop] = useState(0)
  const [hops, setHops] = useState([0, 0, 0, 0, 0])
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [revealed, setRevealed] = useState(0)
  const [landed, setLanded] = useState(0)
  const [line, setLine] = useState<Line | null>(null)
  const [crown, setCrown] = useState(false)
  const [showCard, setShowCard] = useState(false)
  const [newBest, setNewBest] = useState(false)
  const [flashes, setFlashes] = useState<Pop[]>([])
  const [cheers, setCheers] = useState<Pop[]>([])
  const timers = useRef<number[]>([])
  const runId = useRef(0)
  const popId = useRef(0)
  const resultRef = useRef<HTMLDivElement>(null)
  const anchors = useRef<AnchorEls>({})

  const worn = useMemo(() => {
    const byId = new Map(items.map((i) => [i.id, i]))
    return CATEGORIES.map((c) => (outfit[c] ? byId.get(outfit[c]!) : undefined)).filter((i): i is ClothingItem => Boolean(i))
  }, [items, outfit])

  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])
  const at = (ms: number, fn: () => void) => void timers.current.push(window.setTimeout(fn, ms))
  /** Waits inside the show script; a cleared timer simply never resolves, which ends that run. */
  const sleep = (ms: number) => new Promise<void>((r) => at(ms, r))

  const hop = (i: number) => setHops((h) => h.map((v, j) => (j === i ? v + 1 : v)))
  const say = async (speaker: SpeakerId, text: string) => {
    setLine({ key: ++popId.current, speaker, text })
    await sleep(speechMs(text))
  }
  const flash = () => {
    const id = ++popId.current
    setFlashes((f) => [...f, { id, x: 8 + Math.random() * 84, y: 12 + Math.random() * 45 }])
    sfx.shutter()
    at(600, () => setFlashes((f) => f.filter((p) => p.id !== id)))
  }
  const cheer = () => {
    const id = ++popId.current
    setCheers((c) => [...c, { id, x: Math.random() < 0.5 ? 4 + Math.random() * 22 : 68 + Math.random() * 24, y: 0, text: pick(CHEERS) }])
    at(1700, () => setCheers((c) => c.filter((p) => p.id !== id)))
  }

  const finale = (v: Verdict) => {
    setLine(null)
    setPhase('result')
    setShot({ kind: 'finale' })
    setRevealed(v.scores.length)
    setLanded(v.scores.length)
    const queen = isQueen(v.total)
    setCrown(queen)
    setModelHop((k) => k + 1)
    sfx.fanfare()
    sfx.applause(2200)
    if (queen) at(400, sfx.crown)
    if (v.total > bestScore) {
      setBestScore(v.total)
      setNewBest(true)
    }
    at(T.finale, () => {
      setShowCard(true)
      at(150, () => burstEl(resultRef.current, 24))
    })
  }

  const start = async () => {
    const id = ++runId.current
    const live = () => runId.current === id
    clear()
    const v = judgeOutfit(worn, weather, occasion)
    setVerdict(v)
    setRevealed(0)
    setLanded(0)
    setLine(null)
    setCrown(false)
    setShowCard(false)
    setNewBest(false)
    setFlashes([])
    setCheers([])

    // 1. intro: title card, the judges wave hello, Mai Chi waits at the end of the street
    setPhase('intro')
    setShot({ kind: 'intro' })
    sfx.chime()
    JUDGES.forEach((_, i) => at(250 + i * 180, () => (hop(i), sfx.boop())))
    await sleep(T.intro * 0.45)
    await say('model', pick(HELLO_LINES))
    if (!live()) return
    setLine(null)

    // 2. the walk: tracking shot, footsteps, paparazzi flashes, the crowd cheers
    setPhase('walk')
    setPhaseStart(performance.now())
    setShot({ kind: 'follow' })
    if (!reducedMotion) {
      for (let t = 0; t < T.walk; t += 300) at(t, () => sfx.step(Math.round(t / 300) % 2 === 0))
      for (let t = 350; t < T.walk - 200; t += 380 + Math.random() * 260) at(t, flash)
      for (let t = 500; t < T.walk; t += 800) at(t, cheer)
    }
    await sleep(T.walk)
    if (!live()) return

    // 3. pose at the star: close-up, twirl, spotlight
    setPhase('pose')
    setShot({ kind: 'model' })
    setTwirlKey((k) => k + 1)
    sfx.giggle()
    sfx.sparkle()
    at(300, flash)
    at(550, flash)
    await say('model', pick(POSE_LINES))
    await sleep(Math.max(0, T.pose - speechMs('xxxxxxxxxxxx')))
    if (!live()) return
    setLine(null)

    // 4. each judge: camera cut, drumroll while the card rolls, the score lands, then they speak
    setPhase('judging')
    for (let i = 0; i < v.scores.length; i++) {
      const s = v.scores[i]
      setShot({ kind: 'judge', index: i })
      if (!reducedMotion) sfx.whoosh()
      await sleep(T.cut)
      setRevealed(i + 1)
      sfx.cardUp()
      if (T.drum) sfx.drumroll(T.drum)
      await sleep(T.drum)
      setLanded(i + 1)
      hop(i)
      if (s.judge.id === 'pheu') sfx.heart()
      else sfx.scoreDing(s.score)
      if (s.score >= 9) {
        setModelHop((k) => k + 1)
        sfx.giggle()
      } else if (s.score < 5) sfx.wobble()
      await sleep(T.react)
      await say(s.judge.id, s.comment)
      if (!live()) return
      setLine(null)
      await sleep(150)
    }

    // 5. banter: the judges bicker (and Phễu defends her)
    setPhase('banter')
    for (const b of v.banter) {
      setShot(b.speaker === 'model' ? { kind: 'model' } : { kind: 'judge', index: JUDGES.findIndex((j) => j.id === b.speaker) })
      if (b.speaker !== 'model') hop(JUDGES.findIndex((j) => j.id === b.speaker))
      await sleep(T.cut * 0.6)
      await say(b.speaker, b.text)
      if (!live()) return
    }

    // 6. finale: confetti, orbiting camera, a crown for the queen
    finale(v)
  }

  const skip = () => {
    if (!verdict) return
    runId.current++
    clear()
    setFlashes([])
    setCheers([])
    sfx.swoosh()
    finale(verdict)
  }

  const busy = phase !== 'ready' && phase !== 'result'
  const speaker =
    line &&
    (line.speaker === 'model'
      ? { name: me.name, color: '#C9C3F5', voice: MODEL_VOICE }
      : (() => {
          const j = JUDGES.find((x) => x.id === line.speaker)!
          return { name: j.name, color: j.color, voice: j.voice }
        })())

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b-2 border-grape bg-blush/60 p-2 text-sm">
        <label className="sr-only" htmlFor="show-weather">
          Weather
        </label>
        <select id="show-weather" className="field py-0.5 text-sm" value={weather} disabled={busy} onChange={(e) => setWeather(e.target.value as typeof weather)}>
          {WEATHERS.map((w) => (
            <option key={w} value={w}>
              {WEATHER_LABEL[w]}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="show-occasion">
          Occasion
        </label>
        <select id="show-occasion" className="field py-0.5 text-sm" value={occasion} disabled={busy} onChange={(e) => setOccasion(e.target.value as typeof occasion)}>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>
              {OCCASION_LABEL[o]}
            </option>
          ))}
        </select>
        {bestScore > 0 && <span className="ml-1 text-xs font-bold text-grape-soft">Best {bestScore}/50</span>}
        <div className="ml-auto flex gap-1.5">
          {busy && (
            <button type="button" className="btn" onClick={skip}>
              Skip to results
            </button>
          )}
          <button
            type="button"
            className="btn btn-pink"
            disabled={busy || worn.length === 0}
            onClick={() => {
              sfx.pop()
              void start()
            }}
          >
            {phase === 'ready' ? '✦ Start the show' : busy ? 'Showtime…' : '↻ Walk again'}
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-[linear-gradient(180deg,#FFE3F0_0%,#F3E4FF_45%,#DCEBFF_100%)]">
        <div role="img" aria-label={`3D street: ${me.name} walks the runway while five judges score her outfit.`} className="absolute inset-0">
          <Suspense fallback={<p className="grid h-full place-items-center font-pixel text-grape-soft">Setting up the street…</p>}>
            <RunwayScene
              me={me}
              worn={worn}
              phase={phase}
              phaseStart={phaseStart}
              shot={shot}
              twirlKey={twirlKey}
              modelHop={modelHop}
              hops={hops}
              talking={line?.speaker ?? null}
              crown={crown}
              anchors={anchors}
              active={focused || busy}
            />
          </Suspense>
        </div>

        {/* labels that float over the 3D heads (positioned by the scene every frame) */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div ref={(el) => void (anchors.current.model = el)} className="absolute left-0 top-0" style={{ visibility: 'hidden' }}>
            <p className="whitespace-nowrap rounded-full border-2 border-grape bg-milk px-2.5 text-[13px] font-bold text-grape shadow-[2px_2px_0_#3B2560]">
              <span className="text-bubblegum">{crown ? '♛' : '♡'}</span> {me.name}
            </p>
          </div>
          {JUDGES.map((j, i) => {
            const s = verdict?.scores[i]
            return (
              <div key={j.id} ref={(el) => void (anchors.current[j.id] = el)} className="absolute left-0 top-0" style={{ visibility: 'hidden' }}>
                {s && revealed > i ? (
                  <ScoreCard id={j.id} score={s.score} name={j.name} color={j.color} landed={landed > i} emote={s.emote} />
                ) : (
                  <span className="whitespace-nowrap rounded-full bg-milk/90 px-2 text-[11px] font-bold text-grape-soft">{j.name}</span>
                )}
              </div>
            )
          })}
        </div>

        {/* paparazzi flashes */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <AnimatePresence>
            {flashes.map((f) => (
              <motion.span
                key={f.id}
                initial={{ scale: 0.2, opacity: 1 }}
                animate={{ scale: 1.8, opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#FFFFFF_0%,#FFFFFFcc_25%,#FFF6C8_45%,transparent_70%)]"
                style={{ left: `${f.x}%`, top: `${f.y}%` }}
              />
            ))}
          </AnimatePresence>
          <AnimatePresence>
            {cheers.map((c) => (
              <motion.span
                key={c.id}
                initial={{ y: 0, opacity: 0, scale: 0.6, rotate: -8 }}
                animate={{ y: -120, opacity: [0, 1, 1, 0], scale: 1, rotate: 6 }}
                transition={{ duration: 1.6, ease: 'easeOut' }}
                className="absolute bottom-6 whitespace-nowrap text-lg font-extrabold text-bubblegum [paint-order:stroke] [-webkit-text-stroke:4px_#FFF8FD]"
                style={{ left: `${c.x}%` }}
              >
                {c.text}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

        {/* intro title card */}
        <AnimatePresence>
          {phase === 'intro' && (
            <motion.div
              initial={{ scale: 0.3, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 1.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 15 }}
              className="pointer-events-none absolute inset-x-0 top-[10%] mx-auto w-fit max-w-[92%] rounded-3xl border-[3px] border-grape bg-milk px-6 py-3 text-center shadow-[5px_5px_0_#3B2560] [background-image:radial-gradient(circle,#FFE98A_3px,transparent_3.5px)] [background-size:22px_22px] [background-position:center]"
              aria-hidden
            >
              <p className="text-3xl font-extrabold leading-tight text-bubblegum [paint-order:stroke] [-webkit-text-stroke:5px_#3B2560]">{APP_NAME}</p>
              <p className="mt-0.5 font-pixel text-sm text-grape">✦ Street Show ✦</p>
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'ready' && (
          <p className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-full border-2 border-grape bg-milk px-3 py-1 text-center text-sm shadow-[2px_2px_0_#3B2560]">
            {worn.length === 0 ? `Dress ${me.name} first, then come back for the show.` : `${me.name} is ready! Press Start for the judges.`}
          </p>
        )}

        {/* whoever is talking right now */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3" aria-live="polite">
          <AnimatePresence mode="wait">{line && speaker && <Bubble key={line.key} line={line} {...speaker} />}</AnimatePresence>
        </div>

        {/* final results */}
        <AnimatePresence>
          {phase === 'result' && verdict && showCard && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 grid place-items-center overflow-auto bg-grape/25 p-3">
              <motion.div
                ref={resultRef}
                role="dialog"
                aria-label="Results"
                initial={{ scale: 0.6, y: 30, rotate: -4 }}
                animate={{ scale: 1, y: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 16 }}
                className="win w-full max-w-sm overflow-hidden"
              >
                <div className="win-title px-3 py-1.5 text-sm">Kết quả ✿</div>
                <div className="p-4 text-center">
                  {crown && (
                    <motion.p
                      initial={{ y: -30, scale: 0 }}
                      animate={{ y: 0, scale: 1, rotate: [0, -12, 10, 0] }}
                      transition={{ delay: 0.3, type: 'spring', stiffness: 300, damping: 10 }}
                      className="text-4xl leading-none"
                      aria-hidden
                    >
                      👑
                    </motion.p>
                  )}
                  <p className="text-5xl font-extrabold leading-none" data-testid="total">
                    {verdict.total}
                    <span className="text-2xl text-grape-soft">/50</span>
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-bubblegum [text-shadow:1px_1px_0_#3B2560]">{verdict.rank}</p>
                  {newBest && (
                    <motion.p animate={{ scale: [1, 1.12, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} className="mt-0.5 font-pixel text-xs">
                      New best score!
                    </motion.p>
                  )}
                  <ul className="mt-3 flex flex-col gap-1 text-left text-sm">
                    {verdict.scores.map((s, i) => (
                      <motion.li
                        key={s.judge.id}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: 0.15 + i * 0.08 }}
                        className="flex items-start gap-2 rounded-lg bg-blush/60 px-2 py-1"
                      >
                        <span className="w-16 shrink-0 font-bold">{s.judge.name}</span>
                        <span className="flex-1 leading-snug">{s.comment}</span>
                        <span className="font-extrabold">{s.score}</span>
                      </motion.li>
                    ))}
                  </ul>
                  <div className="mt-4 flex justify-center gap-2">
                    <button
                      type="button"
                      className="btn btn-mint"
                      onClick={() => {
                        sfx.pop()
                        openWindow('closet')
                      }}
                    >
                      Change clothes
                    </button>
                    <button
                      type="button"
                      className="btn btn-pink"
                      onClick={() => {
                        sfx.pop()
                        void start()
                      }}
                    >
                      ↻ Walk again
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
