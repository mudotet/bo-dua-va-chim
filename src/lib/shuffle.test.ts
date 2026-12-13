import { describe, expect, it } from 'vitest'
import { DEMO_CLOSET } from '../data/demoCloset'
import { EMPTY_OUTFIT, type Outfit } from '../types'
import { colorsHarmonize } from './color'
import { seededRandom, shuffleOutfit } from './shuffle'

const byId = new Map(DEMO_CLOSET.map((i) => [i.id, i]))
const noLocks = { top: false, bottom: false, outer: false, shoes: false, accessory: false }

describe('shuffleOutfit', () => {
  it('fills top, bottom and shoes with items matching weather + occasion', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { outfit } = shuffleOutfit({
        items: DEMO_CLOSET,
        current: EMPTY_OUTFIT,
        locks: noLocks,
        weather: 'cold',
        occasion: 'school',
        rand: seededRandom(seed),
      })
      for (const cat of ['top', 'bottom', 'shoes'] as const) {
        const item = byId.get(outfit[cat]!)!
        expect(item.weather).toContain('cold')
        expect(item.occasions).toContain('school')
      }
    }
  })

  it('always adds outerwear when it is cold and something fits', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { outfit } = shuffleOutfit({
        items: DEMO_CLOSET, current: EMPTY_OUTFIT, locks: noLocks,
        weather: 'cold', occasion: 'casual', rand: seededRandom(seed),
      })
      expect(outfit.outer).not.toBeNull()
    }
  })

  it('never adds outerwear when it is hot', () => {
    for (let seed = 1; seed < 20; seed++) {
      const { outfit } = shuffleOutfit({
        items: DEMO_CLOSET, current: EMPTY_OUTFIT, locks: noLocks,
        weather: 'hot', occasion: 'casual', rand: seededRandom(seed),
      })
      expect(outfit.outer).toBeNull()
    }
  })

  it('keeps locked slots exactly, even if they do not match the filters', () => {
    const current: Outfit = { ...EMPTY_OUTFIT, top: 'd-puffer-lav', shoes: 'd-sandals-tan' }
    const { outfit } = shuffleOutfit({
      items: DEMO_CLOSET, current, locks: { ...noLocks, top: true, shoes: true },
      weather: 'cold', occasion: 'party', rand: seededRandom(3),
    })
    expect(outfit.top).toBe('d-puffer-lav')
    expect(outfit.shoes).toBe('d-sandals-tan')
  })

  it('produces harmonious colors when possible', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { outfit, harmonious } = shuffleOutfit({
        items: DEMO_CLOSET, current: EMPTY_OUTFIT, locks: noLocks,
        weather: 'sunny', occasion: 'casual', rand: seededRandom(seed),
      })
      const colors = Object.values(outfit).filter(Boolean).map((id) => byId.get(id!)!.color)
      expect(harmonious).toBe(true)
      expect(colorsHarmonize(colors)).toBe(true)
    }
  })

  it('reports which unlocked slots had nothing matching', () => {
    const { missing } = shuffleOutfit({
      items: DEMO_CLOSET.filter((i) => i.category !== 'shoes'),
      current: EMPTY_OUTFIT, locks: noLocks,
      weather: 'sunny', occasion: 'casual', rand: seededRandom(1),
    })
    expect(missing).toContain('shoes')
  })

  it('is deterministic for a given seed', () => {
    const run = () => shuffleOutfit({
      items: DEMO_CLOSET, current: EMPTY_OUTFIT, locks: noLocks,
      weather: 'rainy', occasion: 'casual', rand: seededRandom(42),
    }).outfit
    expect(run()).toEqual(run())
  })
})
