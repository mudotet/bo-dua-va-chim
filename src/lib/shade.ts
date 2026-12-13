/** Lighten (amt > 0) or darken (amt < 0) a hex color by mixing with white or grape ink. */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  const target = amt >= 0 ? [255, 255, 255] : [59, 37, 96]
  const t = Math.min(1, Math.abs(amt))
  const out = rgb.map((v, i) => Math.round(v + (target[i] - v) * t))
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('')
}
