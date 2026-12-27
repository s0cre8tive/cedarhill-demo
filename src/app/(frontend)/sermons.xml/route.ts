import { getHomeData } from '@/lib/site'
import { sermonFeed } from '@/lib/feeds'
import { draftState } from '@/lib/draft'
import { getLookExtras } from '@/looks/extras'

/** The latest sermons as a feed: for feed readers, and for "email my newest post" in Mailchimp or Kit. */
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const data = await getHomeData()
  if ((await draftState(data.church)).draft) return new Response('Not published yet.', { status: 404 })
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || new URL(req.url).origin).replace(/\/$/, '')
  // The twelve most recent, from the same list the sermon library shows.
  const library = (await getLookExtras()).library
  const body = sermonFeed({ church: data.church.name, site, sermons: library.map((s) => ({ id: String(s.id), title: s.title, preacher: s.preacher || '', date: s.date, scripture: s.scripture || '', summary: '' })) })
  return new Response(body, { headers: { 'content-type': 'application/rss+xml; charset=utf-8', 'cache-control': 'public, max-age=900' } })
}
