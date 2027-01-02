import crypto from 'crypto'
import type { Payload } from 'payload'
import { pinnedPackage } from './packageView'

/**
 * The welcome desk code: a QR code a guest gets after planning a visit. Someone on the welcome team scans it
 * with a phone camera, and the guest is marked as arrived. The code holds only a link with the request's
 * number and a signature, never a name or an email address. Scanning it does nothing for anyone who is not
 * signed in to the church's back office.
 */
const secret = () => process.env.PAYLOAD_SECRET || ''
export const visitSig = (id: string | number) => crypto.createHmac('sha256', secret()).update(`visit:${id}`).digest('hex').slice(0, 24)
export function visitSigOk(id: string | number, k: unknown) {
  const want = visitSig(id)
  return Boolean(secret()) && typeof k === 'string' && k.length === want.length && crypto.timingSafeEqual(Buffer.from(want), Buffer.from(k))
}
/** The page the guest opens to show the code. */
export const codePage = (site: string, id: string | number) => `${site.replace(/\/$/, '')}/visit-code/${id}?k=${visitSig(id)}`
/** What the code itself says: the page the welcome team lands on when they scan it. */
export const scanLink = (site: string, admin: string, id: string | number) => `${site.replace(/\/$/, '')}${admin}/arrive?v=${id}&k=${visitSig(id)}`

/**
 * A church gets the code once it says it has a welcome team or desk (Welcome emails > Plan a Visit
 * confirmation). The shared demo always shows it, so a church can see it before choosing.
 */
export async function welcomeCodeOn(payload: Payload): Promise<boolean> {
  if (!pinnedPackage()) return true
  const s = (await payload.findGlobal({ slug: 'welcome-series' as never, depth: 0 }).catch(() => null)) as { hasWelcomeTeam?: boolean | null } | null
  return Boolean(s?.hasWelcomeTeam)
}
