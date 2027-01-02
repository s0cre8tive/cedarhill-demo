import type { Payload, Where } from 'payload'
import { getPayloadClient } from './site'
import { pinnedPackage } from './packageView'

/**
 * The prayer board: requests people chose to share, shown at /prayer-board with a count of people who prayed.
 * A request is on the board only when the person asked for it (board), someone on the church's team has read
 * it and said yes (boardOk), and the church has switched the board on (Site extras > Offer a prayer board; off
 * unless the church turns it on). Every request is private unless its sender chose to share it.
 * Only the first name (or Anonymous), the words the team approved, the date and the count ever leave the Inbox.
 */
export type BoardItem = { id: string; name: string; text: string; prayed: number; when: string; sample?: boolean }

export async function prayerBoardOn(): Promise<boolean> {
  const payload = await getPayloadClient()
  // The shared demo always shows the board, so a church can see it before choosing. A church's own site has
  // no board until the church switches it on (Site extras > Offer a prayer board).
  if (!pinnedPackage()) return true
  const x = (await payload.findGlobal({ slug: 'site-extras', depth: 0 }).catch(() => null)) as { prayerBoard?: boolean | null } | null
  return x?.prayerBoard === true
}

const ON: Where[] = [{ formType: { equals: 'prayer' } }, { board: { equals: true } }, { boardOk: { equals: true } }]
const onBoard: Where = { and: ON }

export async function boardItems(payload: Payload, limit = 40): Promise<BoardItem[]> {
  const res = await payload.find({ collection: 'inbox', where: onBoard, sort: '-createdAt', limit, depth: 0, overrideAccess: true })
  return res.docs
    .map((d) => {
      const r = d as unknown as { id: number | string; boardName?: string | null; boardText?: string | null; prayed?: number | null; createdAt: string }
      return { id: String(r.id), name: (r.boardName || 'Anonymous').trim(), text: (r.boardText || '').trim(), prayed: Math.max(0, Number(r.prayed) || 0), when: r.createdAt }
    })
    .filter((i) => i.text)
}

/** Adds one to a request's count. Null when that request is not on the board. */
export async function addPrayer(payload: Payload, id: string): Promise<number | null> {
  const res = await payload.find({ collection: 'inbox', where: { and: [{ id: { equals: id } }, ...ON] }, limit: 1, depth: 0, overrideAccess: true })
  const doc = res.docs[0] as unknown as { id: number | string; prayed?: number | null } | undefined
  if (!doc) return null
  const prayed = Math.max(0, Number(doc.prayed) || 0) + 1
  await payload.update({ collection: 'inbox', id: doc.id, data: { prayed } as never, overrideAccess: true, context: { skipLog: true, noCrm: true } })
  return prayed
}

/** What the demo's board shows before anyone has shared a request: made-up examples, marked as such. */
export const SAMPLE_BOARD: BoardItem[] = [
  { id: 'sample-1', name: 'Denise', text: 'Please pray for my mother’s surgery on Thursday, and for peace for our family while we wait.', prayed: 14, when: '', sample: true },
  { id: 'sample-2', name: 'Anonymous', text: 'I’m looking for work after a layoff. Pray for open doors and for patience.', prayed: 9, when: '', sample: true },
  { id: 'sample-3', name: 'Marcus', text: 'Thanking God for one year sober this week. Pray I keep walking it out.', prayed: 27, when: '', sample: true },
  { id: 'sample-4', name: 'The Okafor family', text: 'We’re moving across the country next month. Pray for a church home and good friends for our kids.', prayed: 6, when: '', sample: true },
]
