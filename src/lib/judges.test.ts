import { describe, expect, it } from 'vitest'
import { DEMO_CLOSET } from '../data/demoCloset'
import type { ClothingItem } from '../types'
import { seededRandom } from './shuffle'
import { JUDGES, colorVi, judgeOutfit, rankFor } from './judges'

const get = (...ids: string[]) => ids.map((id) => DEMO_CLOSET.find((i) => i.id === id)!) as ClothingItem[]

const cozySchool = get('d-sweater-lilac', 'd-jeans-light', 'd-puffer-lav', 'd-sneakers-white', 'd-beanie-red')
const coldAndBare = get('d-tank-black', 'd-shorts-bike', 'd-sandals-tan')
const score = (items: ClothingItem[], judge: string, seed = 1, w = 'cold' as const, o = 'school' as const) =>
  judgeOutfit(items, w, o, seededRandom(seed)).scores.find((s) => s.judge.id === judge)!

describe('judgeOutfit', () => {
  it('has five judges in order, with Phễu last', () => {
    expect(JUDGES.map((j) => j.name)).toEqual(['Mẹ Uyên', 'Bố Hòa', 'Chị Nhi', 'Bốp', 'Phễu'])
  })

  it('Phễu (người yêu) always gives a perfect 10 with heart eyes', () => {
    for (let seed = 1; seed < 30; seed++)
      for (const outfit of [cozySchool, coldAndBare, []]) {
        const s = score(outfit, 'pheu', seed)
        expect(s.score).toBe(10)
        expect(s.emote).toBe('love')
      }
  })

  it('scores are between 1 and 10 in half-point steps', () => {
    for (let seed = 1; seed < 30; seed++)
      for (const outfit of [cozySchool, coldAndBare, []])
        for (const s of judgeOutfit(outfit, 'hot', 'party', seededRandom(seed)).scores) {
          expect(s.score).toBeGreaterThanOrEqual(1)
          expect(s.score).toBeLessThanOrEqual(10)
          expect(s.score * 2).toBe(Math.round(s.score * 2))
        }
  })

  it('Mẹ Uyên is easy-going: even a bad outfit gets 6+ from her', () => {
    for (let seed = 1; seed < 30; seed++) expect(score(coldAndBare, 'uyen', seed).score).toBeGreaterThanOrEqual(6)
  })

  it('Bố Hòa is strict: harsh on a summer outfit in the cold, fair to a warm one', () => {
    for (let seed = 1; seed < 30; seed++) {
      const bare = score(coldAndBare, 'hoa', seed)
      expect(bare.score).toBeLessThan(4)
      expect(bare.comment).toMatch(/Trời lạnh thế/)
      expect(score(cozySchool, 'hoa', seed).score).toBeGreaterThanOrEqual(7)
    }
  })

  it('Bố Hòa and Chị Nhi are stricter than Mẹ Uyên on average', () => {
    const avg = (id: string) => [...Array(40)].reduce((s, _, i) => s + score(cozySchool, id, i + 1).score, 0) / 40
    expect(avg('hoa')).toBeLessThan(avg('uyen'))
    expect(avg('nhi')).toBeLessThan(avg('uyen'))
  })

  it('Bốp is moody: scores vary from show to show', () => {
    const seen = new Set([...Array(30)].map((_, i) => score(cozySchool, 'bop', i + 1).score))
    expect(seen.size).toBeGreaterThanOrEqual(4)
  })

  it('judges talk about the actual clothes, in Vietnamese', () => {
    const all = [...Array(20)].flatMap((_, i) => judgeOutfit(cozySchool, 'cold', 'school', seededRandom(i + 1)).scores.map((s) => s.comment))
    expect(all.some((c) => /áo len tím|áo phao tím|mũ len đỏ|giày thể thao trắng|quần jeans/.test(c))).toBe(true)
  })

  it('judges bicker when someone scores low, and Mai Chi always says thanks', () => {
    const v = judgeOutfit(coldAndBare, 'cold', 'school', seededRandom(3))
    expect(v.banter.some((b) => b.speaker === 'pheu')).toBe(true)
    expect(v.banter.at(-1)!.speaker).toBe('model')
    expect(v.banter.length).toBeLessThanOrEqual(4)
  })

  it('a fitting outfit beats an unfitting one overall', () => {
    for (let seed = 1; seed < 20; seed++) {
      const good = judgeOutfit(cozySchool, 'cold', 'school', seededRandom(seed))
      const bad = judgeOutfit(coldAndBare, 'cold', 'school', seededRandom(seed))
      expect(good.total).toBeGreaterThan(bad.total)
    }
  })

  it('is repeatable with the same seed', () => {
    expect(judgeOutfit(cozySchool, 'cold', 'school', seededRandom(9))).toEqual(judgeOutfit(cozySchool, 'cold', 'school', seededRandom(9)))
  })
})

describe('colorVi', () => {
  it('names colors in Vietnamese', () => {
    expect(colorVi('#FF9EC7')).toBe('hồng')
    expect(colorVi('#BDA6F2')).toBe('tím')
    expect(colorVi('#FFFFFF')).toBe('trắng')
    expect(colorVi('#2E2A33')).toBe('đen')
    expect(colorVi('#9DB8DA')).toBe('xanh jeans')
    expect(colorVi('#8EEBC8')).toBe('xanh bạc hà')
  })
})

describe('rankFor', () => {
  it('gives a crown title for top totals', () => {
    expect(rankFor(48)).toMatch(/Nữ hoàng/)
    expect(rankFor(10)).toMatch(/Thử lại/)
  })
})

describe('comment wording', () => {
  it('never doubles an article or says jeans twice for one piece', () => {
    const weathers = ['sunny', 'hot', 'rainy', 'cold'] as const
    for (const item of DEMO_CLOSET) {
      for (const [i, w] of weathers.entries()) {
        const v = judgeOutfit([item], w, 'casual', seededRandom(i + 1))
        for (const text of [...v.scores.map((s) => s.comment), ...v.banter.map((b) => b.text)]) {
          expect(text, text).not.toMatch(/(^|\s)(cái|đôi|chiếc) \2(\s|$)/iu)
          expect(text, text).not.toMatch(/jeans xanh jeans/)
        }
      }
    }
  })
})
