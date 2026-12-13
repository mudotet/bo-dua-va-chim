import type { ClothingItem, Kind, Occasion, Weather } from '../types'
import { colorsHarmonize, hexToHsl, isNeutral } from './color'

export type JudgeId = 'uyen' | 'hoa' | 'nhi' | 'bop' | 'pheu'
export type SpeakerId = JudgeId | 'model'

export interface Judge {
  id: JudgeId
  name: string
  /** Who they are, shown under the name. */
  role: string
  /** Card / bubble accent color. */
  color: string
  /** Base pitch of their babble voice (Hz). */
  voice: number
}

export const JUDGES: Judge[] = [
  { id: 'uyen', name: 'Mẹ Uyên', role: 'Mẹ · dễ tính', color: '#FF9EC7', voice: 560 },
  { id: 'hoa', name: 'Bố Hòa', role: 'Bố · khó tính', color: '#8EC5F2', voice: 260 },
  { id: 'nhi', name: 'Chị Nhi', role: 'Chị gái · khó tính', color: '#BDA6F2', voice: 660 },
  { id: 'bop', name: 'Bốp', role: 'Thỏ con · thất thường', color: '#FFE98A', voice: 920 },
  { id: 'pheu', name: 'Phễu', role: 'Người yêu', color: '#FF7EB6', voice: 380 },
]

export const MODEL_VOICE = 740

export type Emote = 'love' | 'happy' | 'hmm' | 'shock'

export interface JudgeScore {
  judge: Judge
  score: number
  /** What they say when they raise their card (1–2 sentences, Vietnamese). */
  comment: string
  emote: Emote
}

export interface BanterLine {
  speaker: SpeakerId
  text: string
}

export interface Verdict {
  scores: JudgeScore[]
  /** Judges teasing each other after the scores are in. */
  banter: BanterLine[]
  /** Sum of all five scores, out of 50. */
  total: number
  rank: string
}

/* ---------------- Vietnamese names ---------------- */

export const KIND_VI: Record<Kind, string> = {
  tee: 'áo phông',
  tank: 'áo ba lỗ',
  sweater: 'áo len',
  hoodie: 'áo hoodie',
  blouse: 'áo blouse',
  jeans: 'quần jeans',
  shorts: 'quần short',
  skirt: 'chân váy',
  cargo: 'quần túi hộp',
  jacket: 'áo khoác',
  cardigan: 'áo cardigan',
  puffer: 'áo phao',
  sneakers: 'giày thể thao',
  boots: 'bốt',
  sandals: 'dép xăng-đan',
  maryjanes: 'giày búp bê',
  bow: 'nơ',
  cap: 'mũ lưỡi trai',
  beanie: 'mũ len',
  bucket: 'mũ tai bèo',
  sunglasses: 'kính râm',
  bag: 'túi xách',
}

const WEATHER_VI: Record<Weather, string> = { sunny: 'nắng', hot: 'nóng', rainy: 'mưa', cold: 'lạnh' }
const OCCASION_VI: Record<Occasion, string> = { casual: 'đi chơi', school: 'đi học', date: 'hẹn hò', party: 'đi tiệc', sporty: 'chơi thể thao' }

/** A friendly Vietnamese color word for a hex color. */
export function colorVi(hex: string): string {
  const { h, s, l } = hexToHsl(hex)
  if (l > 0.93) return 'trắng'
  if (l < 0.2) return 'đen'
  if (s < 0.2) return 'xám'
  if (h >= 200 && h <= 232 && s < 0.55) return 'xanh jeans'
  if (h >= 20 && h <= 50 && s < 0.6 && l > 0.6) return 'be'
  if (h < 15 || h >= 345) return 'đỏ'
  if (h < 45) return 'cam'
  if (h < 70) return 'vàng'
  if (h < 170) return l > 0.7 ? 'xanh bạc hà' : 'xanh lá'
  if (h < 250) return 'xanh dương'
  if (h < 290) return 'tím'
  return 'hồng'
}

const itemVi = (i: ClothingItem) => {
  const kind = KIND_VI[i.kind]
  const color = colorVi(i.color)
  // "quần jeans xanh jeans" says jeans twice: denim blue jeans are just "quần jeans xanh"
  return color === 'xanh jeans' && kind.includes('jeans') ? `${kind} xanh` : `${kind} ${color}`
}

/* ---------------- outfit facts ---------------- */

const WARM_OUTER = new Set<Kind>(['puffer', 'jacket', 'cardigan'])
const PRACTICAL_SHOES = new Set<Kind>(['sneakers', 'boots'])
const HATS = new Set<Kind>(['cap', 'beanie', 'bucket', 'bow'])

interface Facts {
  items: ClothingItem[]
  weather: Weather
  occasion: Occasion
  complete: number
  hasOuter: boolean
  hasExtra: boolean
  weatherFit: number
  occasionFit: number
  harmony: boolean
  vivid: number
  pinkish: number
  hat: boolean
  cold: boolean
  shoesPractical: boolean
  sandalsInBadWeather: boolean
  /** The item that fits the weather/occasion worst, if any doesn't. */
  misfit?: ClothingItem
}

function facts(items: ClothingItem[], weather: Weather, occasion: Occasion): Facts {
  const has = (c: string) => items.some((i) => i.category === c)
  const frac = (ok: (i: ClothingItem) => boolean) => (items.length ? items.filter(ok).length / items.length : 0)
  const colors = items.map((i) => i.color)
  const cold = weather === 'cold' || weather === 'rainy'
  const shoes = items.find((i) => i.category === 'shoes')
  return {
    items,
    weather,
    occasion,
    complete: (has('top') ? 1 : 0) + (has('bottom') ? 1 : 0) + (has('shoes') ? 1 : 0),
    hasOuter: items.some((i) => i.category === 'outer' && WARM_OUTER.has(i.kind)),
    hasExtra: has('accessory'),
    weatherFit: frac((i) => i.weather.includes(weather)),
    occasionFit: frac((i) => i.occasions.includes(occasion)),
    harmony: colorsHarmonize(colors),
    vivid: colors.filter((c) => !isNeutral(c)).length,
    pinkish: colors.filter((c) => !isNeutral(c) && (hexToHsl(c).h >= 300 || hexToHsl(c).h <= 12)).length,
    hat: items.some((i) => HATS.has(i.kind)),
    cold,
    shoesPractical: !!shoes && PRACTICAL_SHOES.has(shoes.kind),
    sandalsInBadWeather: cold && shoes?.kind === 'sandals',
    misfit: items.find((i) => !i.weather.includes(weather)) ?? items.find((i) => !i.occasions.includes(occasion)),
  }
}

/* ---------------- speech ---------------- */

type Rand = () => number
const pick = <T,>(xs: T[], rand: Rand): T => xs[Math.floor(rand() * xs.length)]
const clamp = (n: number) => Math.min(10, Math.max(1, Math.round(n * 2) / 2))
const jitter = (rand: Rand, amount: number) => (rand() * 2 - 1) * amount

function emoteFor(score: number): Emote {
  return score >= 9 ? 'love' : score >= 7 ? 'happy' : score >= 5 ? 'hmm' : 'shock'
}

/** Builds 1–2 sentences: a reaction to the score plus a remark about the actual clothes. */
function speech(id: Exclude<JudgeId, 'pheu'>, score: number, f: Facts, rand: Rand): string {
  const fav = f.items.length ? pick(f.items, rand) : undefined
  const W = WEATHER_VI[f.weather]
  const O = OCCASION_VI[f.occasion]
  const high = score >= 8.5
  const low = score < 6

  if (id === 'uyen') {
    const open = high
      ? ['Ôi con gái mẹ xinh quá trời!', 'Mẹ thương con nhất nhà luôn!', 'Đẹp quá, mẹ chụp ảnh khoe cả xóm nhé!']
      : low
        ? ['Ừm… cũng được con ạ, mẹ vẫn thương.', 'Mẹ thấy chưa ổn lắm, nhưng con vẫn xinh.']
        : ['Xinh rồi con, mẹ chấm cao nè!', 'Mẹ thích lắm, con mặc gì cũng dễ thương.']
    const remark = [
      fav && `Cái ${itemVi(fav)} hợp với con ghê.`,
      f.cold && !f.hasOuter && `Nhưng trời ${W} nhớ mặc thêm áo nha con.`,
      f.hasExtra && 'Thêm phụ kiện nhìn điệu đà hẳn ra.',
      `Mặc thế này ${O} là chuẩn rồi.`,
    ].filter(Boolean) as string[]
    return `${pick(open, rand)} ${pick(remark, rand)}`
  }

  if (id === 'hoa') {
    if (f.cold && !f.hasOuter) return `Trời lạnh thế, mặc thêm áo khoác vào con! ${pick(['Ốm ra đấy thì sao?', 'Bố không chấm cao được đâu.'], rand)}`
    if (f.sandalsInBadWeather) return 'Trời mưa lạnh mà đi dép xăng-đan à? Bố lắc đầu.'
    const open = high
      ? ['Hừm… lần này bố phải công nhận.', 'Được. Bố duyệt.', 'Bố khó tính nhưng bộ này thì ổn.']
      : low
        ? ['Không được, không được.', 'Bố chưa hài lòng đâu con.', 'Ăn mặc thế này bố lo lắm.']
        : ['Tạm ổn. Còn phải cố gắng.', 'Cũng được, nhưng bố còn trừ điểm.']
    const remark = [
      f.hasOuter && f.cold && 'Có áo khoác là bố yên tâm.',
      f.shoesPractical && 'Giày đi bộ thoải mái, tốt.',
      !f.shoesPractical && f.complete === 3 && 'Đôi giày này đi xa có mỏi chân không?',
      f.complete < 3 && 'Còn thiếu đồ kìa con, mặc cho đủ vào.',
      f.misfit && `Cái ${itemVi(f.misfit)} không hợp trời ${W} đâu.`,
    ].filter(Boolean) as string[]
    return remark.length ? `${pick(open, rand)} ${pick(remark, rand)}` : pick(open, rand)
  }

  if (id === 'nhi') {
    const open = high
      ? ['Slay! Lần này chị chịu thua.', 'Ok, chị công nhận em có gu.', 'Outfit này lên TikTok là viral nha.']
      : low
        ? ['Em ơi… không ổn rồi.', 'Chị nói thật nhé, chưa đạt.', 'Để chị dạy em phối đồ lại nha.']
        : ['Cũng được, nhưng chưa đủ “chất”.', 'Ổn áp, nhưng chị khó tính lắm.']
    const vivid = f.items.filter((i) => !isNeutral(i.color))
    const remark = [
      !f.harmony && vivid.length >= 2 && `Màu ${colorVi(vivid[0].color)} với ${colorVi(vivid[1].color)} đánh nhau rồi kìa!`,
      f.harmony && fav && `Phối màu ${colorVi(fav.color)} khéo đấy.`,
      !f.hasExtra && 'Thiếu phụ kiện, nhìn hơi trống.',
      f.hasExtra && 'Phụ kiện được điểm cộng nha.',
      f.occasionFit < 0.7 && `Mặc thế này ${O} hơi lạc quẻ.`,
    ].filter(Boolean) as string[]
    return remark.length ? `${pick(open, rand)} ${pick(remark, rand)}` : pick(open, rand)
  }

  // Bốp
  const open = high
    ? ['Bốp bốp! Đẹp quá nhảy tưng tưng luôn!', 'Waaa xinh xỉu! Bốp tặng chị một cà rốt ♡']
    : low
      ? ['Bốp buồn ngủ… đồ hơi nhạt á.', 'Hôm nay Bốp không vui, chấm thấp đó!']
      : ['Bốp thấy cũng dễ thương nè.', 'Hmm hmm… Bốp đang nghĩ…']
  const remark = [
    f.hat && 'Bốp thích cái mũ/nơ lắm!',
    f.pinkish > 0 && 'Màu hồng! Bốp mê màu hồng!',
    f.vivid === 0 && 'Mặc màu tươi lên đi mà!',
    'Mà có ai mang cà rốt không?',
  ].filter(Boolean) as string[]
  return `${pick(open, rand)} ${pick(remark, rand)}`
}

const PHEU_LINES = [
  'Người yêu anh xinh nhất phố! 10 điểm, không bàn cãi ♡',
  'Em mặc gì cũng đẹp hết á! Anh chấm 10 ♡',
  'Anh chấm 10, tặng thêm một cái ôm nữa ♡',
  'Ai cho em xinh vậy? 10 điểm luôn ♡',
  'Anh hết điểm rồi, chứ không anh chấm 100 ♡',
]

/* ---------------- banter ---------------- */

function banter(scores: Record<JudgeId, number>, rand: Rand): BanterLine[] {
  const lines: BanterLine[] = []
  const strict = (['hoa', 'nhi'] as const).filter((id) => scores[id] <= 6.5)

  if (strict.length) {
    const who = strict[0]
    lines.push({ speaker: 'pheu', text: pick([`Ai chấm thấp người yêu anh đấy? 😤`, 'Sao chấm thấp vậy ạ? Em ấy xinh thế cơ mà!'], rand) })
    lines.push({
      speaker: who,
      text: who === 'hoa' ? pick(['Bố chấm công bằng nhé, cậu kia!', 'Yêu thì yêu, điểm thì điểm!'], rand) : pick(['Chị khắt khe vì muốn em đẹp hơn thôi 😌', 'Cậu bênh người yêu quá rồi đó!'], rand),
    })
  }
  if (scores.uyen - scores.hoa >= 2) {
    lines.push({ speaker: 'uyen', text: pick(['Ông khó tính quá, con mặc xinh thế cơ mà!', 'Bố nó cứ chấm thấp, con buồn đấy!'], rand) })
    lines.push({ speaker: 'hoa', text: pick(['Bà chiều con quá đấy!', 'Bà dễ tính quá thôi!'], rand) })
  }
  if (lines.length < 2 && scores.bop >= 9) lines.push({ speaker: 'bop', text: 'Bốp chấm cao nhất nè! Trừ anh Phễu ra… 🥕' })
  if (lines.length < 2 && scores.nhi >= 8.5) lines.push({ speaker: 'nhi', text: 'Hiếm lắm chị mới chấm cao thế này đấy nhé!' })
  // at most three lines of bickering, then Mai Chi always gets the last word
  return [...lines.slice(0, 3), { speaker: 'model', text: pick(['Cảm ơn mọi người ạ ♡', 'Hihi, con cảm ơn cả nhà ♡', 'Mai Chi sẽ cố gắng hơn nữa ♡'], rand) }]
}

/* ---------------- judging ---------------- */

/**
 * Scores an outfit. Each judge has a personality:
 * Mẹ Uyên is easy-going, Bố Hòa and Chị Nhi are strict, Bốp is moody, Phễu always gives 10.
 * `rand` adds a little per-show variety; pass a seeded one for repeatable results.
 */
export function judgeOutfit(items: ClothingItem[], weather: Weather, occasion: Occasion, rand: Rand = Math.random): Verdict {
  const f = facts(items, weather, occasion)
  const none = items.length === 0

  // Mẹ Uyên: easy-going. Almost always 8+.
  const uyen = none ? 4 : clamp(6.8 + f.complete * 0.6 + f.weatherFit * 0.8 + (f.harmony ? 0.4 : 0) - (f.cold && !f.hasOuter ? 0.5 : 0) + jitter(rand, 0.5))

  // Bố Hòa: strict. Needs weather-proof, practical, complete outfits.
  let hoa = 1 + f.weatherFit * 3 + (f.shoesPractical ? 1 : 0) + (f.complete === 3 ? 1 : 0)
  if (f.cold) hoa += f.hasOuter ? 1.8 : -2.5
  else hoa += 1.2
  if (f.sandalsInBadWeather) hoa -= 1.5
  const hoaScore = clamp(hoa + jitter(rand, 0.5))

  // Chị Nhi: strict stylist. Color harmony, accessories, dressing for the occasion.
  const nhi = clamp(1 + (f.harmony ? 2.5 : 0) + f.occasionFit * 2 + (f.hasExtra ? 1.5 : 0) + (f.complete === 3 ? 1 : 0) + (f.vivid >= 1 ? 0.5 : 0) + jitter(rand, 0.5))

  // Bốp: moody bunny. Loves color, pink and hats, but mood swings a lot.
  const bop = none ? 3 : clamp(4 + Math.min(3, f.vivid) * 0.8 + Math.min(2, f.pinkish) * 0.7 + (f.hat ? 1.5 : 0) + jitter(rand, 2))

  const raw: Record<JudgeId, number> = { uyen, hoa: hoaScore, nhi, bop, pheu: 10 }

  const scores = JUDGES.map((judge) => {
    const score = raw[judge.id]
    const comment = judge.id === 'pheu' ? pick(PHEU_LINES, rand) : speech(judge.id, score, f, rand)
    return { judge, score, comment, emote: judge.id === 'pheu' ? ('love' as const) : emoteFor(score) }
  })
  const total = scores.reduce((s, x) => s + x.score, 0)
  return { scores, banter: banter(raw, rand), total, rank: rankFor(total) }
}

export function rankFor(total: number): string {
  if (total >= 44) return 'Nữ hoàng đường phố ♛'
  if (total >= 38) return 'Fashionista xinh xắn ✿'
  if (total >= 30) return 'Dễ thương ghê ♡'
  return 'Thử lại nha! ✦'
}

export const isQueen = (total: number) => total >= 44
