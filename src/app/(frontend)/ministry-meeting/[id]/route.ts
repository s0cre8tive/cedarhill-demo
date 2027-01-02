import { getPayloadClient } from '@/lib/site'
import { calendarFile } from '@/lib/feeds'

/** One ministry's next meeting as a calendar file: the "Add to Apple Calendar" button in the interest email. */
export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,12}$/.test(id)) return new Response('Not found.', { status: 404 })
  const payload = await getPayloadClient()
  const m = (await payload.findByID({ collection: 'ministries', id, depth: 0, overrideAccess: true }).catch(() => null)) as unknown as
    | { id: number | string; name: string; requirements?: string | null; nextMeeting?: string | null; nextMeetingTime?: string | null; nextMeetingPlace?: string | null }
    | null
  if (!m || !m.nextMeeting) return new Response('Not found.', { status: 404 })
  const brand = (await payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { name?: string | null } | null
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || new URL(req.url).origin).replace(/\/$/, '')
  const church = String(brand?.name || 'Church')
  const body = calendarFile({
    church,
    site,
    events: [{ id: `ministry-${m.id}`, title: `${m.name} at ${church}`, date: m.nextMeeting, time: m.nextMeetingTime || '', location: m.nextMeetingPlace || '', details: m.requirements || '', link: site }],
  })
  return new Response(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': `attachment; filename="meeting.ics"`, 'cache-control': 'no-store' } })
}
