import type { CheckResult } from './headStart'
import type { ChecklistItem } from './setupChecklist'

/**
 * What the free website check found missing on a church's old site, matched to what its new site does
 * about it. "built" is already handled by every Kingdom Kit site. "task" points at the setup step that
 * closes the gap, so a church's lowest scores are the first things its dashboard asks for.
 */
type Gain = { was: string; built?: string; task?: string; now?: string }
export const GAINS: Record<string, Gain> = {
  times: { was: 'Service times were not on the homepage', task: 'where', now: 'Your service times are on the homepage and in the footer.' },
  address: { was: 'No address or directions', task: 'where', now: 'Your address is on the site with a directions link.' },
  visit: { was: 'No Plan a Visit page', built: 'A Plan a Visit page is built in, and every guest who fills it out lands in your dashboard.' },
  give: { was: 'No online giving', task: 'giving', now: 'The Give button goes to your giving page.' },
  watch: { was: 'No sermons or livestream', task: 'sermons', now: 'Your sermons are on the site.' },
  connect: { was: 'No easy way to connect or ask for prayer', built: 'Prayer, membership and salvation forms are built in. Prayer requests can be kept for pastors only.' },
  mobile: { was: 'Not built for phones', built: 'Every design is built for phones first.' },
  secure: { was: 'Not secure (no https)', built: 'Your site is secure (https) from the first day.' },
  search: { was: 'Google and AI could not describe it well', task: 'words', now: 'Your headline and About tell Google and AI who you are.' },
  schema: { was: 'Google could not tell it was a church', built: 'Your site tells Google it is a church, with your name, address and service times.' },
  fresh: { was: 'Looked out of date', task: 'events', now: 'Upcoming events show the site is current.' },
  email: { was: 'No email sign-up', built: 'People can sign up for your emails from the site.' },
  speed: { was: 'Slow on phones', built: 'Pages are built light so they open fast on phones.' },
  share: { was: 'No photo or title when the link was shared', task: 'photos', now: 'Your name and header photo show when someone texts or posts your link.' },
  social: { was: 'No links to your social media', task: 'social', now: 'Your social pages are connected.' },
  analytics: { was: 'No way to see who visits', task: 'analytics', now: 'Google Analytics is connected.' },
  sitemap: { was: 'No site map for Google', built: 'A site map for Google is made for you and kept up to date.' },
  local: { was: 'Your town was not in the page title', built: 'Your town is in the page title, for “church in …” searches.' },
  events: { was: 'No upcoming events with dates', task: 'events', now: 'Upcoming events are on the site with dates.' },
  design: { was: 'The design was holding it back', built: 'You start from a finished design, in your colors and fonts.' },
}

export type GainRow = { id: string; was: string; state: 'fixed' | 'todo'; text: string; href?: string; action?: string }

/** One row per thing the old site was missing: already fixed, or one step away. */
export function gainsFor(before: CheckResult | null | undefined, checklist: ChecklistItem[]): GainRow[] {
  if (!before) return []
  const ids = [...before.missing, ...(typeof before.design === 'number' && before.design < 60 ? ['design'] : [])]
  const rows: GainRow[] = []
  for (const id of ids) {
    const g = GAINS[id]
    if (!g) continue
    if (g.built) rows.push({ id, was: g.was, state: 'fixed', text: g.built })
    else {
      const item = checklist.find((i) => i.key === g.task)
      if (!item || item.done) rows.push({ id, was: g.was, state: 'fixed', text: g.now ?? 'Done.' })
      else rows.push({ id, was: g.was, state: 'todo', text: item.note, href: item.href, action: item.action })
    }
  }
  return rows.sort((a, b) => Number(a.state === 'fixed') - Number(b.state === 'fixed'))
}

/** Checklist keys that close a gap the old site had. The dashboard lists these first. */
export const gapKeys = (before: CheckResult | null | undefined) => new Set((before?.missing ?? []).map((id) => GAINS[id]?.task).filter(Boolean) as string[])
