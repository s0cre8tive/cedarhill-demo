import { darken, luminance, mix, readable, textOn } from './color'
import { LOOK_CSS } from '../looks/css'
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
  // Buttons keep the church's exact main color; only links and text in that color are deepened to read.
  if (site.main) out.push(`--btn:${site.main}`, `--on-btn:${textOn(site.main)}`)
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
  // Buttons keep the church's exact main color; only links and text in that color are deepened to read.
  if (site.main) out.push(`--btn:${site.main}`, `--on-btn:${textOn(site.main)}`)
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
  // The tinted shade laid over the header photos follows the main color.
  if (site.main) out.push(`--shade:${darken(deep, 0.55)}`)
  if (site.accent) out.push(`--rust:${readable(site.accent, '#F2F6F5')}`, `--peach:${readable(site.accent, deep, 7)}`)
  // Buttons keep the church's exact main color; only links and text in that color are deepened to read.
  if (site.main) out.push(`--btn:${site.main}`, `--on-btn:${textOn(site.main)}`)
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
  // Buttons keep the church's exact main color; only links and text in that color are deepened to read.
  if (site.main) out.push(`--btn:${site.main}`, `--on-btn:${textOn(site.main)}`)
  return out.length ? `.sm{${out.join(';')}}` : ''
}

/** Hearth: the main color takes the clay of the buttons and links; the accent takes the warm tan that glows on the dark panels. */
export function hearthColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--clay:${readable(site.main, '#FFFCF8')}`)
  if (site.accent) out.push(`--tan:${readable(site.accent, '#2B1D16', 5)}`)
  return out.length ? `.he{${out.join(';')}}` : ''
}
/** Daybreak is black, cream and white: the main color takes its small labels and links, the accent its warm highlight on black. */
export function daybreakColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--acc:${readable(site.main, '#FFFFFF')}`)
  const warm = site.accent ?? site.main
  if (warm) out.push(`--amber:${readable(warm, '#111111', 6)}`)
  return out.length ? `.db{${out.join(';')}}` : ''
}
/** Overflow is dark: the main color takes the pink (brightened until it reads on the dark panels, deepened for the light frame); the accent takes the orange. */
export function overflowColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--pink:${readable(site.main, '#0D0B14')}`, `--pinkd:${readable(site.main, '#E9E6F0')}`)
  if (site.accent) out.push(`--orange:${readable(site.accent, '#0D0B14', 6)}`)
  return out.length ? `.ov{${out.join(';')}}` : ''
}
/** Bloom: the main color takes the cobalt bars and panels; the accent takes the pink buttons, and a pale tint of it takes the yellow highlight. */
export function bloomColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  const plum = site.main ? readable(site.main, '#FFFFFF', 5) : '#3244BE'
  if (site.main) out.push(`--plum:${plum}`, `--plum2:${darken(plum, 0.2)}`, `--deep:${plum}`)
  if (site.accent) out.push(`--orange:${readable(site.accent, '#FFFFFF')}`, `--amber:${readable(mix(site.accent, '#FFFFFF', 0.55), plum)}`)
  return out.length ? `.bl{${out.join(';')}}` : ''
}
/** Anthem is black, white and one bright color: the main color (or the accent, with no main) is that color, brightened until black words read on it. */
export function anthemColorCss(site: Church['site']) {
  if (!site) return ''
  const bright = site.main ?? site.accent
  return bright ? `.an{--y:${readable(bright, '#111111', 7)}}` : ''
}
/** Renew and Mosaic name their colors the way the shared layout does. */
const namedColorCss = (root: string, bg: string) => (site: Church['site']) => siteColorCss(site, bg).replace('.lk{', `${root}{`)
export const renewColorCss = namedColorCss('.rn', '#FFFFFF')
export const mosaicColorCss = namedColorCss('.mo', '#FFFBF2')

/**
 * Background, text and dark-section colors. Each design names these differently, and in some the text color
 * is also the color of the dark panels (`panel`), so one choice has to work as both.
 */
type Roles = { root: string; bg: string; ink: string; bgVars: string[]; bg2: string; inkVars: string[]; muted: string; line: string; darkVars: string[]; panel?: boolean }
const ROLES: Record<string, Roles> = {
  cedar: { root: '.ch', bg: '#FBFAFE', ink: '#1C1633', bgVars: ['--bg'], bg2: '--bg-2', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--ink-2'] },
  lantern: { root: '.ln', bg: '#F8F5EE', ink: '#14213D', bgVars: ['--paper'], bg2: '--paper2', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--ink'], panel: true },
  meadow: { root: '.mw', bg: '#FAFCF5', ink: '#1F3324', bgVars: ['--bg'], bg2: '--bg2', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--ink'], panel: true },
  summit: { root: '.sm', bg: '#FFFFFF', ink: '#0B0D12', bgVars: ['--bg'], bg2: '--bg2', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--ink', '--deep'], panel: true },
  riverbend: { root: '.rb', bg: '#F2F6F5', ink: '#10302E', bgVars: ['--bg'], bg2: '--bg2', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--deep'] },
  hearth: { root: '.he', bg: '#FFFCF8', ink: '#2B1D16', bgVars: ['--white'], bg2: '--cream', inkVars: ['--ink'], muted: '--mu', line: '--line', darkVars: ['--ink', '--ink2'], panel: true },
  daybreak: { root: '.db', bg: '#FFFFFF', ink: '#111111', bgVars: ['--white'], bg2: '--gray', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--black', '--nav'] },
  renew: { root: '.rn', bg: '#FFFFFF', ink: '#000000', bgVars: ['--bg', '--navbg'], bg2: '--bg2', inkVars: ['--ink', '--navfg'], muted: '--muted', line: '--line', darkVars: ['--dark'] },
  mosaic: { root: '.mo', bg: '#FFFBF2', ink: '#1E1530', bgVars: ['--bg', '--navbg'], bg2: '--bg2', inkVars: ['--ink', '--navfg'], muted: '--muted', line: '--line', darkVars: ['--dark'] },
  // Overflow is drawn dark: its "background" is the dark panel color and its text is the pale one.
  overflow: { root: '.ov', bg: '#0D0B14', ink: '#F4F1FF', bgVars: ['--ink'], bg2: '--ink2', inkVars: ['--fg'], muted: '--muted', line: '--line', darkVars: [] },
  bloom: { root: '.bl', bg: '#FBF7F1', ink: '#1F2147', bgVars: ['--bg'], bg2: '--bg2', inkVars: ['--ink'], muted: '--muted', line: '--line', darkVars: ['--deep'] },
  anthem: { root: '.an', bg: '#FFFFFF', ink: '#111111', bgVars: ['--w'], bg2: '--paper', inkVars: ['--k'], muted: '--muted', line: '--line', darkVars: ['--k', '--k2'], panel: true },
}
/** Designs whose color names match the shared layout's (cards and text on dark panels are named the same way). */
const NAMED = ['.lk', '.rn', '.mo']
const sharedRoles = (slug: string): Roles => {
  const css = LOOK_CSS[slug] ?? ''
  const v = (name: string, fallback: string) => css.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1] ?? fallback
  return { root: '.lk', bg: v('bg', '#FFFFFF'), ink: v('ink', '#111111'), bgVars: ['--bg', '--navbg'], bg2: '--bg2', inkVars: ['--ink', '--navfg'], muted: '--muted', line: '--line', darkVars: ['--dark'] }
}
const isDark = (hex: string) => luminance(hex) < 0.4

/**
 * A background on the wrong side for the design (a dark one under a design drawn light, or the reverse) is not
 * applied, because the design's photos, cards and panels are built for its own side. The setup says so.
 */
/** The page background a design is drawn on. */
export const designBackground = (slug: string) => (ROLES[slug] ?? sharedRoles(slug)).bg
/** The text color a design is drawn with. */
export const designText = (slug: string) => (ROLES[slug] ?? sharedRoles(slug)).ink
export const backgroundFits = (slug: string, bg: string) => isDark(bg) === isDark((ROLES[slug] ?? sharedRoles(slug)).bg)

export function roleColorCss(slug: string, site: Church['site']) {
  if (!site || !(site.bg || site.ink || site.dark)) return ''
  const d = ROLES[slug] ?? sharedRoles(slug)
  const light = !isDark(d.bg)
  const out: string[] = []
  const bg = site.bg && backgroundFits(slug, site.bg) ? site.bg : null
  const page = bg ?? d.bg
  // Text has to read on the page (4.5 to 1, the accessibility minimum), and where it doubles as the dark panels
  // it has to carry white text comfortably too.
  let ink = site.ink ? readable(site.ink, page, 4.5) : bg ? readable(d.ink, page, 4.5) : null
  if (ink && d.panel && light) ink = readable(ink, '#FFFFFF', 7)
  if (bg) out.push(...d.bgVars.map((v) => `${v}:${bg}`), `${d.bg2}:${mix(bg, ink ?? d.ink, 0.07)}`)
  // A dark design's cards sit a step lighter than its background (Overflow).
  if (bg && !light && NAMED.includes(d.root)) out.push(`--card:${mix(bg, '#FFFFFF', 0.09)}`)
  if (ink) out.push(...d.inkVars.map((v) => `${v}:${ink}`), `${d.muted}:${readable(mix(ink, page, 0.25), page, 4.5)}`, `${d.line}:${ink}26`)
  if (site.dark && light) {
    const deep = readable(site.dark, '#FFFFFF', 7)
    // Where one color is both text and panels, the text choice wins; the dark choice still sets any second dark shade.
    out.push(...d.darkVars.filter((v) => !(ink && d.inkVars.includes(v))).map((v, i) => `${v}:${i ? mix(deep, '#FFFFFF', 0.08) : deep}`))
    if (slug === 'lantern') out.push(`--navy2:${mix(deep, '#FFFFFF', 0.1)}`)
    // The tinted shade over header photos follows the dark choice (Riverbend, Summit).
    if (slug === 'riverbend' || slug === 'summit') out.push(`--shade:${darken(deep, 0.5)}`)
    if (NAMED.includes(d.root)) out.push(`--on-dark:#FFFFFF`)
  }
  return out.length ? `${d.root}{${out.join(';')}}` : ''
}
