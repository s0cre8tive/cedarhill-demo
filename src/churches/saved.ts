import { cache } from 'react'
import { darken, isHex, readable } from './color'
import type { Church } from './churches'
import { FONTS, fittingFonts } from './fonts'
import { asTradition } from './traditions'

/** The Brand & Church Details answers, as stored in the back office. */
export type SavedBrand = {
  setupDone?: boolean | null
  name?: string | null
  short?: string | null
  town?: string | null
  handle?: string | null
  main?: string | null
  accent?: string | null
  fontHead?: string | null
  fontBody?: string | null
  bg?: string | null
  ink?: string | null
  dark?: string | null
  dashName?: string | null
  dashMain?: string | null
  dashAccent?: string | null
  dashFontHead?: string | null
  dashFontBody?: string | null
  onlineOnly?: boolean | null
  tradition?: string | null
  movingBand?: boolean | null
  published?: boolean | null
  analyticsId?: string | null
  headline1?: string | null
  headline2?: string | null
  lede?: string | null
  aboutTitle?: string | null
  about?: string | null
  beliefsIntro?: string | null
  beliefs?: Array<{ title?: string | null; text?: string | null; refs?: string | null }> | null
  logo?: unknown
  logoDark?: unknown
  mark?: unknown
}

type Pic = { url?: string | null; width?: number | null; height?: number | null }
const pic = (v: unknown): Pic | null => (v && typeof v === 'object' && (v as Pic).url ? (v as Pic) : null)

export const savedBrand = cache(async (): Promise<SavedBrand | null> => {
  try {
    const [{ getPayload }, config] = await Promise.all([import('payload'), import('@payload-config')])
    const payload = await getPayload({ config: config.default })
    return (await payload.findGlobal({ slug: 'brand', depth: 1 })) as SavedBrand
  } catch {
    return null
  }
})

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !/^(the|of|and|at|church|chapel)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || name.slice(0, 2).toUpperCase()

/** A church built from the setup answers, on top of the design's own church for anything left blank. */
export function fromBrand(base: Church, b: SavedBrand | null, design: string = base.slug): Church {
  if (!b || !(b.name || b.setupDone)) return base
  const name = b.name?.trim() || base.name
  const short = b.short?.trim() || name.replace(/\s+(Church|Chapel|Fellowship|Ministries)$/i, '') || name
  const logo = pic(b.logo)
  const dark = pic(b.logoDark)
  const mark = pic(b.mark)
  const main = isHex(b.main) ? b.main.trim().toUpperCase() : null
  const accent = isHex(b.accent) ? b.accent.trim().toUpperCase() : null
  const hexOf = (v?: string | null) => (isHex(v) ? v!.trim().toUpperCase() : null)
  const [bg, ink, deep, dashMain, dashAccent] = [b.bg, b.ink, b.dark, b.dashMain, b.dashAccent].map(hexOf)
  const font = (k?: string | null) => (k && FONTS[k] ? k : null)
  // Only fonts this design offers (see fontsFor): a choice made for another design is set aside, not shown.
  // The design in view decides, not the saved set the church started from, so the choice follows the church to another design.
  const { head, body } = fittingFonts(design, b.fontHead, b.fontBody)
  // The dashboard puts white text on the main color and uses it for links on white, so it has to be dark enough.
  // Sample wording left in place must not name the sample church: swap in this church's own names.
  const own = (text: string) => (b.name ? text.split(base.name).join(name).split(base.short).join(short).split(base.town).join(b.town?.trim() || base.town) : text)
  // A church that has given its name never inherits the sample church's story: wording it left empty
  // falls back to plain lines that are true of any church, until it writes its own.
  const named = Boolean(b.name?.trim())
  const headline = [b.headline1, b.headline2].map((l) => l?.trim()).filter((l): l is string => Boolean(l))
  const paragraphs = (b.about ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return {
    ...base,
    name,
    short,
    initials: initials(short),
    town: b.town?.trim() || (named ? '' : base.town),
    handle: b.handle?.trim() || (b.name ? '' : base.handle),
    // Left blank means left out: no borrowed wording and no filler. The headline is the one exception, because a
    // header with no words reads as broken, so it shows the church's own name until they write one.
    headline: headline.length ? headline : named ? [name] : base.headline.map(own),
    lede: b.lede?.trim() || (named ? '' : own(base.lede)),
    about: {
      // 'About {short}' is a line on the Website Wording page, so the church can reword it there too.
      title: b.aboutTitle?.trim() || (named ? 'About {short}' : own(base.about.title)),
      paragraphs: paragraphs.length ? paragraphs : named ? [] : base.about.paragraphs.map(own),
    },
    // The sample church's selling points, founding line, numbers and phone are facts about the sample, not this church.
    ...(named ? { reasons: undefined, kicker: undefined, stats: undefined, spotlights: undefined, campuses: undefined, online: undefined, promos: undefined, tiles: undefined, phone: '', email: '' } : {}),
    favicon: mark?.url || undefined,
    logo: logo
      ? { mark: mark?.url || logo.url!, onLight: logo.url!, onDark: dark?.url || undefined, tall: Boolean(logo.width && logo.height && logo.height / logo.width > 0.55) }
      : b.name
        ? { mark: mark?.url || '/setup-mark.svg' }
        : base.logo,
    // Dashboard colors: its own where set, otherwise the website's, otherwise the design's.
    colors: (() => {
      const m = dashMain ?? main
      const a = dashAccent ?? accent
      const shade = m ? readable(m, '#FFFFFF') : base.colors.main
      return m || a ? { main: shade, mainDeep: darken(shade, 0.18), ink: base.colors.ink, accent: a ? readable(a, '#FFFFFF') : base.colors.accent } : base.colors
    })(),
    dash: { name: b.dashName?.trim() || null, head: font(b.dashFontHead) ?? head, body: font(b.dashFontBody) ?? body },
    onlineOnly: Boolean(b.onlineOnly),
    tradition: asTradition(b.tradition),
    band: b.movingBand !== false,
    fromSetup: true,
    design,
    beliefs: (() => {
      const items = (b.beliefs ?? []).map((x) => ({ title: x.title?.trim() || '', text: x.text?.trim() || '', refs: (x.refs ?? '').split(/\s*;\s*/).map((r) => r.trim()).filter(Boolean) })).filter((x) => x.text)
      return items.length ? { intro: b.beliefsIntro?.trim() || '', items } : undefined
    })(),
    published: Boolean(b.published),
    site: main || accent || bg || ink || deep || head || body ? { main, accent, bg, ink, dark: deep, head, body } : undefined,
  }
}

export { cedarColorCss, siteColorCss } from './color-css'
