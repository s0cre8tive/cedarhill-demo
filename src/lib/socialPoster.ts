import type { Payload } from 'payload'
import { pinnedPackage } from './packageView'

/**
 * Automatic posting for the social post planner, through a posting service (Ayrshare).
 *
 * It is on only when the site has the service's key in its settings (AYRSHARE_API_KEY, added in Vercel by the
 * account owner; never typed into chat or code) and the site is a church's own (not the public demo). The church
 * presses Connect Facebook and Instagram on the planner, which makes its profile at the service and opens the
 * service's page for linking its accounts. With no key, the planner stays copy-and-post by hand.
 *
 * An approved post is handed to the service with its time, and the service publishes it then, on Facebook and
 * Instagram: a post, a carousel (2 to 10 photos), a reel (one video) or a story (one photo or video, no words).
 * TikTok and YouTube are left to post by hand.
 */
const ROOT = 'https://api.ayrshare.com/api'
const API = `${ROOT}/post`
export const posterMock = () => process.env.SOCIAL_POSTER_MOCK === '1' && process.env.NODE_ENV !== 'production'
const mock = posterMock
/** The public demo is shared by every visitor, so nothing there is ever really connected or posted. */
export const onDemo = () => !pinnedPackage() && !mock()
/** The posting service is switched on for this site (its key is in the site's settings). */
export const posterReady = () => (Boolean(process.env.AYRSHARE_API_KEY) && !onDemo()) || mock()

const stored = async (payload: Payload) => {
  try {
    return ((await payload.findGlobal({ slug: 'social-connection' as never, overrideAccess: true })) ?? {}) as { profileKey?: string | null; title?: string | null }
  } catch {
    return {}
  }
}
/** The key of this church's profile at the service: from the site's settings, or made by the Connect button. */
export const profileKeyOf = async (payload: Payload) => process.env.AYRSHARE_PROFILE_KEY || (await stored(payload)).profileKey || ''
const headers = (profileKey?: string) => ({
  Authorization: `Bearer ${process.env.AYRSHARE_API_KEY}`,
  'Content-Type': 'application/json',
  ...(profileKey ? { 'Profile-Key': profileKey } : {}),
})

export type Linked = { on: boolean; demo: boolean; hasProfile: boolean; facebook: boolean; instagram: boolean; unknown?: boolean }
/** Which of the church's accounts are linked right now. */
export async function linkedAccounts(payload: Payload): Promise<Linked> {
  const base = { on: posterReady(), demo: onDemo(), hasProfile: false, facebook: false, instagram: false }
  if (!base.on) return base
  const key = await profileKeyOf(payload)
  if (!key) return base
  if (mock()) return { ...base, hasProfile: true, facebook: key.includes('linked'), instagram: key.includes('linked') }
  try {
    const res = await fetch(`${ROOT}/user`, { headers: headers(key), signal: AbortSignal.timeout(8000), cache: 'no-store' })
    const j = (await res.json().catch(() => null)) as { activeSocialAccounts?: string[] } | null
    if (!res.ok || !j) return { ...base, hasProfile: true, unknown: true }
    const have = (j.activeSocialAccounts ?? []).map((x) => String(x).toLowerCase())
    return { ...base, hasProfile: true, facebook: have.includes('facebook'), instagram: have.includes('instagram') }
  } catch {
    return { ...base, hasProfile: true, unknown: true }
  }
}

/**
 * The page where a church signs in to Facebook and Instagram and links them. Made fresh each time (it lasts a
 * few minutes). The first press also makes the church's profile at the service and keeps its key.
 */
export async function connectLink(payload: Payload, churchName: string): Promise<{ url?: string; error?: string }> {
  if (onDemo()) return { error: 'This is the demo, so nothing is really connected here. On your church’s own site, this button links your Facebook page and your Instagram.' }
  if (!posterReady()) return { error: 'Posting by itself is not switched on for this site yet. Kingdom Kit turns it on; then this button links your Facebook page and your Instagram.' }
  let key = await profileKeyOf(payload)
  if (mock()) {
    await payload.updateGlobal({ slug: 'social-connection' as never, data: { profileKey: 'mock-linked', title: churchName } as never, overrideAccess: true })
    return { url: '/admin/planner?connected=1' }
  }
  try {
    if (!key) {
      const make = async (title: string) => {
        const res = await fetch(`${ROOT}/profiles`, { method: 'POST', headers: headers(), body: JSON.stringify({ title }), signal: AbortSignal.timeout(15000) })
        return (await res.json().catch(() => null)) as { profileKey?: string; code?: number; message?: string } | null
      }
      const title = (churchName || 'Church').slice(0, 60)
      let j = await make(title)
      // The service wants every profile's name to be different.
      if (!j?.profileKey && j?.code === 146) j = await make(`${title} ${Date.now().toString(36).slice(-5)}`)
      if (!j?.profileKey) return { error: `The posting service could not set up your church: ${String(j?.message ?? 'no answer').slice(0, 160)}` }
      key = j.profileKey
      await payload.updateGlobal({ slug: 'social-connection' as never, data: { profileKey: key, title } as never, overrideAccess: true })
    }
    const site = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')
    const body: Record<string, unknown> = { profileKey: key, allowedSocial: ['facebook', 'instagram'] }
    if (site.startsWith('https://')) body.redirect = `${site}/admin/planner?connected=1`
    // Older accounts at the service also ask for these two; newer ones do not.
    if (process.env.AYRSHARE_DOMAIN) body.domain = process.env.AYRSHARE_DOMAIN
    if (process.env.AYRSHARE_PRIVATE_KEY) body.privateKey = process.env.AYRSHARE_PRIVATE_KEY.replace(/\\n/g, '\n')
    const res = await fetch(`${ROOT}/profiles/generateJWT`, { method: 'POST', headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(15000) })
    const j = (await res.json().catch(() => null)) as { url?: string; message?: string } | null
    if (!res.ok || !j?.url || !/^https:\/\/([a-z0-9-]+\.)*ayrshare\.com[/?]/.test(j.url)) return { error: `The connect page could not be opened: ${String(j?.message ?? `the service answered ${res.status}`).slice(0, 160)}` }
    return { url: j.url }
  } catch {
    return { error: 'The posting service could not be reached. Try again in a few minutes.' }
  }
}

export type PlannedPost = { id?: string | number; kind?: string | null; caption?: string | null; date?: string | null; image?: unknown; images?: unknown; video?: unknown; onFacebook?: boolean | null; onInstagram?: boolean | null; onTikTok?: boolean | null; onYouTube?: boolean | null }
export type Handed = { ok: boolean; id?: string; note: string }

/** The public https address of a photo or video in the library ('' when it has none the service can fetch). */
async function mediaUrl(payload: Payload, item: unknown): Promise<string> {
  if (!item) return ''
  try {
    const m = (typeof item === 'object' ? item : await payload.findByID({ collection: 'media', id: item as string, depth: 0 })) as { url?: string | null } | null
    const u = m?.url || ''
    if (!u) return ''
    const full = /^https?:\/\//.test(u) ? u : `${(process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')}${u}`
    return full.startsWith('https://') || mock() ? full : ''
  } catch {
    return ''
  }
}

const KIND_WORD: Record<string, string> = { post: '', carousel: ' as a carousel', reel: ' as a reel', story: ' as a story' }

/** Hands a post to the service, to go out at its time (or now, if its time has come). Says in plain words what will and won't go. */
export async function handToService(payload: Payload, post: PlannedPost): Promise<Handed> {
  const kind = ['carousel', 'reel', 'story'].includes(String(post.kind)) ? String(post.kind) : 'post'
  const photo = await mediaUrl(payload, post.image)
  const video = await mediaUrl(payload, post.video)
  const photos = kind === 'carousel' ? (await Promise.all((Array.isArray(post.images) ? post.images : []).slice(0, 10).map((x) => mediaUrl(payload, x)))).filter(Boolean) : []
  // What goes with the post, by kind.
  let media: string[] = []
  if (kind === 'post') media = photo ? [photo] : []
  else if (kind === 'carousel') {
    if (photos.length < 2) return { ok: false, note: 'A carousel needs at least two photos. Add them, then approve this again.' }
    media = photos
  } else if (kind === 'reel') {
    if (!video) return { ok: false, note: 'A reel needs a video. Add an MP4, then approve this again.' }
    media = [video]
  } else {
    if (!video && !photo) return { ok: false, note: 'A story needs one photo or one video. Add it, then approve this again.' }
    media = [video || photo]
  }
  const platforms: string[] = []
  const skipped: string[] = []
  if (post.onFacebook) platforms.push('facebook')
  if (post.onInstagram) (media.length ? platforms.push('instagram') : skipped.push('Instagram needs a photo'))
  if (post.onTikTok) skipped.push('TikTok is posted by hand')
  if (post.onYouTube) skipped.push('YouTube is posted by hand')
  const names = platforms.map((p) => p[0].toUpperCase() + p.slice(1)).join(' and ')
  const tail = skipped.length ? ` ${skipped.join('. ')}.` : ''
  if (!platforms.length) return { ok: false, note: `Nothing to post by itself.${tail}` }
  const key = await profileKeyOf(payload)
  if (!key) return { ok: false, note: 'Connect Facebook and Instagram first (the button at the top of the planner). Then approve this again.' }
  const when = post.date ? new Date(post.date) : new Date()
  const later = when.getTime() - Date.now() > 3 * 60 * 1000
  // A story shows no words, so none are sent.
  const body: Record<string, unknown> = { post: kind === 'story' ? '' : String(post.caption ?? ''), platforms, idempotencyKey: `kk-${post.id ?? 'new'}-${when.getTime()}-${kind}-${String(post.caption ?? '').length}-${media.length}` }
  if (media.length) body.mediaUrls = media
  if (kind === 'reel') {
    body.instagramOptions = { shareReelsFeed: true }
    body.faceBookOptions = { reels: true }
  }
  if (kind === 'story') {
    body.instagramOptions = { stories: true }
    body.faceBookOptions = { stories: true }
  }
  if (later) body.scheduleDate = when.toISOString().replace(/\.\d{3}Z$/, 'Z')
  const done = `${later ? 'Scheduled' : 'Sent'} to ${names}${KIND_WORD[kind]}.${tail}`
  if (mock()) return { ok: true, id: `mock-${Date.now()}`, note: done }
  try {
    const res = await fetch(API, { method: 'POST', headers: headers(key), body: JSON.stringify(body), signal: AbortSignal.timeout(20000) })
    const j = (await res.json().catch(() => null)) as { status?: string; id?: string; posts?: Array<{ status?: string; id?: string; errors?: Array<{ message?: string }> }>; errors?: Array<{ message?: string }>; message?: string } | null
    const one = j?.posts?.[0] ?? j
    const id = one?.id || j?.id
    if (res.ok && id && one?.status !== 'error') return { ok: true, id, note: done }
    const why = one?.errors?.[0]?.message || j?.errors?.[0]?.message || j?.message || `the posting service answered ${res.status}`
    return { ok: false, note: `It could not be scheduled: ${String(why).slice(0, 180)}. Post it by hand, or fix it and approve again.` }
  } catch {
    return { ok: false, note: 'The posting service could not be reached. Post it by hand, or approve it again in a few minutes.' }
  }
}

/** Takes back a post that was handed to the service and has not gone out yet. */
export async function takeBack(payload: Payload, id: string): Promise<boolean> {
  if (!id || mock() || id.startsWith('mock-')) return true
  try {
    const res = await fetch(API, { method: 'DELETE', headers: headers(await profileKeyOf(payload)), body: JSON.stringify({ id }), signal: AbortSignal.timeout(15000) })
    return res.ok
  } catch {
    return false
  }
}
