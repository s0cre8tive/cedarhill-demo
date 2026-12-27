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
  events: { was: 'No upcoming events with dates', task: 'events', now: 'Upcoming events are on the site with dates.' },
  design: { was: 'The design was holding it back', built: 'You start from a finished design, in your colors and fonts.' },
}

/** How much each thing counts on the website check. Keep in step with the weights in the check itself. */
const WEIGHT: Record<string, number> = { times: 12, address: 6, visit: 14, give: 8, watch: 8, connect: 8, mobile: 10, secure: 4, search: 6, schema: 4, fresh: 8, email: 4, speed: 8, share: 4, social: 3, analytics: 2, sitemap: 2, events: 4, design: 20 }

export type GainRow = { id: string; was: string; state: 'fixed' | 'todo'; text: string; href?: string; action?: string; task?: string; points: number }

/**
 * An estimate of the new site's score while it is being set up. The old site lost (100 - its score) points;
 * those points are shared among the gaps the check found, by how much each one counts, and a gap's points
 * come back when it is closed. It is an estimate: the measured score comes from checking the published site.
 */
/** Red, yellow or green for a score, with a word so the color is never the only signal. Same cut-offs as the website check. */
export const scoreBand = (score: number): { tone: 'low' | 'mid' | 'high'; word: string } =>
  score >= 85 ? { tone: 'high', word: 'Strong' } : score >= 65 ? { tone: 'mid', word: 'Fair' } : { tone: 'low', word: 'Needs work' }

export type ScoreNow = { before: number; now: number; full: number; left: number }
export function scoreNow(before: CheckResult | null | undefined, rows: GainRow[]): ScoreNow | null {
  if (!before || typeof before.score !== 'number' || !rows.length) return null
  const now = Math.min(100, before.score + rows.filter((r) => r.state === 'fixed').reduce((s, r) => s + r.points, 0))
  return { before: before.score, now, full: Math.min(100, before.score + rows.reduce((s, r) => s + r.points, 0)), left: rows.filter((r) => r.state === 'todo').length }
}

/** One row per thing the old site was missing: already fixed, or one step away. */
export function gainsFor(before: CheckResult | null | undefined, checklist: ChecklistItem[]): GainRow[] {
  if (!before) return []
  const ids = [...before.missing, ...(typeof before.design === 'number' && before.design < 60 ? ['design'] : [])]
  const rows: GainRow[] = []
  for (const id of ids) {
    const g = GAINS[id]
    if (!g) continue
    if (g.built) rows.push({ id, was: g.was, state: 'fixed', text: g.built, points: 0 })
    else {
      const item = checklist.find((i) => i.key === g.task)
      if (!item || item.done) rows.push({ id, was: g.was, state: 'fixed', text: g.now ?? 'Done.', task: g.task, points: 0 })
      else rows.push({ id, was: g.was, state: 'todo', text: item.note, href: item.href, action: item.action, task: g.task, points: 0 })
    }
  }
  // Share the lost points among the gaps by weight, in whole numbers that add up exactly.
  const lost = Math.max(0, 100 - before.score)
  const total = rows.reduce((s, r) => s + (WEIGHT[r.id] ?? 3), 0)
  const exact = rows.map((r) => (total ? (lost * (WEIGHT[r.id] ?? 3)) / total : 0))
  rows.forEach((r, i) => (r.points = Math.floor(exact[i])))
  let spare = lost - rows.reduce((s, r) => s + r.points, 0)
  for (const i of exact.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1])) { if (spare-- <= 0) break; rows[i].points += 1 }
  return rows.sort((a, b) => Number(a.state === 'fixed') - Number(b.state === 'fixed') || b.points - a.points)
}

/** Checklist keys that close a gap the old site had. The dashboard lists these first. */
export const gapKeys = (before: CheckResult | null | undefined) => new Set((before?.missing ?? []).map((id) => GAINS[id]?.task).filter(Boolean) as string[])
