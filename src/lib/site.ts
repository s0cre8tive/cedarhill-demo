import { kitPackage } from './package'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Media } from '@/payload-types'
import { OLD_SAMPLE_ANNOUNCEMENTS, SAMPLE, STARTER_ANNOUNCEMENT, STOCK, stockUrl, type StockKey } from './starter'
import type { Where } from 'payload'
import { ownOnly } from '../collections/sample'
import { SAMPLE_EXTRAS } from './starterExtras'
import { portraitFor } from './portraits'
import { LEAD_PASTORS } from './starter'
import { currentChurch, usesSavedDetails } from '../churches/current'
import { pinnedPackage } from './packageView'
import { asLook, type LookSlug } from '../looks/looks'
import { esText, inDenominationWords, localize } from './lang'
import { ensureSpanishLater, primeSpanish } from './spanish'
import { getLang } from './langServer'
import { cache } from 'react'
import { siteBlocks, sitePages, sitePlan } from './wordingServer'
import { isEmptyBlock, type Block } from './blocks'
import { has } from './packageView'
import { viewPackage } from './viewPackage'
import { VIDEO_LOOKS } from '../looks/videoLooks'
import { textTile, tileColors } from './textTile'
import { THEMES } from '../looks/theme'
import type { ShownBlock } from '../looks/Added'

export type Photo = { url: string; alt: string; caption?: string | null }
/** One item in a header that can play video: a photo or a short clip. */
export type HeaderMedia = { kind: 'image' | 'video'; url: string; alt: string }
export type Service = { name: string; day?: string | null; time: string; note?: string | null }

export type SiteInfo = {
  services: Service[]
  street: string
  cityLine: string
  phone: string
  phoneHref: string
  email: string
  givingLink: string
  /** The church's own giving provider link, when its Give buttons open the Give page on its own site. */
  givingProvider: string
  liveLink: string
  mapLink: string
  /** The design staff picked in the dashboard. */
  look: LookSlug
}

export type Announcement = {
  message: string
  linkText?: string | null
  linkUrl?: string | null
} | null

export const photo = (m: unknown, size: 'card' | 'large' = 'large'): Photo | null => {
  if (!m || typeof m !== 'object') return null
  const media = m as Media
  const url = media.sizes?.[size]?.url || media.url
  if (!url) return null
  return { url, alt: media.alt || '', caption: media.caption }
}

/** Used only when nobody has uploaded a photo for that spot yet. */
const stock = (key: StockKey, w = 2000, caption?: string): Photo => ({
  url: stockUrl(key, w),
  alt: STOCK[key].alt,
  caption,
})

export async function getPayloadClient() {
  return getPayload({ config })
}

/**
 * Page data in the visitor's language. Wording with no Spanish yet is shown as written, and the site writes its
 * Spanish once the page has been sent (lib/spanish.ts). `names` lists names the pages show through t().
 */
export async function inLanguage<V>(data0: V, names?: (d: V) => string[]): Promise<V> {
  // Demo: sample content is shown in the denomination the visitor picked. A church's own content is left alone.
  const seen = await currentChurch()
  const data = seen.tradition && !seen.fromSetup && !pinnedPackage() ? inDenominationWords(data0, seen.tradition) : data0
  const lang = await getLang()
  if (lang !== 'es') return data
  const payload = await getPayloadClient()
  await primeSpanish(payload)
  const missing: string[] = []
  const out = localize(data, lang, (s) => missing.push(s))
  for (const n of names?.(data) ?? []) if (esText(n) === n) missing.push(n)
  await ensureSpanishLater(payload, missing)
  return out
}

/** The church's details and announcement, in the visitor's language. */
export async function getSiteInfo(): Promise<{ info: SiteInfo; announcement: Announcement }> {
  return inLanguage(await siteInfoRaw(), (d) => d.info.services.map((x) => x.name))
}
async function siteInfoRaw(): Promise<{ info: SiteInfo; announcement: Announcement }> {
  const payload = await getPayloadClient()
  const [ci, an, church] = await Promise.all([
    payload.findGlobal({ slug: 'church-info' }),
    payload.findGlobal({ slug: 'announcement' }),
    currentChurch(),
  ])

  // The back office is the source. The church's setup answers fill anything left blank.
  // (Demo: sample churches other than Cedar Hill show their own saved details. See churches/current.ts.)
  const saved = usesSavedDetails(church)
  const typed: Service[] = (ci.services || [])
    .filter((s) => s?.name && s?.time)
    .map((s) => ({ name: s.name, day: s.day, time: s.time, note: s.note }))
  const services = saved || !typed.length ? church.services : typed
  // An online-only church has no street address: where an address would be, the site says it meets online and
  // names its web address, and "Get directions" (reworded in wordingServer) goes there.
  const liveLink = ci.liveLink || ''
  const typedGive = ci.givingLink && !/example\.com/i.test(ci.givingLink) ? ci.givingLink : ''
  // Embark and Cathedral: Give buttons open the church's own Give page, and the provider's form opens from there.
  const giveHere = Boolean(church.fromSetup && typedGive && (ci as { givingOnSite?: boolean | null }).givingOnSite && kitPackage() === 'cathedral')
  const online = Boolean(church.onlineOnly && liveLink)
  const host = online ? liveLink.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '') : ''
  const street = online ? 'We meet online' : (!saved && ci.street) || (church.onlineOnly ? '' : church.street)
  const cityLine = online ? host : (!saved && ci.cityLine) || (church.onlineOnly ? '' : church.cityLine)
  // A church's own site never borrows the sample phone number: left blank, it is left out.
  const phone = (!saved && ci.phone) || (church.fromSetup ? '' : church.phone)
  const digits = phone.replace(/\D/g, '')

  const info: SiteInfo = {
    services,
    street,
    cityLine,
    phone,
    phoneHref: `tel:+${digits.length === 10 ? '1' + digits : digits}`,
    email: saved ? church.email : (ci as { email?: string | null }).email || '',
    // A sample church's Give button opens the demo's sample giving page. A real church's opens its own link, or nothing.
    givingLink: church.fromSetup ? (giveHere ? '/give' : typedGive) : (!saved && typedGive) || '/give',
    givingProvider: giveHere ? typedGive : '',
    liveLink,
    mapLink: online ? liveLink : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${street} ${cityLine}`)}`,
    look: asLook((ci as { look?: string | null }).look) ?? 'cedar',
  }

  const expired = an.hideAfter
    ? new Date(an.hideAfter).setHours(23, 59, 59, 999) < Date.now()
    : false
  const isSample = an.message === STARTER_ANNOUNCEMENT.message || OLD_SAMPLE_ANNOUNCEMENTS.includes(an.message ?? '')
  // The demo's banner looks after itself: if the saved one has ended, or names a day that has passed, the
  // sample churches fall back to the standing sample, so a demo never shows a stale announcement.
  const staleDemo = !church.fromSetup && !pinnedPackage() && Boolean(an.show) && (expired || namesPastDay(an.message ?? ''))
  const announcement: Announcement =
    // A church's own site never shows the sample banner.
    staleDemo
      ? { message: STARTER_ANNOUNCEMENT.message, linkText: STARTER_ANNOUNCEMENT.linkText, linkUrl: STARTER_ANNOUNCEMENT.linkUrl }
      : !an.show || !an.message || expired || (church.fromSetup && isSample)
      ? null
      : isSample
        ? { message: STARTER_ANNOUNCEMENT.message, linkText: STARTER_ANNOUNCEMENT.linkText, linkUrl: STARTER_ANNOUNCEMENT.linkUrl }
        : { message: an.message, linkText: an.linkText, linkUrl: an.linkUrl }

  return { info, announcement }
}

const MINISTRY_STOCK: Record<string, StockKey> = {
  'Cedar Kids': 'kids',
  'Cedar Youth': 'youth',
  'Worship & Arts': 'band',
  'Small Groups': 'groups',
  'Prayer Team': 'prayer',
  'Neighbors Outreach': 'outreach',
}

/** The sections a church added, with each photo looked up in Photos. A section with nothing to show is left out. */
export async function shownBlocks(list: Block[], keepEmpty = false): Promise<ShownBlock[]> {
  // Staff see a section that is still empty (as a note saying so), so they can find it and fill it in. Visitors do not.
  const blocks = list.filter((b) => keepEmpty || !isEmptyBlock(b))
  const ids = [...new Set(blocks.flatMap((b) => [b.photo, ...(b.photos ?? []), ...(b.people ?? []).map((p) => p.photo)]).filter((id): id is string | number => id != null && id !== ''))]
  if (!ids.length) return blocks.map((b) => ({ ...b, shot: null, shots: [], faces: (b.people ?? []).map((p) => ({ name: p.name, role: p.role ?? '', shot: null })) }))
  const payload = await getPayloadClient()
  const found = await payload.find({ collection: 'media', where: { id: { in: ids } }, limit: ids.length, depth: 0, pagination: false }).catch(() => ({ docs: [] }))
  const byId = new Map(found.docs.map((m) => [String(m.id), m]))
  const shot = (id: string | number | null | undefined, size: 'card' | 'large') => (id == null ? null : photo(byId.get(String(id)), size))
  return blocks
    .map((b) => ({
      ...b,
      shot: shot(b.photo, 'large'),
      shots: (b.photos ?? []).map((id) => shot(id, 'large')).filter((p): p is Photo => Boolean(p)),
      faces: (b.people ?? []).map((p) => ({ name: p.name, role: p.role ?? '', shot: shot(p.photo, 'card') })),
    }))
    .filter((b) => keepEmpty || b.type !== 'gallery' || b.shots.length > 0)
}

/** True for signed-in staff looking at their own site (the people who get "Edit this page"). */
export const staffViewing = cache(async () => {
  const { siteEditor } = await import('./siteEditorServer')
  return Boolean((await siteEditor(await currentChurch()))?.ready)
})

/** The church's own pages, when the plan in view includes pages. */
export const ownPages = cache(async () => {
  const church = await currentChurch()
  if (!church.fromSetup || !has(await viewPackage(), 'pages')) return []
  return sitePages(church)
})
/** The ones that belong in the menu: name and address only. */
export const menuPages = async () => (await ownPages()).filter((p) => p.menu).map((p) => ({ slug: p.slug, title: p.title }))

/**
 * Sections a church's own site leaves out (nothing in them yet, or switched off), by the names the designs
 * use for them in links. The menu and footer leave out the links that would lead to them.
 */
export const goneAnchors = cache(async (): Promise<string[]> => {
  const church = await currentChurch()
  if (!church.fromSetup) return []
  try {
    const payload = await getPayloadClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const n = (collection: 'events' | 'ministries' | 'sermons' | 'leaders' | 'articles', field: string, names: readonly string[], more: Where[] = []) =>
      payload.count({ collection, where: { and: [ownOnly(field, names), ...more] } }).then((r) => r.totalDocs)
    const [events, ministries, sermons, leaders, articles, plan] = await Promise.all([
      n('events', 'title', SAMPLE.events, [{ date: { greater_than_equal: today.toISOString() } }, { approval: { not_equals: 'pending' } }]),
      n('ministries', 'name', SAMPLE.ministries),
      n('sermons', 'title', SAMPLE.sermons),
      n('leaders', 'name', SAMPLE.leaders),
      n('articles', 'title', SAMPLE_EXTRAS.articles),
      sitePlan(church),
    ])
    return [
      ...plan.hidden.filter((k) => !k.startsWith('x-')),
      ...(church.about.paragraphs.length ? [] : ['about']),
      ...(events ? [] : ['events', 'calendar', 'coming-up']),
      ...(ministries ? [] : ['ministries']),
      ...(sermons ? [] : ['watch', 'sermon', 'sermons', 'message', 'library']),
      ...(leaders ? [] : ['pastors']),
      ...(articles ? [] : ['articles', 'journal']),
    ]
  } catch {
    return []
  }
})

/** The design's own dark, main and highlight colors, for a church that has not chosen its own. */
export const ownDesignColors = (slug: string) => {
  const t = THEMES[slug as keyof typeof THEMES]
  return t ? { ink: t.ink, link: t.link, acc: t.acc } : { ink: '#1C1633', link: '#5B3FD9', acc: '#FFB08A' }
}

/** Everything the home page shows, in the visitor's language. */
export async function getHomeData() {
  return inLanguage(await homeDataRaw(), (d) => [...d.ministries.map((m) => m.name), ...d.info.services.map((x) => x.name)])
}
async function homeDataRaw() {
  const payload = await getPayloadClient()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // A church's own site leaves out the sample pastors, ministries, events and sermons it started with.
  const mine = (await currentChurch()).fromSetup
  const own = (field: string, names: readonly string[]) => (mine ? [ownOnly(field, names)] : [])
  const [church, { info, announcement }, events, sermons, leaders, ministries, photos] = await Promise.all([
    currentChurch(),
    siteInfoRaw(),
    payload.find({
      collection: 'events',
      where: {
        and: [
          { date: { greater_than_equal: today.toISOString() } },
          { approval: { not_equals: 'pending' } },
          ...own('title', SAMPLE.events),
        ],
      },
      sort: 'date',
      limit: 6,
      depth: 2,
    }),
    payload.find({ collection: 'sermons', where: { and: own('title', SAMPLE.sermons) }, sort: '-date', limit: 3, depth: 0 }),
    payload.find({ collection: 'leaders', where: { and: own('name', SAMPLE.leaders) }, sort: 'order', limit: 12, depth: 1 }),
    payload.find({ collection: 'ministries', where: { and: own('name', SAMPLE.ministries) }, sort: 'order', limit: 12, depth: 1 }),
    payload.find({
      collection: 'media',
      where: { spot: { not_equals: 'library' } },
      sort: '-createdAt',
      limit: 60,
      depth: 0,
    }),
  ])

  // A church's own site never borrows a stock photo for something of its own: with no photo it gets a tile of
  // words in the church's colors. The sample churches keep their stock photos.
  const tiles = church.fromSetup ? tileColors(church.site, ownDesignColors(church.slug)) : null
  const isClip = (p: { mimeType?: string | null }) => (p.mimeType ?? '').startsWith('video/')
  const canVideo = has(await viewPackage(), 'headerVideo')
  // A video clip can only be used by a header that plays video, so every photo spot skips clips.
  const spot = (s: string) => photo(photos.docs.find((p) => p.spot === s && !isClip(p)))
  const gallery = photos.docs
    .filter((p) => p.spot === 'gallery')
    .slice(0, 3)
    .map((p) => photo(p, 'large'))
  const galleryFallback = [
    stock('congregation', 1600, `Sunday mornings at ${church.short}`),
    stock('laughing', 1600, 'Coffee after service'),
    stock('door', 1600, 'Come on in — the door is open'),
  ]

  return {
    church,
    /** The church's own section order and switched-off sections (Edit this page). Empty = as designed. */
    plan: await sitePlan(church).then(async (p) => ({
      ...p,
      blocks: await shownBlocks(await siteBlocks(church), await staffViewing()),
      // A set-up church that left About empty has no About section, rather than an empty one. (Riverbend's
      // invitation band is the sentence under the headline plus the end of About: empty when both are.)
      hidden: [
        ...p.hidden,
        ...(church.fromSetup && !church.about.paragraphs.length ? ['about', ...(church.lede ? [] : ['invite'])] : []),
        // The same for a calendar or ministries list with nothing of the church's own in it yet (the names each design uses).
        ...(church.fromSetup && !events.docs.length ? ['events', 'calendar', 'coming-up'] : []),
        ...(church.fromSetup && !ministries.docs.length ? ['ministries'] : []),
      ],
    })),
    /** Pages the church added that belong in the menu (Growth and Embark). */
    pages: await menuPages(),
    /** True on the shared demo, false on a real church's site (KIT_PACKAGE set). */
    demo: !pinnedPackage(),
    info,
    announcement,
    events: events.docs.map((e, i) => ({
      id: String(e.id),
      title: e.title,
      date: e.date,
      time: e.time || '',
      location: e.location || '',
      details: e.details || '',
      link: e.link || '',
      signUp: Boolean(e.signUp),
      flyer: photo(e.flyer, 'card'),
      ministry: typeof e.ministry === 'object' && e.ministry ? e.ministry.name : '',
      // Card image: flyer, then the ministry's photo, then a stock photo.
      image:
        photo(e.flyer, 'card') ??
        (typeof e.ministry === 'object' && e.ministry ? photo(e.ministry.photo, 'card') : null) ??
        (tiles ? textTile(e.title, tiles, i) : stock(['congregation', 'laughing', 'outreach', 'door'][i % 4] as StockKey, 900)),
    })),
    sermons: sermons.docs.map((s) => ({
      id: String(s.id),
      title: s.title,
      preacher: s.preacher || '',
      date: s.date,
      video: s.video || '',
      scripture: s.scripture || '',
      summary: s.summary || '',
    })),
    leaders: usesSavedDetails(church)
      ? church.pastors.map((p, i) => ({ id: `saved-${i}`, name: p.name, title: p.title, bio: p.bio, story: '', photo: (p.photo ? { url: p.photo.src, alt: p.photo.alt } : null) as Photo | null }))
      : leaders.docs.map((raw) => {
      // Older demos saved the lead pastor as "Pastor Renee Walker". Show the current version instead.
      const legacy = raw.name === 'Pastor Renee Walker'
      const l = legacy ? { ...raw, ...LEAD_PASTORS, photo: null } : raw
      return {
        id: String(l.id),
        name: l.name,
        title: l.title || '',
        bio: l.bio || '',
        story: (l as { story?: string | null }).story || '',
        // Demo pastors fall back to their built-in portrait until a photo is uploaded.
        photo:
          photo(l.photo, 'card') ??
          ((p) => (p ? { url: `/demo/${p.file}`, alt: p.alt } : null))(portraitFor(l.name)),
      }
    }),
    ministries: ministries.docs.map((m, i) => ({
      id: String(m.id),
      name: m.name,
      tagline: m.tagline || '',
      meets: m.meets || '',
      about: m.about || '',
      leaderName: m.leaderName || '',
      photo:
        photo(m.photo, 'card') ??
        (tiles ? textTile(m.name, tiles, i) : MINISTRY_STOCK[m.name] ? stock(MINISTRY_STOCK[m.name], 900) : null),
    })),
    photos: {
      hero: spot('hero') ?? stock('hero'),
      // Header slideshow: newest 3 "hero" photos, topped up with stock photos.
      heroes: [
        ...photos.docs
          .filter((p) => p.spot === 'hero' && !isClip(p))
          .slice(0, 3)
          .map((p) => photo(p, 'large')),
        stock('hero'),
        stock('congregation'),
        stock('band'),
      ]
        .filter((p): p is Photo => Boolean(p))
        .slice(0, 3),
      // Growth and Embark: the newest header video, on the designs whose header is one large photo.
      heroVideo: canVideo && VIDEO_LOOKS.includes(church.slug) ? (photos.docs.find((p) => p.spot === 'heroVideo')?.url ?? null) : null,
      // For designs whose header plays several pictures or clips in turn (Daybreak, Bloom, Overflow): the header
      // video from the setup first, then the newest header uploads, photos and clips alike. Clips need Growth or Embark.
      heroMedia: photos.docs
        .filter((p) => (p.spot === 'hero' || p.spot === 'heroVideo') && (canVideo || !isClip(p)))
        .sort((a, b) => Number(b.spot === 'heroVideo') - Number(a.spot === 'heroVideo'))
        .slice(0, 5)
        .map((p): HeaderMedia | null => {
          const url = isClip(p) ? p.url : p.sizes?.large?.url || p.url
          return url ? { kind: isClip(p) ? 'video' : 'image', url, alt: p.alt || '' } : null
        })
        .filter((m): m is HeaderMedia => Boolean(m)),
      visit: spot('visit') ?? stock('welcome', 1400),
      sermon: spot('sermon') ?? stock('bible', 1400),
      gallery: [0, 1, 2].map((i) => gallery[i] ?? galleryFallback[i]),
    },
  }
}

export type HomeData = Awaited<ReturnType<typeof getHomeData>>


const MONTHS3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/** True when a line names a month and day ("Nov 14", "December 24") that fell more than a day ago and within the last four months. An older-looking date is read as next year's. */
export function namesPastDay(text: string, now = new Date()): boolean {
  for (const m of text.toLowerCase().matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/g)) {
    const day = Number(m[2])
    if (day < 1 || day > 31) continue
    const d = new Date(now.getFullYear(), MONTHS3.indexOf(m[1]), day, 23, 59)
    const ago = (now.getTime() - d.getTime()) / 86_400_000
    // This year's date has just passed, or it was late last year and we are early in this one.
    if ((ago > 1 && ago < 120) || (ago < -245 && ago + 365 > 1)) return true
  }
  return false
}
