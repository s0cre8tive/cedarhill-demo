/**
 * A church's colors, read from its current website's styles, and a plain judgment of whether they will
 * work on a screen. Pure: usable on the server and in the setup.
 */

export type FoundColors = {
  /** The two colors the old site uses most, as it uses them. */
  main: string
  accent?: string
  /** False when they would be hard to read or harsh on a screen. */
  good: boolean
  /** Why, in the church's words. Empty when good. */
  why: string
  /** A version that keeps the church's color and reads well. Only when the found ones are not good. */
  suggested?: { main: string; accent: string }
}

const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')
const toHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`.toUpperCase()
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]

export function hsl(hex: string): [number, number, number] {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : max === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6
  return [h * 360, s, l]
}

export function fromHsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return toHex(f(0) * 255, f(8) * 255, f(4) * 255)
}

const lum = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const onWhite = (hex: string) => 1.05 / (lum(hex) + 0.05)
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

/** Every color written in a stylesheet, counted. Greys, white and black are left out: they are not a brand. */
export function countColors(css: string): Array<[string, number]> {
  const tally = new Map<string, number>()
  const add = (hex: string, weight = 1) => {
    const [, s, l] = hsl(hex)
    if (s < 0.18 || l < 0.08 || l > 0.93) return
    tally.set(hex, (tally.get(hex) ?? 0) + weight)
  }
  for (const m of css.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1]
    add(`#${h.toUpperCase()}`)
  }
  for (const m of css.matchAll(/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/g)) add(toHex(Number(m[1]), Number(m[2]), Number(m[3])))
  // Near-identical shades count as one color.
  const merged: Array<[string, number]> = []
  for (const [hex, n] of [...tally].sort((a, b) => b[1] - a[1])) {
    const [h, s, l] = hsl(hex)
    const twin = merged.find(([m]) => {
      const [h2, s2, l2] = hsl(m)
      return hueGap(h, h2) < 12 && Math.abs(s - s2) < 0.2 && Math.abs(l - l2) < 0.14
    })
    if (twin) twin[1] += n
    else merged.push([hex, n])
  }
  return merged.sort((a, b) => b[1] - a[1])
}

/** A readable, calm version of a color: same hue, sensible strength, dark enough for white button text. */
export function tame(hex: string): string {
  const [h, s] = hsl(hex)
  let out = fromHsl(h, Math.max(0.45, Math.min(0.72, s)), 0.42)
  for (let l = 0.42; onWhite(out) < 4.5 && l > 0.2; l -= 0.03) out = fromHsl(h, Math.max(0.45, Math.min(0.72, s)), l)
  return out
}

/** A warm or cool partner for a main color: far enough around the wheel to stand apart, soft enough to sit beside it. */
export function partner(main: string): string {
  const [h] = hsl(main)
  const warm = h > 170 && h < 320
  return fromHsl(warm ? 36 : 205, 0.78, warm ? 0.6 : 0.5)
}

export function judgeColors(counted: Array<[string, number]>, themeColor?: string): FoundColors | null {
  const pool = [...(themeColor && /^#[0-9a-fA-F]{6}$/.test(themeColor) && hsl(themeColor)[1] >= 0.18 ? [[themeColor.toUpperCase(), Infinity] as [string, number]] : []), ...counted]
  if (!pool.length) return null
  const main = pool[0][0]
  const accent = pool.slice(1).find(([c]) => hueGap(hsl(c)[0], hsl(main)[0]) > 25 || Math.abs(hsl(c)[2] - hsl(main)[2]) > 0.25)?.[0]
  const [mh, ms, ml] = hsl(main)
  const problems: string[] = []
  if (onWhite(main) < 3) problems.push('your main color is too light for buttons and links to be read')
  else if (ms > 0.92 && ml > 0.42 && ml < 0.62) problems.push('your main color is very bright, which is tiring to read on a screen')
  if (accent) {
    const [ah, as, al] = hsl(accent)
    if (as > 0.85 && ms > 0.85 && hueGap(ah, mh) > 60 && hueGap(ah, mh) < 150 && Math.abs(al - ml) < 0.15) problems.push('your two colors are both very strong and compete with each other')
  }
  if (!problems.length) return { main, accent, good: true, why: '' }
  const better = tame(main)
  return { main, accent, good: false, why: `${problems.join(', and ')}.`.replace(/^./, (c) => c.toUpperCase()), suggested: { main: better, accent: accent && onWhite(accent) >= 1.6 && hsl(accent)[1] < 0.86 ? accent : partner(better) } }
}
