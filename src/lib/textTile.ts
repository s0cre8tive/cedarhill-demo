import { contrast, mix, textOn } from '../churches/color'
import type { Photo } from './site'

/**
 * A picture made of words, for an event, ministry, article or clip that has no photo yet on a church's own site.
 * It is a solid tile in the church's colors with the name set large, so a card never looks like its image
 * failed to load, and never borrows a stock photo of people who are not this church. Uploading a photo for the
 * item replaces it. (Veronica, Dec 25, 2026.)
 */
export type TileColors = { main: string; dark: string; accent: string }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Up to three lines of about fourteen characters, breaking between words. */
const wrap = (text: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  for (const w of words) {
    const last = lines[lines.length - 1]
    if (last !== undefined && `${last} ${w}`.length <= 14) lines[lines.length - 1] = `${last} ${w}`
    else lines.push(w)
  }
  if (lines.length <= 3) return lines
  return [lines[0], lines[1], `${lines[2].slice(0, 12)}…`]
}

export function textTile(title: string, colors: TileColors, index = 0, small = ''): Photo {
  // Three backgrounds from the church's colors, taken in turn so a row of tiles is not one flat block.
  const bg = [colors.dark, colors.main, mix(colors.main, colors.dark, 0.5)][index % 3]
  const fg = textOn(bg)
  const line = contrast(colors.accent, bg) >= 2.2 ? colors.accent : fg
  const lines = wrap(title || ' ')
  const longest = Math.max(...lines.map((l) => l.length), 1)
  const size = longest <= 8 ? 92 : longest <= 11 ? 76 : 62
  const gap = Math.round(size * 1.08)
  const top = 330 - ((lines.length - 1) * gap) / 2 + (small ? 18 : 0)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 640" width="900" height="640">` +
    `<rect width="900" height="640" fill="${bg}"/>` +
    `<circle cx="820" cy="80" r="260" fill="${mix(bg, fg, 0.06)}"/>` +
    `<circle cx="70" cy="640" r="190" fill="${mix(bg, fg, 0.04)}"/>` +
    `<rect x="418" y="${Math.round(top - size - 26)}" width="64" height="6" rx="3" fill="${line}"/>` +
    (small ? `<text x="450" y="${Math.round(top - size - 44)}" text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif" font-size="26" font-weight="700" letter-spacing="4" fill="${fg}" fill-opacity=".8">${esc(small.toUpperCase().slice(0, 28))}</text>` : '') +
    lines.map((l, i) => `<text x="450" y="${Math.round(top + i * gap)}" text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif" font-size="${size}" font-weight="800" fill="${fg}">${esc(l)}</text>`).join('') +
    `</svg>`
  // Decorative: the card beside or under it already says the same words.
  return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, alt: '' }
}

/** The colors a church's tiles use: its own where it chose them, otherwise the design's. */
export const tileColors = (site: { main?: string | null; accent?: string | null; dark?: string | null; ink?: string | null } | null | undefined, design: { ink: string; link: string; acc: string }): TileColors => {
  const dark = site?.dark || site?.ink || design.ink
  return { main: site?.main || design.link, dark: contrast(dark, '#FFFFFF') >= 4.5 ? dark : design.ink, accent: site?.accent || design.acc }
}
