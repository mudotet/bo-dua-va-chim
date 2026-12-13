import { describe, expect, it } from 'vitest'
import { colorsHarmonize, hexToHsl, isNeutral } from './color'

describe('hexToHsl', () => {
  it('converts pure red', () => {
    expect(hexToHsl('#FF0000')).toEqual({ h: 0, s: 1, l: 0.5 })
  })
  it('handles grays with zero saturation', () => {
    expect(hexToHsl('#808080').s).toBe(0)
  })
})

describe('isNeutral', () => {
  it('treats white, black, gray, cream and denim-ish muted tones as neutral', () => {
    for (const c of ['#FFFFFF', '#26232B', '#A9A6AE', '#EFE2C8']) expect(isNeutral(c)).toBe(true)
  })
  it('treats bright pink as a real color', () => {
    expect(isNeutral('#FF9EC7')).toBe(false)
  })
})

describe('colorsHarmonize', () => {
  it('lets neutrals go with anything', () => {
    expect(colorsHarmonize(['#FFFFFF', '#FF9EC7', '#2E2A33'])).toBe(true)
  })
  it('accepts analogous hues', () => {
    expect(colorsHarmonize(['#FF9EC7', '#F58DB4'])).toBe(true)
  })
  it('accepts complementary hues', () => {
    expect(colorsHarmonize(['#FFD84D', '#7B6CF2'])).toBe(true)
  })
  it('rejects clashing hues (red + green-ish at ~100°)', () => {
    expect(colorsHarmonize(['#E2475F', '#9BD94A'])).toBe(false)
  })
  it('accepts an empty or single color list', () => {
    expect(colorsHarmonize([])).toBe(true)
    expect(colorsHarmonize(['#E2475F'])).toBe(true)
  })
})
