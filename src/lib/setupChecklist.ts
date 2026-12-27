import type { Payload } from 'payload'
import { SAMPLE } from './starter'

export type ChecklistItem = {
  key: string
  /** What it is, in the church's words. */
  label: string
  done: boolean
  /** One line: what is there now, or what to do. */
  note: string
  /** Where in the dashboard to finish it. */
  href: string
  /** "Do it here" wording for the link. */
  action: string
  /** Must-haves come first; the rest make the site feel like theirs. */
  group: 'basics' | 'content' | 'extras'
}

const all = (names: string[], sample: string[]) => names.length > 0 && names.every((n) => sample.includes(n))

/**
 * What a church has made its own, and what is still sample content. One source for the setup's last
 * screen and the dashboard card, so both always agree.
 */
export async function setupChecklist(payload: Payload, admin = '/admin'): Promise<ChecklistItem[]> {
  const [brand, info, extras, leaders, ministries, events, sermons, photos, users] = await Promise.all([
    payload.findGlobal({ slug: 'brand', depth: 0 }),
    payload.findGlobal({ slug: 'church-info', depth: 0 }),
    payload.findGlobal({ slug: 'site-extras', depth: 0 }),
    payload.find({ collection: 'leaders', limit: 50, depth: 0, pagination: false }),
    payload.find({ collection: 'ministries', limit: 100, depth: 0, pagination: false }),
    payload.find({ collection: 'events', limit: 100, depth: 0, pagination: false }),
    payload.find({ collection: 'sermons', limit: 50, depth: 0, pagination: false }),
    payload.find({ collection: 'media', limit: 300, depth: 0, pagination: false }),
    payload.count({ collection: 'users', overrideAccess: true }),
  ])
  const own = photos.docs.filter((p) => !String(p.filename ?? '').startsWith(SAMPLE.photoPrefix))
  const header = own.filter((p) => p.spot === 'hero').length
  const social = [extras.instagram, extras.facebook, extras.youtube, extras.tiktok].filter(Boolean).length
  const leaderNames = leaders.docs.map((l) => l.name)
  const ministryNames = ministries.docs.map((m) => m.name)
  const eventNames = events.docs.map((e) => e.title)
  const sermonNames = sermons.docs.map((s) => s.title)
  const services = (info.services ?? []).filter((s) => s?.name && s?.time).length
  const setup = `${admin}/setup`

  return [
    { key: 'name', group: 'basics', label: 'Church name', done: Boolean(brand.name), note: brand.name || 'Not added yet.', href: `${setup}?step=church`, action: 'Add it' },
    { key: 'logo', group: 'basics', label: 'Logo and browser tab icon', done: Boolean(brand.logo), note: brand.logo ? (brand.mark ? 'Logo and tab icon uploaded.' : 'Logo uploaded. Add a small square icon for the browser tab; it shows Kingdom Kit’s until you do.') : 'Your name shows in text until you add a logo, and the browser tab shows Kingdom Kit’s icon.', href: `${setup}?step=logo`, action: 'Upload it' },
    {
      key: 'where',
      group: 'basics',
      label: 'Where and when you meet',
      done: Boolean((info.street || (brand.onlineOnly && info.liveLink)) && services),
      note: (info.street || (brand.onlineOnly && info.liveLink)) && services ? `${services} service ${services === 1 ? 'time' : 'times'} listed${brand.onlineOnly ? ', meeting online' : ''}.` : 'Visitors look for this first.',
      href: `${setup}?step=where`,
      action: 'Add them',
    },
    {
      key: 'words',
      group: 'basics',
      label: 'Homepage headline and About',
      done: Boolean(brand.headline1 && brand.lede && brand.about),
      note:
        brand.headline1 && brand.lede && brand.about
          ? 'In your own words.'
          : `Left empty, so nothing shows there: ${[!brand.headline1 && 'the headline (your name shows in its place)', !brand.lede && 'the sentence under it', !brand.about && 'About'].filter(Boolean).join(', ')}.`,
      href: `${setup}?step=words`,
      action: 'Write them',
    },
    {
      key: 'pastors',
      group: 'content',
      label: 'Pastors and staff',
      done: leaderNames.length > 0 && !all(leaderNames, SAMPLE.leaders),
      note: !leaderNames.length ? 'Nobody listed yet.' : all(leaderNames, SAMPLE.leaders) ? 'Still the sample pastors.' : `${leaderNames.length} listed.`,
      href: `${setup}?step=pastors`,
      action: 'Add yours',
    },
    {
      key: 'beliefs',
      group: 'content',
      label: 'What you believe',
      done: (brand.beliefs ?? []).length > 0,
      note: (brand.beliefs ?? []).length ? `${(brand.beliefs ?? []).length} beliefs listed on your “Our pastors and what we believe” page.` : 'No statement of beliefs yet. Visitors choosing a church look for one.',
      href: `${setup}?step=beliefs`,
      action: 'Add it',
    },
    {
      key: 'ministries',
      group: 'content',
      label: 'Ministries',
      done: ministryNames.length > 0 && !all(ministryNames, SAMPLE.ministries),
      note: !ministryNames.length ? 'None listed yet.' : all(ministryNames, SAMPLE.ministries) ? 'Still the sample ministries.' : `${ministryNames.length} listed.`,
      href: `${setup}?step=ministries`,
      action: 'Pick yours',
    },
    {
      key: 'photos',
      group: 'content',
      label: 'Your own photos',
      done: header > 0,
      note: header ? `${own.length} of your photos uploaded.` : 'The header still shows sample photos.',
      href: `${setup}?step=photos`,
      action: 'Upload photos',
    },
    {
      key: 'events',
      group: 'content',
      label: 'Events',
      done: eventNames.length > 0 && !all(eventNames, SAMPLE.events),
      note: !eventNames.length ? 'No events yet. The calendar section stays hidden until you add one.' : all(eventNames, SAMPLE.events) ? 'Still the sample events.' : `${eventNames.length} on the calendar.`,
      href: `${admin}/collections/events`,
      action: 'Add an event',
    },
    {
      key: 'sermons',
      group: 'content',
      label: 'Sermons',
      done: sermonNames.length > 0 && !all(sermonNames, SAMPLE.sermons),
      note: !sermonNames.length ? 'No sermons yet.' : all(sermonNames, SAMPLE.sermons) ? 'Still the sample sermons.' : `${sermonNames.length} posted.`,
      href: `${admin}/collections/sermons`,
      action: 'Post a sermon',
    },
    { key: 'giving', group: 'extras', label: 'Online giving link', done: Boolean(info.givingLink && !/example\.com/.test(info.givingLink)), note: info.givingLink && !/example\.com/.test(info.givingLink) ? 'The Give button goes to your giving page.' : 'The Give button has nowhere to go yet.', href: `${setup}?step=where`, action: 'Paste the link' },
    { key: 'social', group: 'extras', label: 'Social and livestream links', done: social > 0 || Boolean(info.liveLink), note: social || info.liveLink ? `${social} social ${social === 1 ? 'link' : 'links'}${info.liveLink ? ' and a livestream link' : ''}.` : 'None added.', href: `${setup}?step=connect`, action: 'Add links' },
    { key: 'notify', group: 'extras', label: 'Where website messages go', done: Boolean(brand.notifyEmail), note: brand.notifyEmail ? `Emailed to ${brand.notifyEmail}.` : 'Messages are kept in the Inbox only. Add an email to be told when one arrives.', href: `${setup}?step=connect`, action: 'Add an email' },
    { key: 'analytics', group: 'extras', label: 'Visitor counts', done: Boolean(brand.analyticsId), note: brand.analyticsId ? 'Google Analytics is connected.' : 'Add a free Google Analytics ID to see how many people visit.', href: `${setup}?step=connect`, action: 'Connect it' },
    { key: 'team', group: 'extras', label: 'Your team', done: users.totalDocs > 1, note: users.totalDocs > 1 ? `${users.totalDocs} people can sign in.` : 'You are the only one who can sign in.', href: `${admin}/collections/users`, action: 'Add staff' },
  ]
}
