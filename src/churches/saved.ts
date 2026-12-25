import { cache } from 'react'
import { darken, isHex, readable } from './color'
import type { Church } from './churches'

/** The Brand & Church Details answers, as stored in the back office. */
export type SavedBrand = {
  setupDone?: boolean | null
  name?: string | null
  short?: string | null
  town?: string | null
  handle?: string | null
  main?: string | null
  accent?: string | null
  headline1?: string | null
  headline2?: string | null
  lede?: string | null
  aboutTitle?: string | null
  about?: string | null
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
export function fromBrand(base: Church, b: SavedBrand | null): Church {
  if (!b || !(b.name || b.setupDone)) return base
  const name = b.name?.trim() || base.name
  const short = b.short?.trim() || name.replace(/\s+(Church|Chapel|Fellowship|Ministries)$/i, '') || name
  const logo = pic(b.logo)
  const dark = pic(b.logoDark)
  const mark = pic(b.mark)
  const main = isHex(b.main) ? b.main.trim().toUpperCase() : null
  const accent = isHex(b.accent) ? b.accent.trim().toUpperCase() : null
  // The dashboard puts white text on the main color and uses it for links on white, so it has to be dark enough.
  const dash = main ? readable(main, '#FFFFFF') : base.colors.main
  // Sample wording left in place must not name the sample church: swap in this church's own names.
  const own = (text: string) => (b.name ? text.split(base.name).join(name).split(base.short).join(short).split(base.town).join(b.town?.trim() || base.town) : text)
  // A church that has given its name never inherits the sample church's story: wording it left empty
  // falls back to plain lines that are true of any church, until it writes its own.
  const named = Boolean(b.name?.trim())
  const town = b.town?.trim() || 'your community'
  const headline = [b.headline1, b.headline2].map((l) => l?.trim()).filter((l): l is string => Boolean(l))
  const paragraphs = (b.about ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  return {
    ...base,
    name,
    short,
    initials: initials(short),
    town: b.town?.trim() || (named ? '' : base.town),
    handle: b.handle?.trim() || (b.name ? '' : base.handle),
    headline: headline.length ? headline : named ? ['Come as you are.', 'You’re welcome here.'] : base.headline.map(own),
    lede: b.lede?.trim() || (named ? `${name} is a church family in ${town}. Join us this week. We’d love to meet you.` : own(base.lede)),
    about: {
      // 'About {short}' is a line on the Website Wording page, so the church can reword it there too.
      title: b.aboutTitle?.trim() || (named ? 'About {short}' : own(base.about.title)),
      paragraphs: paragraphs.length
        ? paragraphs
        : named
          ? [`${name} is a church in ${town} where people of every age and background worship, grow and serve together.`, 'Whether you’ve been in church all your life or this is your first time, there’s a place for you here.']
          : base.about.paragraphs.map(own),
    },
    // The sample church's selling points, founding line and numbers are facts about the sample, not about this church.
    ...(named ? { reasons: undefined, kicker: undefined, stats: undefined } : {}),
    logo: logo
      ? { mark: mark?.url || logo.url!, onLight: logo.url!, onDark: dark?.url || undefined, tall: Boolean(logo.width && logo.height && logo.height / logo.width > 0.55) }
      : b.name
        ? { mark: mark?.url || '/setup-mark.svg' }
        : base.logo,
    colors: main ? { main: dash, mainDeep: darken(dash, 0.18), ink: base.colors.ink, accent: accent ? readable(accent, '#FFFFFF') : base.colors.accent } : base.colors,
    fromSetup: true,
    site: main || accent ? { main, accent } : undefined,
  }
}

export { cedarColorCss, siteColorCss } from './color-css'
