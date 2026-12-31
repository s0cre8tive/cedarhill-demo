import type { Payload } from 'payload'

/**
 * Automatic posting for the social post planner, through a posting service (Ayrshare).
 *
 * It is on only when the site has the service's key in its settings (AYRSHARE_API_KEY, added in Vercel by the
 * account owner; never typed into chat or code). A church on its own site may also have AYRSHARE_PROFILE_KEY,
 * the key of that church's profile at the service. With no key, the planner stays copy-and-post by hand.
 *
 * An approved post is handed to the service with its time, and the service publishes it then. Facebook and
 * Instagram are sent; Instagram only with a photo. TikTok and YouTube need a video and are left to post by hand.
 */
const API = 'https://api.ayrshare.com/api/post'
const mock = () => process.env.SOCIAL_POSTER_MOCK === '1' && process.env.NODE_ENV !== 'production'
export const posterReady = () => Boolean(process.env.AYRSHARE_API_KEY) || mock()

const headers = () => ({
  Authorization: `Bearer ${process.env.AYRSHARE_API_KEY}`,
  'Content-Type': 'application/json',
  ...(process.env.AYRSHARE_PROFILE_KEY ? { 'Profile-Key': process.env.AYRSHARE_PROFILE_KEY } : {}),
})

export type PlannedPost = { id?: string | number; caption?: string | null; date?: string | null; image?: unknown; onFacebook?: boolean | null; onInstagram?: boolean | null; onTikTok?: boolean | null; onYouTube?: boolean | null }
export type Handed = { ok: boolean; id?: string; note: string }

async function imageUrl(payload: Payload, image: unknown): Promise<string> {
  if (!image) return ''
  try {
    const m = (typeof image === 'object' ? image : await payload.findByID({ collection: 'media', id: image as string, depth: 0 })) as { url?: string | null } | null
    const u = m?.url || ''
    if (!u) return ''
    return /^https:\/\//.test(u) ? u : `${(process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')}${u}`
  } catch {
    return ''
  }
}

/** Hands a post to the service, to go out at its time (or now, if its time has come). Says in plain words what will and won't go. */
export async function handToService(payload: Payload, post: PlannedPost): Promise<Handed> {
  const photo = await imageUrl(payload, post.image)
  const platforms: string[] = []
  const skipped: string[] = []
  if (post.onFacebook) platforms.push('facebook')
  if (post.onInstagram) (photo.startsWith('https://') ? platforms.push('instagram') : skipped.push('Instagram needs a photo'))
  if (post.onTikTok) skipped.push('TikTok needs a video, so post it there by hand')
  if (post.onYouTube) skipped.push('YouTube needs a video, so post it there by hand')
  const names = platforms.map((p) => p[0].toUpperCase() + p.slice(1)).join(' and ')
  const tail = skipped.length ? ` ${skipped.join('. ')}.` : ''
  if (!platforms.length) return { ok: false, note: `Nothing to post by itself.${tail}` }
  const when = post.date ? new Date(post.date) : new Date()
  const later = when.getTime() - Date.now() > 3 * 60 * 1000
  const body: Record<string, unknown> = { post: String(post.caption ?? ''), platforms, idempotencyKey: `kk-${post.id ?? 'new'}-${when.getTime()}-${String(post.caption ?? '').length}` }
  if (photo.startsWith('https://')) body.mediaUrls = [photo]
  if (later) body.scheduleDate = when.toISOString().replace(/\.\d{3}Z$/, 'Z')
  if (mock()) return { ok: true, id: `mock-${Date.now()}`, note: `${later ? 'Scheduled' : 'Sent'} to ${names}.${tail}` }
  try {
    const res = await fetch(API, { method: 'POST', headers: headers(), body: JSON.stringify(body), signal: AbortSignal.timeout(20000) })
    const j = (await res.json().catch(() => null)) as { status?: string; id?: string; posts?: Array<{ status?: string; id?: string; errors?: Array<{ message?: string }> }>; errors?: Array<{ message?: string }>; message?: string } | null
    const one = j?.posts?.[0] ?? j
    const id = one?.id || j?.id
    if (res.ok && id && one?.status !== 'error') return { ok: true, id, note: `${later ? 'Scheduled' : 'Sent'} to ${names}.${tail}` }
    const why = one?.errors?.[0]?.message || j?.errors?.[0]?.message || j?.message || `the posting service answered ${res.status}`
    return { ok: false, note: `It could not be scheduled: ${String(why).slice(0, 180)}. Post it by hand, or fix it and approve again.` }
  } catch {
    return { ok: false, note: 'The posting service could not be reached. Post it by hand, or approve it again in a few minutes.' }
  }
}

/** Takes back a post that was handed to the service and has not gone out yet. */
export async function takeBack(id: string): Promise<boolean> {
  if (!id || mock() || id.startsWith('mock-')) return true
  try {
    const res = await fetch(API, { method: 'DELETE', headers: headers(), body: JSON.stringify({ id }), signal: AbortSignal.timeout(15000) })
    return res.ok
  } catch {
    return false
  }
}
