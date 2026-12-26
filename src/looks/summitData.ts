import { getPayloadClient } from '@/lib/site'
import { localize } from '@/lib/lang'
import { getLang } from '@/lib/langServer'

/** What Summit's own Sermons and Events pages need beyond the homepage data. */
export type LibrarySermon = { id: string; title: string; date: string; preacher: string; scripture: string; video: string; series: string; summary: string }
export type ListedEvent = { id: string; title: string; date: string; time: string; location: string; details: string; signUp: boolean }

/** Every sermon staff posted, newest first. */
export async function getSermonLibrary(limit = 60): Promise<LibrarySermon[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'sermons', sort: '-date', limit, depth: 0 })
  return localize(res.docs.map((s) => ({
    id: String(s.id),
    title: s.title,
    date: s.date,
    preacher: s.preacher ?? '',
    scripture: s.scripture ?? '',
    video: s.video ?? '',
    series: s.series ?? '',
    summary: s.summary ?? '',
  })), await getLang())
}

/** Everything on the calendar from today on. Events waiting for approval stay hidden. */
export async function getUpcomingEvents(limit = 24): Promise<ListedEvent[]> {
  const payload = await getPayloadClient()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const res = await payload.find({
    collection: 'events',
    where: { and: [{ date: { greater_than_equal: today.toISOString() } }, { approval: { not_equals: 'pending' } }] },
    sort: 'date',
    limit,
    depth: 0,
  })
  return localize(res.docs.map((e) => ({
    id: String(e.id),
    title: e.title,
    date: e.date,
    time: e.time || '',
    location: e.location || '',
    details: e.details || '',
    signUp: Boolean(e.signUp),
  })), await getLang())
}
