export interface Hsl {
  h: number
  s: number
  l: number
}

export function hexToHsl(hex: string): Hsl {
  const n = parseInt(hex.replace('#', ''), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return { h: Math.round(h * 60) % 360, s, l }
}

/**
 * Neutrals pair with anything: grays, near-blacks, near-whites, creams,
 * earthy tans/khakis, and denim blues.
 */
export function isNeutral(hex: string): boolean {
  const { h, s, l } = hexToHsl(hex)
  if (s < 0.2 || l < 0.2 || l > 0.93) return true
  if (l > 0.84 && s < 0.7) return true // creams, oatmeal
  if (h >= 20 && h <= 50 && s < 0.6 && l >= 0.4 && l <= 0.85) return true // tan, khaki, camel
  if (h >= 200 && h <= 232 && s < 0.55 && l >= 0.3 && l <= 0.8) return true // denim
  return false
}

const isPastel = (hex: string) => hexToHsl(hex).l >= 0.72

function pairHarmonizes(a: string, b: string): boolean {
  if (isPastel(a) && isPastel(b)) return true // soft pastels play nicely together
  const raw = Math.abs(hexToHsl(a).h - hexToHsl(b).h)
  const d = raw > 180 ? 360 - raw : raw
  return d <= 45 || d >= 140 || Math.abs(d - 120) <= 15
}

/** True when every pair of non-neutral colors is analogous, complementary or triadic. */
export function colorsHarmonize(colors: string[]): boolean {
  const vivid = colors.filter((c) => !isNeutral(c))
  if (vivid.length > 3) return false
  for (let i = 0; i < vivid.length; i++)
    for (let j = i + 1; j < vivid.length; j++) if (!pairHarmonizes(vivid[i], vivid[j])) return false
  return true
}
