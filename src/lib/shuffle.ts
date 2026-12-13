import { CATEGORIES, type Category, type ClothingItem, type Occasion, type Outfit, type Weather } from '../types'
import { colorsHarmonize } from './color'

export type Locks = Record<Category, boolean>

export interface ShuffleInput {
  items: ClothingItem[]
  current: Outfit
  locks: Locks
  weather: Weather
  occasion: Occasion
  rand?: () => number
}

export interface ShuffleResult {
  outfit: Outfit
  harmonious: boolean
  /** Required, unlocked slots where nothing in the closet matched the filters. */
  missing: Category[]
}

const MAX_TRIES = 300

/** Small deterministic PRNG (mulberry32), handy for tests. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function wantsSlot(cat: Category, weather: Weather, rand: () => number): boolean {
  if (cat === 'outer') {
    if (weather === 'hot') return false
    if (weather === 'cold' || weather === 'rainy') return true
    return rand() < 0.4
  }
  if (cat === 'accessory') return rand() < 0.6
  return true
}

export function shuffleOutfit({ items, current, locks, weather, occasion, rand = Math.random }: ShuffleInput): ShuffleResult {
  const byId = new Map(items.map((i) => [i.id, i]))
  const missing: Category[] = []
  const pools = new Map<Category, ClothingItem[]>()

  for (const cat of CATEGORIES) {
    if (locks[cat]) continue
    const pool = items.filter((i) => i.category === cat && i.weather.includes(weather) && i.occasions.includes(occasion))
    const wanted = wantsSlot(cat, weather, rand)
    if (!wanted) continue
    if (pool.length === 0) {
      if (cat !== 'accessory' && cat !== 'outer') missing.push(cat)
      continue
    }
    pools.set(cat, pool)
  }

  const base: Outfit = { top: null, bottom: null, outer: null, shoes: null, accessory: null }
  for (const cat of CATEGORIES) if (locks[cat]) base[cat] = current[cat]

  let last: Outfit = base
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const next: Outfit = { ...base }
    for (const [cat, pool] of pools) next[cat] = pool[Math.floor(rand() * pool.length)].id
    const colors = Object.values(next)
      .map((id) => (id ? byId.get(id)?.color : undefined))
      .filter((c): c is string => Boolean(c))
    if (colorsHarmonize(colors)) return { outfit: next, harmonious: true, missing }
    last = next
  }
  return { outfit: last, harmonious: false, missing }
}
