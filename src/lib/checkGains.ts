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

/**
 * After a church has published and checked its new site: what is still holding the score under 100.
 * Most of what is left comes from what the church put in (photos, words, sermons, its Google listing),
 * so each row says what the check saw, what the church can do about it, and, where Kingdom Kit could
 * do it for them, which add-on that would be. The add-ons are proposals: see ADDONS.
 */
export const ADDONS: Record<string, { name: string; does: string }> = {
  photos: { name: 'Photo Polish', does: 'We sharpen, brighten, crop and resize your photos so they look their best on a phone.' },
  design: { name: 'Design Review', does: 'A creative director reviews your site and makes the changes: header photo, headline, colors and spacing.' },
  words: { name: 'Words Done For You', does: 'We write your headline, About, ministry blurbs and a member story from a short interview.' },
  setup: { name: 'Setup Done For You', does: 'We finish the setup for you from what you send us.' },
  updates: { name: 'Weekly Updates', does: 'Send us Sunday’s sermon link and this week’s events. We post them for you every week.' },
  google: { name: 'Google and AI Visibility', does: 'We set up and look after your Google Business Profile, ask for reviews, and keep working on how Google and AI describe you.' },
  social: { name: 'Social', does: 'Your social media done for you.' },
}
/** Where an add-on can be read about and requested: its place on Kingdom Kit's add-ons page. KIT_SITE changes the site's address. */
export const addonLink = (key: string, church?: string) => {
  const site = (process.env.KIT_SITE || 'https://kingdomkit-site.vercel.app').replace(/\/$/, '')
  const q = new URLSearchParams({ addon: key, ...(church ? { church: church.slice(0, 160) } : {}) })
  return `${site}/add-ons?${q.toString()}`
}
type Hold = { saw: string; todo: string; where?: string; action?: string; addon?: keyof typeof ADDONS; ours?: boolean }
const HOLDS: Record<string, Hold> = {
  look: { saw: 'The first impression scored low', todo: 'This is mostly the header photo and headline. Choose a wide, bright photo with faces in it, and a headline of six words or fewer.', where: '/photos', action: 'Change the header photo', addon: 'design' },
  photos: { saw: 'Some photos are blurry or stretched', todo: 'Replace them with photos at least 1,600 pixels wide, taken in good light. A recent phone takes photos that are big enough; photos saved from Facebook are not.', where: '/photos', action: 'Replace photos', addon: 'photos' },
  speed: { saw: 'The site is slow on phones', todo: 'On your site this is usually a long header video or very large photos. Keep the header video under 15 seconds, or use a photo instead.', where: '/photos', action: 'Open Photos', addon: 'photos' },
  readable: { saw: 'Some words are hard to read', todo: 'This usually comes from a light brand color behind white words. Pick a darker shade of your main color.', where: '/setup?step=colors', action: 'Change colors', addon: 'design' },
  text: { saw: 'Some paragraphs are long', todo: 'Visitors skim. Keep each paragraph to two or three sentences, and move the rest to its own page.', where: '/setup?step=words', action: 'Shorten the words', addon: 'words' },
  search: { saw: 'Google and AI cannot describe you well', todo: 'Write a headline and an About that say who you are, where you are and who you are for.', where: '/setup?step=words', action: 'Write them', addon: 'words' },
  stories: { saw: 'No stories from your people', todo: 'Add one short story or testimony. Three sentences and a first name are enough.', where: '/setup?step=words', action: 'Add a story', addon: 'words' },
  placeholder: { saw: 'Sample or “coming soon” words are still showing', todo: 'Replace the sample words with your own, or hide the section until it is ready.', where: '/setup', action: 'Open setup', addon: 'setup' },
  watch: { saw: 'No sermons to watch', todo: 'Post last Sunday’s message. A YouTube or Facebook link is all it takes.', where: '/collections/sermons', action: 'Post a sermon', addon: 'updates' },
  video: { saw: 'A video does not play', todo: 'Open each sermon and check its link. A video set to private on YouTube will not play here.', where: '/collections/sermons', action: 'Check sermons', addon: 'updates' },
  events: { saw: 'No upcoming events with dates', todo: 'Add what is happening in the next few weeks, with a date and time.', where: '/collections/events', action: 'Add an event', addon: 'updates' },
  fresh: { saw: 'The site looks out of date', todo: 'Add this month’s events and the latest sermon so visitors can see the church is active.', where: '/collections/events', action: 'Add an event', addon: 'updates' },
  gbp: { saw: 'Your Google listing is not linked to this site', todo: 'Claim your free Google Business Profile and put this website’s address on it.', addon: 'google' },
  reviews: { saw: 'Few Google reviews', todo: 'Ask ten members to leave a Google review this month. Churches with recent reviews are shown first.', addon: 'google' },
  aifind: { saw: 'AI assistants do not mention you', todo: 'A linked Google listing, reviews and a clear About are what AI tools read. Those three usually fix this.', addon: 'google' },
  local: { saw: 'Google cannot tell which city you are in', todo: 'Put your city in your headline or About, and check your address in setup.', where: '/setup?step=where', action: 'Check your address', addon: 'google' },
  social: { saw: 'No links to your social media', todo: 'Paste your Facebook, Instagram or YouTube addresses.', where: '/setup?step=connect', action: 'Add your links', addon: 'social' },
  give: { saw: 'No online giving', todo: 'Paste the link to the giving page you already use.', where: '/setup?step=where', action: 'Add your giving link' },
  analytics: { saw: 'No way to see who visits', todo: 'Add a free Google Analytics ID.', where: '/setup?step=connect', action: 'Connect it' },
  times: { saw: 'Service times are missing', todo: 'Add your service times in setup.', where: '/setup?step=where', action: 'Add them' },
  address: { saw: 'No address or directions', todo: 'Add your address in setup.', where: '/setup?step=where', action: 'Add it' },
  links: { saw: 'A link goes to an error page', todo: 'This is usually a link you typed or pasted. Open each button and menu link you added and check where it goes.' },
  images: { saw: 'A photo does not load', todo: 'Upload that photo again from the Photos screen.', where: '/photos', action: 'Open Photos' },
  menu: { saw: 'The menu has a lot in it', todo: 'Seven items or fewer is easier to use on a phone. Move the rest to the footer.' },
}
export type HoldRow = { id: string; saw: string; todo: string; href?: string; action?: string; addon?: { key: string; name: string; does: string; link: string }; ours: boolean }
export function holdBacks(after: CheckResult | null | undefined, admin: string, church?: string): HoldRow[] {
  if (!after || typeof after.score !== 'number' || after.score >= 100) return []
  const ids = [...after.missing, ...(typeof after.design === 'number' && after.design < 65 && !after.missing.includes('look') ? ['look'] : [])]
  const rows = ids.map((id): HoldRow => {
    const h = HOLDS[id]
    // Anything not in the list is something the site itself should handle: that is on Kingdom Kit, not the church.
    if (!h) return { id, saw: GAINS[id]?.was ?? 'Something on our side', todo: 'This one is on Kingdom Kit’s side, not yours. Tell us and we will look into it.', ours: true }
    return { id, saw: h.saw, todo: h.todo, href: h.where ? admin + h.where : undefined, action: h.action, addon: h.addon ? { key: h.addon, ...ADDONS[h.addon], link: addonLink(h.addon, church) } : undefined, ours: false }
  })
  const w = (r: HoldRow) => (r.id === 'look' ? 20 : WEIGHT[r.id] ?? 3)
  rows.sort((a, b) => Number(a.ours) - Number(b.ours) || w(b) - w(a))
  // Each add-on is offered once, on the first thing it would fix.
  const offered = new Set<string>()
  for (const r of rows) { if (!r.addon) continue; if (offered.has(r.addon.key)) r.addon = undefined; else offered.add(r.addon.key) }
  return rows
}
