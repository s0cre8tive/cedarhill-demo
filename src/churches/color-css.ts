import { darken, mix, readable, textOn } from './color'
import type { Church } from './churches'

/**
 * The stylesheet lines that put a church's own colors into a ready-made design. Each design keeps its
 * backgrounds and type; the main color takes over buttons and links, the accent takes over highlights.
 * Text colors on top of them are picked for contrast, and link colors are stepped until they read.
 */
export function siteColorCss(site: Church['site'], bg = '#FFFFFF') {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--acc:${site.main}`, `--on-acc:${textOn(site.main)}`, `--acc2:${readable(site.accent ?? site.main, bg)}`)
  if (site.accent) out.push(`--hi:${site.accent}`, `--on-hi:${textOn(site.accent)}`)
  return out.length ? `.lk{${out.join(';')}}` : ''
}
/** The same for the original Cedar design, which names its colors differently. */
export function cedarColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--violet:${readable(site.main, '#FFFFFF')}`)
  if (site.accent) out.push(`--coral:${readable(site.accent, '#FFFFFF')}`, `--peach:${readable(site.accent, '#1C1633', 3)}`)
  return out.length ? `.ch{${out.join(';')}}` : ''
}

/**
 * Lantern: the main color becomes the deep panel and heading color (darkened until white text reads on it),
 * the accent becomes the warm link color on paper and the glow on the dark panels.
 */
export function lanternColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  const ink = site.main ? readable(site.main, '#F8F5EE', 9) : '#14213D'
  if (site.main) out.push(`--ink:${ink}`, `--navy2:${mix(ink, '#FFFFFF', 0.1)}`, `--muted:${mix(ink, '#F8F5EE', 0.28)}`)
  if (site.accent) out.push(`--amber:${readable(site.accent, '#F8F5EE')}`, `--glow:${readable(site.accent, ink, 5)}`)
  return out.length ? `.ln{${out.join(';')}}` : ''
}
/** Meadow: the main color takes the greens, the accent takes the clay links and the sunny highlight. */
export function meadowColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) {
    const green = readable(site.main, '#FAFCF5')
    out.push(`--green:${green}`, `--green2:${darken(green, 0.18)}`)
  }
  if (site.accent) out.push(`--clay:${readable(site.accent, '#FAFCF5')}`, `--sun:${readable(site.accent, '#1F3324', 6)}`)
  return out.length ? `.mw{${out.join(';')}}` : ''
}

/** Riverbend: the main color takes the teals and the deep panels; the accent takes the rust links and the peach highlight. */
export function riverbendColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  const deep = site.main ? readable(site.main, '#FFFFFF', 9) : '#17423F'
  if (site.main) {
    const teal = readable(site.main, '#F2F6F5')
    out.push(`--teal:${teal}`, `--teal2:${darken(teal, 0.2)}`, `--deep:${deep}`)
  }
  if (site.accent) out.push(`--rust:${readable(site.accent, '#F2F6F5')}`, `--peach:${readable(site.accent, deep, 7)}`)
  return out.length ? `.rb{${out.join(';')}}` : ''
}
/** Summit is black, white and one color: the main color is that color; the accent is its light tint on the dark panels. */
export function summitColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) {
    const blue = readable(site.main, '#FFFFFF')
    out.push(`--blue:${blue}`, `--blue2:${darken(blue, 0.2)}`)
  }
  const tint = site.accent ?? site.main
  if (tint) out.push(`--sky:${readable(tint, '#0B0D12', 7)}`)
  return out.length ? `.sm{${out.join(';')}}` : ''
}
