import { getPayload } from 'payload'
import config from '@payload-config'
import type { Media } from '@/payload-types'
import { STOCK, stockUrl, type StockKey } from './starter'
import { portraitFor } from './portraits'
import { LEAD_PASTORS } from './starter'
import { currentChurch, usesSavedDetails } from '../churches/current'
import { pinnedPackage } from './packageView'
import { asLook, type LookSlug } from '../looks/looks'
import { esText, localize } from './lang'
import { ensureSpanishLater, primeSpanish } from './spanish'
import { getLang } from './langServer'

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
export async function inLanguage<V>(data: V, names?: (d: V) => string[]): Promise<V> {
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
  const street = (!saved && ci.street) || church.street
  const cityLine = (!saved && ci.cityLine) || church.cityLine
  const phone = (!saved && ci.phone) || church.phone
  const digits = phone.replace(/\D/g, '')

  const info: SiteInfo = {
    services,
    street,
    cityLine,
    phone,
    phoneHref: `tel:+${digits.length === 10 ? '1' + digits : digits}`,
    email: saved ? church.email : (ci as { email?: string | null }).email || '',
    givingLink: ci.givingLink || '',
    liveLink: ci.liveLink || '',
    mapLink: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${street} ${cityLine}`)}`,
    look: asLook((ci as { look?: string | null }).look) ?? 'cedar',
  }

  const expired = an.hideAfter
    ? new Date(an.hideAfter).setHours(23, 59, 59, 999) < Date.now()
    : false
  const announcement: Announcement =
    an.show && an.message && !expired
      ? { message: an.message, linkText: an.linkText, linkUrl: an.linkUrl }
      : null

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

/** Everything the home page shows, in the visitor's language. */
export async function getHomeData() {
  return inLanguage(await homeDataRaw(), (d) => [...d.ministries.map((m) => m.name), ...d.info.services.map((x) => x.name)])
}
async function homeDataRaw() {
  const payload = await getPayloadClient()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [church, { info, announcement }, events, sermons, leaders, ministries, photos] = await Promise.all([
    currentChurch(),
    siteInfoRaw(),
    payload.find({
      collection: 'events',
      where: {
        and: [
          { date: { greater_than_equal: today.toISOString() } },
          { approval: { not_equals: 'pending' } },
        ],
      },
      sort: 'date',
      limit: 6,
      depth: 2,
    }),
    payload.find({ collection: 'sermons', sort: '-date', limit: 3, depth: 0 }),
    payload.find({ collection: 'leaders', sort: 'order', limit: 12, depth: 1 }),
    payload.find({ collection: 'ministries', sort: 'order', limit: 12, depth: 1 }),
    payload.find({
      collection: 'media',
      where: { spot: { not_equals: 'library' } },
      sort: '-createdAt',
      limit: 60,
      depth: 0,
    }),
  ])

  const isClip = (p: { mimeType?: string | null }) => (p.mimeType ?? '').startsWith('video/')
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
        stock(['congregation', 'laughing', 'outreach', 'door'][i % 4] as StockKey, 900),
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
      ? church.pastors.map((p, i) => ({ id: `saved-${i}`, name: p.name, title: p.title, bio: p.bio, photo: (p.photo ? { url: p.photo.src, alt: p.photo.alt } : null) as Photo | null }))
      : leaders.docs.map((raw) => {
      // Older demos saved the lead pastor as "Pastor Renee Walker". Show the current version instead.
      const legacy = raw.name === 'Pastor Renee Walker'
      const l = legacy ? { ...raw, ...LEAD_PASTORS, photo: null } : raw
      return {
        id: String(l.id),
        name: l.name,
        title: l.title || '',
        bio: l.bio || '',
        // Demo pastors fall back to their built-in portrait until a photo is uploaded.
        photo:
          photo(l.photo, 'card') ??
          ((p) => (p ? { url: `/demo/${p.file}`, alt: p.alt } : null))(portraitFor(l.name)),
      }
    }),
    ministries: ministries.docs.map((m) => ({
      id: String(m.id),
      name: m.name,
      tagline: m.tagline || '',
      meets: m.meets || '',
      about: m.about || '',
      leaderName: m.leaderName || '',
      photo:
        photo(m.photo, 'card') ??
        (MINISTRY_STOCK[m.name] ? stock(MINISTRY_STOCK[m.name], 900) : null),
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
      // For designs whose header plays video (Daybreak): the newest five header uploads, photos and clips alike.
      heroMedia: photos.docs
        .filter((p) => p.spot === 'hero')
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
