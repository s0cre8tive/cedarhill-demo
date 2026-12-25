/**
 * The twelve ready-made designs. On a church's own site they are twelve looks for one church. On the demo each
 * design is shown as its own sample church (src/churches/churches.ts).
 * "cedar" is the original Cedar Hill design (src/app/(frontend)/Home.tsx). "lantern" and "meadow" have their own
 * layouts (src/looks/Lantern.tsx, Meadow.tsx). The other six still share one layout (src/looks/Look.tsx) and take their colors,
 * type and hero from the template's own stylesheet.
 * No server-only imports here, so the request proxy can read it.
 */
export type LookSlug = 'cedar' | 'lantern' | 'meadow' | 'hearth' | 'summit' | 'riverbend' | 'daybreak' | 'renew' | 'overflow' | 'bloom' | 'anthem' | 'mosaic'
export type Tier = 'Care' | 'Growth' | 'Social'

export type Look = {
  slug: LookSlug
  name: string
  tier: Tier
  blurb: string
  hero: 'cedar' | 'arch' | 'collage' | 'stats' | 'journal' | 'photo' | 'video' | 'polaroid' | 'poster'
  events: 'rows' | 'cards'
  ministries: 'rows' | 'circles' | 'grid'
  ministriesDark?: boolean
  eventsAlt?: boolean
}

export const LOOKS: Look[] = [
  { slug: 'cedar', name: 'Cedar', tier: 'Care', blurb: 'Bold type over a full-screen photo slideshow', hero: 'cedar', events: 'cards', ministries: 'grid' },
  { slug: 'lantern', name: 'Lantern', tier: 'Care', blurb: 'Script lettering, a rotating arched photo and pop-up forms', hero: 'arch', events: 'rows', ministries: 'rows', eventsAlt: true },
  { slug: 'meadow', name: 'Meadow', tier: 'Care', blurb: 'Friendly and green, with round photos that change and rolling hills', hero: 'collage', events: 'cards', ministries: 'circles', eventsAlt: true },
  { slug: 'hearth', name: 'Hearth', tier: 'Care', blurb: 'Warm clay and cream, a full-window photo header and thin serif type', hero: 'photo', events: 'cards', ministries: 'grid' },
  { slug: 'summit', name: 'Summit', tier: 'Growth', blurb: 'Big and confident, with numbers up top', hero: 'stats', events: 'rows', ministries: 'grid', ministriesDark: true, eventsAlt: true },
  { slug: 'riverbend', name: 'Riverbend', tier: 'Growth', blurb: 'Reads like a journal, for teaching churches', hero: 'journal', events: 'cards', ministries: 'rows', eventsAlt: true },
  { slug: 'daybreak', name: 'Daybreak', tier: 'Growth', blurb: 'Full-screen photo slideshow, centered', hero: 'photo', events: 'cards', ministries: 'grid', eventsAlt: true },
  { slug: 'renew', name: 'Renew', tier: 'Growth', blurb: 'White, black and royal blue, with a page for every campus and ministry', hero: 'photo', events: 'cards', ministries: 'grid' },
  { slug: 'overflow', name: 'Overflow', tier: 'Social', blurb: 'Dark and loud, with a full-screen header', hero: 'video', events: 'cards', ministries: 'grid' },
  { slug: 'bloom', name: 'Bloom', tier: 'Social', blurb: 'Joyful, with snapshot photos and stickers', hero: 'polaroid', events: 'cards', ministries: 'circles' },
  { slug: 'anthem', name: 'Anthem', tier: 'Social', blurb: 'Poster type and a scrolling ticker', hero: 'poster', events: 'rows', ministries: 'rows', ministriesDark: true },
  { slug: 'mosaic', name: 'Mosaic', tier: 'Social', blurb: 'Cream, berry and saffron tiles, with a page for every ministry', hero: 'photo', events: 'cards', ministries: 'grid' },
]

export const LOOK_COOKIE = 'kk_look'
export const asLook = (v: unknown): LookSlug | null => {
  const s = String(v ?? '').trim().toLowerCase()
  return (LOOKS.find((l) => l.slug === s)?.slug as LookSlug | undefined) ?? null
}
export const lookBySlug = (slug: LookSlug) => LOOKS.find((l) => l.slug === slug)!
