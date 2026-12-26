/** Small color helpers for the setup: is this readable, and what text color goes on it. No imports, usable anywhere. */
export const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim())

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()

export function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast ratio, 1 to 21. Body text needs 4.5. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)]
  return toHex(x.map((v, i) => v + (y[i] - v) * t))
}
export const darken = (hex: string, t: number) => mix(hex, '#000000', t)

/** Black-ish or white text, whichever reads better on this color. */
export const textOn = (bg: string, dark = '#111111') => (contrast(bg, '#FFFFFF') >= contrast(bg, dark) ? '#FFFFFF' : dark)

/** The same color, stepped toward black or white until it reads on the background (4.5 by default). */
export function readable(color: string, bg: string, min = 4.5) {
  const toward = luminance(bg) > 0.4 ? '#000000' : '#FFFFFF'
  let c = color
  for (let i = 0; i < 20 && contrast(c, bg) < min; i++) c = mix(c, toward, 0.1)
  return c
}
