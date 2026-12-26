import { cache } from 'react'
import { headers } from 'next/headers'
import { currentChurch } from '../churches/current'
import { getPayloadClient, getSiteInfo } from './site'
import { STARTER_EXTRAS } from './starterExtras'
import { SAMPLE } from './starter'

/**
 * What search engines, AI tools and link previews are told about this church. One source for the page
 * head, the church details Google reads (JSON-LD), the sitemap and robots.txt, so every design gets them.
 * These are the things Kingdom Kit's own website check looks for.
 */

/** This site's public address, without a trailing slash. */
export async function siteBase(): Promise<string> {
  const set = process.env.NEXT_PUBLIC_SERVER_URL
  if (set) return set.replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  return `${h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')}://${host}`
}

export const siteFacts = cache(async () => {
  const [church, { info }, payload, base] = await Promise.all([currentChurch(), getSiteInfo(), getPayloadClient(), siteBase()])
  const [extras, brand, heroes] = await Promise.all([
    payload.findGlobal({ slug: 'site-extras', depth: 0 }),
    payload.findGlobal({ slug: 'brand', depth: 0 }),
    church.fromSetup ? payload.find({ collection: 'media', where: { spot: { equals: 'hero' } }, sort: '-createdAt', limit: 6, depth: 0 }) : null,
  ])
  // A church's own site never repeats the sample links it started with.
  const S = STARTER_EXTRAS as Record<string, unknown>
  const socials = (['facebook', 'instagram', 'youtube', 'tiktok'] as const)
    .map((k) => extras[k])
    .filter((v, i): v is string => Boolean(v) && !(church.fromSetup && v === S[['facebook', 'instagram', 'youtube', 'tiktok'][i]]))
  const abs = (u?: string | null) => (u ? (u.startsWith('http') ? u : `${base}${u}`) : undefined)
  // Link previews: the church's own header photo. A sample church uses the picture of its design.
  const own = heroes?.docs.find((p) => p.url && !(p.mimeType ?? '').startsWith('video/') && !String(p.filename ?? '').startsWith(SAMPLE.photoPrefix))
  const image = abs(own?.url) ?? (church.fromSetup ? undefined : `${base}/looks/${church.slug}.jpg`)
  const logo = church.logo && 'onLight' in church.logo ? abs(church.logo.onLight) : undefined
  const analyticsId = /^G-[A-Z0-9]{6,14}$/.test(String(brand.analyticsId ?? '').trim()) ? String(brand.analyticsId).trim() : ''
  return { church, info, base, socials, image, logo, analyticsId }
})

/** The church's details in the format Google reads, so maps and AI answers can tell it is a church. */
export async function churchJsonLd(): Promise<string> {
  const { church, info, base, socials, image, logo } = await siteFacts()
  const [city, rest] = (info.cityLine || '').split(',').map((s) => s.trim())
  const [region, zip] = (rest || '').split(/\s+/)
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Church',
    name: church.name,
    url: base,
    description: church.lede || undefined,
    telephone: info.phone || undefined,
    email: info.email || undefined,
    image,
    logo,
    address: info.street ? { '@type': 'PostalAddress', streetAddress: info.street, addressLocality: city || undefined, addressRegion: region || undefined, postalCode: zip || undefined } : undefined,
    sameAs: socials.length ? socials : undefined,
    event: info.services.length
      ? info.services.slice(0, 6).map((s) => ({ '@type': 'Event', name: s.name, description: [s.day, s.time].filter(Boolean).join(' at '), eventSchedule: { '@type': 'Schedule', byDay: s.day || undefined, startTime: s.time } }))
      : undefined,
  }
  // "<" is escaped so nothing a church types can close the script tag.
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
