import React from 'react'
import { officeWords } from '../../lib/traditionServer'
import { GATED_ADMIN_PAGES, GATED_COLLECTIONS, type Feature } from '../../lib/packageView'
import { kitPackage, teamCommOn } from '../../lib/package'
import { viewHas } from '../../lib/viewPackage'
import { SideMenuClient, type MenuGroup } from './SideMenuClient'

/**
 * The side menu, sorted by the job someone came to do (feedback from a first-time tester, Dec 30, 2026:
 * "it's all lumped together"): the website, the people who reach out, marketing, Sundays, the team, settings.
 *
 * Who sees what follows the same rules as before: volunteers only get the team links, ministry leaders get
 * what they can post to, and anything outside the church's plan is left out.
 */
type Who = 'staff' | 'leader' | 'admin' | 'anyone'
type Item = { label: string; href: string; who: Who; weekly?: boolean; feature?: Feature; off?: boolean }

const col = (slug: string) => `/collections/${slug}`
const page = (slug: string) => `/${slug}`

const MENU: Array<{ id: string; title: string; note: string; items: Item[] }> = [
  {
    id: 'website',
    title: 'Website',
    note: 'What visitors see',
    items: [
      { label: 'Edit your website', href: page('website'), who: 'staff', weekly: true },
      { label: 'Events', href: col('events'), who: 'leader', weekly: true },
      { label: 'Calendar', href: page('calendar'), who: 'leader', weekly: true },
      { label: 'Sermons', href: col('sermons'), who: 'staff', weekly: true },
      { label: 'Photos', href: page('photos'), who: 'staff', weekly: true },
      { label: 'Top banner', href: '/globals/announcement', who: 'staff', weekly: true },
      { label: 'Service times and contact', href: '/globals/church-info', who: 'staff', weekly: true },
      { label: 'Ministries', href: col('ministries'), who: 'leader' },
      { label: 'Pastors and leaders', href: col('leaders'), who: 'staff' },
      { label: 'Questions and answers', href: col('faqs'), who: 'staff' },
      { label: 'Stories', href: col('stories'), who: 'staff' },
      { label: 'Articles', href: col('articles'), who: 'staff' },
      { label: 'Sermon clips', href: col('clips'), who: 'staff' },
      { label: 'Headings and button words', href: page('wording'), who: 'staff' },
      { label: 'Your website address', href: page('domain'), who: 'staff' },
      { label: 'Spanish wording', href: col('translations'), who: 'staff', feature: 'spanish' },
    ],
  },
  {
    id: 'people',
    title: 'People and follow-up',
    note: 'Who reached out, and who is following up',
    items: [
      { label: 'Inbox', href: col('inbox'), who: 'staff', weekly: true },
      { label: 'Prayer requests', href: page('prayer'), who: 'staff', weekly: true },
      { label: 'Follow-up board', href: page('pipeline'), who: 'leader', weekly: true },
      { label: 'People', href: col('people'), who: 'leader' },
      { label: 'Follow-ups', href: col('follow-ups'), who: 'leader' },
      { label: 'Tags', href: col('tags'), who: 'leader' },
    ],
  },
  {
    id: 'marketing',
    title: 'Marketing',
    note: 'How people hear from you',
    items: [
      { label: 'Social post planner', href: page('planner'), who: 'leader', weekly: true },
      { label: 'Welcome emails', href: '/globals/welcome-series', who: 'staff', weekly: true },
      { label: 'Social links', href: '/globals/site-extras', who: 'staff', weekly: true },
      { label: 'Connect card QR code', href: page('connect-card'), who: 'leader' },
      { label: 'Connections', href: page('connections'), who: 'staff' },
    ],
  },
  {
    id: 'sundays',
    title: 'Sundays',
    note: 'Check-in, serving and the recap',
    items: [
      { label: 'Sunday check-in', href: page('check-in'), who: 'leader', weekly: true },
      { label: 'Check-in records', href: col('attendance'), who: 'leader' },
      { label: 'Serve schedule', href: col('serve-slots'), who: 'leader' },
      { label: 'Sign-ups', href: col('signups'), who: 'leader' },
      { label: 'Sunday recaps', href: col('recaps'), who: 'leader' },
    ],
  },
  {
    id: 'team',
    title: 'Team',
    note: 'Talk to your teams',
    items: [
      { label: 'Teams', href: page('teams'), who: 'anyone', weekly: true },
      { label: 'My notifications', href: page('notifications'), who: 'anyone', weekly: true },
      { label: 'Team announcements', href: col('team-announcements'), who: 'leader' },
      { label: 'Manage teams', href: col('teams'), who: 'staff' },
      { label: 'Campuses', href: col('campuses'), who: 'staff' },
    ],
  },
  {
    id: 'settings',
    title: 'Settings',
    note: 'Your brand, your setup and your staff',
    items: [
      { label: 'Brand and church details', href: '/globals/brand', who: 'staff' },
      { label: 'Setup answers', href: page('setup'), who: 'staff' },
      { label: 'Staff logins', href: col('users'), who: 'admin' },
      { label: 'Recent changes', href: col('changes'), who: 'staff' },
    ],
  },
]

const allowed = (who: Who, role?: string) =>
  who === 'anyone' ? true : who === 'admin' ? role === 'admin' : who === 'staff' ? role === 'admin' || role === 'editor' : role !== 'volunteer' && !!role

const featureOf = (href: string): Feature | undefined => {
  const slug = href.split('/').pop() ?? ''
  return href.startsWith('/collections/') ? GATED_COLLECTIONS[slug] : GATED_ADMIN_PAGES[slug]
}

export const SideMenu = async ({ user }: { user?: { role?: string } | null }) => {
  const role = user?.role
  const feats = ['guestCare', 'sundays', 'team', 'spanish', 'social'] as const
  const on = Object.fromEntries(await Promise.all(feats.map(async (f) => [f, await viewHas(f)] as const))) as Record<(typeof feats)[number], boolean>
  const team = teamCommOn() && on.team
  // Labels follow the church's tradition: Sabbaths for Sundays, Priests and leaders, Homilies.
  const { say } = await officeWords()
  const groups: MenuGroup[] = []
  for (const g of MENU) {
    if (g.id === 'team' && !team) continue
    const items = g.items.filter((i) => {
      if (!allowed(i.who, role)) return false
      const f = i.feature ?? featureOf(i.href)
      if (f && f in on && !on[f as (typeof feats)[number]]) return false
      if (i.href === '/globals/welcome-series' && kitPackage() === 'chapel') return false
      return true
    })
    if (items.length) groups.push({ id: g.id, title: say(g.title), note: g.note, items: items.map(({ label, href, weekly }) => ({ label: say(label), href, weekly: !!weekly })) })
  }
  const staff = role === 'admin' || role === 'editor'
  return <SideMenuClient groups={groups} home={staff} help={role !== 'volunteer' && !!role} />
}
