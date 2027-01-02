import type { Payload } from 'payload'
import { canEmail } from './emailList'
import { googleCalendarLink } from './feeds'
import { fmtDay } from './signups'

/**
 * The email someone gets after pressing "I'm interested" on a ministry: what to know before joining, and the
 * next meeting with buttons to add it to a Google or Apple calendar. A person from the church still follows up.
 * It is sent only when the church has filled in something to say (Ministries > For people who say they are
 * interested), and only from a site that can send email: the shared demo never sends.
 */
export type InterestMinistry = { id: string | number; name: string; requirements?: string | null; nextMeeting?: string | null; nextMeetingTime?: string | null; nextMeetingPlace?: string | null; leaderName?: string | null }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
/** The day a stored date falls on, at noon UTC, so it can be compared with today without time-zone slips. */
const ahead = (iso: string, now: Date) => new Date(iso).getTime() >= new Date(now.toISOString().slice(0, 10)).getTime()

/** Builds the email. Pure. Returns null when the church has given nothing to send. */
export function interestEmail(m: InterestMinistry, who: { first: string }, c: { church: string; site: string }, now = new Date()) {
  const need = (m.requirements || '').trim()
  const meets = m.nextMeeting && ahead(m.nextMeeting, now) ? m.nextMeeting : ''
  if (!need && !meets) return null
  const time = (m.nextMeetingTime || '').trim()
  const place = (m.nextMeetingPlace || '').trim()
  const when = meets ? [fmtDay(meets), time, place].filter(Boolean).join(' · ') : ''
  const google = meets ? googleCalendarLink({ title: `${m.name} at ${c.church}`, date: meets, time, location: place, details: need }) : ''
  const apple = meets && c.site ? `${c.site.replace(/\/$/, '')}/ministry-meeting/${m.id}` : ''
  const text = [
    `Hi ${who.first},`,
    '',
    `Thank you for your interest in ${m.name} at ${c.church}. Someone from our team will reach out to you soon.`,
    ...(need ? ['', 'What to know before you join:', need] : []),
    ...(when ? ['', `Our next meeting: ${when}`, ...(google ? [`Add to Google Calendar: ${google}`] : []), ...(apple ? [`Add to Apple Calendar: ${apple}`] : [])] : []),
    '',
    'We’re glad you’re here.',
    c.church,
    c.site,
  ].join('\n')
  const btn = (href: string, label: string) => `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border-radius:999px;background:#2b1f5e;color:#fff;text-decoration:none;font-weight:700">${label}</a>`
  const html = [
    `<p>Hi ${esc(who.first)},</p>`,
    `<p>Thank you for your interest in <b>${esc(m.name)}</b> at ${esc(c.church)}. Someone from our team will reach out to you soon.</p>`,
    need ? `<p><b>What to know before you join</b><br>${esc(need).replace(/\n/g, '<br>')}</p>` : '',
    when ? `<p><b>Our next meeting</b><br>${esc(when)}</p><p>${google ? btn(google, 'Add to Google Calendar') : ''}${apple ? btn(apple, 'Add to Apple Calendar') : ''}</p>` : '',
    `<p>We’re glad you’re here.<br>${esc(c.church)}</p>`,
  ].join('')
  return { subject: `${m.name}: what to know, and our next meeting`, text, html }
}

export async function sendInterestEmail(payload: Payload, a: { first: string; email: string; what: string }) {
  if (!canEmail()) return false
  const res = await payload.find({ collection: 'ministries', where: { name: { equals: a.what } }, limit: 1, depth: 0, overrideAccess: true })
  const m = res.docs[0] as unknown as InterestMinistry | undefined
  if (!m) return false
  const brand = (await payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { name?: string | null } | null
  const mail = interestEmail(m, { first: a.first }, { church: String(brand?.name || 'our church'), site: (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '') })
  if (!mail) return false
  await payload.sendEmail({ to: a.email, subject: mail.subject, text: mail.text, html: mail.html })
  return true
}
