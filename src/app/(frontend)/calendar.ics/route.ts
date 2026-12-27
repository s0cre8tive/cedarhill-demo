import { getHomeData } from '@/lib/site'
import { calendarFile } from '@/lib/feeds'
import { draftState } from '@/lib/draft'

/** The church's upcoming events as a calendar people can subscribe to in Google Calendar, Apple Calendar or Outlook. */
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const data = await getHomeData()
  // A site that is still a private draft does not hand out its events.
  if ((await draftState(data.church)).draft) return new Response('Not published yet.', { status: 404 })
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || new URL(req.url).origin).replace(/\/$/, '')
  const body = calendarFile({ church: data.church.name, site, events: data.events.map((e) => ({ id: e.id, title: e.title, date: e.date, time: e.time, location: e.location, details: e.details })) })
  return new Response(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="church-events.ics"', 'cache-control': 'public, max-age=900' } })
}
