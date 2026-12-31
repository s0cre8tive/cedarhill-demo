/**
 * "View as" for the demo: one site that can be seen as each Kingdom Kit package.
 *
 * - A real church site is pinned with KIT_PACKAGE in Vercel (see lib/package.ts). Nothing here changes that.
 * - The demo leaves KIT_PACKAGE empty, so the full Cathedral site is built, and each visitor can switch
 *   what they see with /?package=chapel | sanctuary | cathedral. The choice is kept in a cookie for that
 *   visitor only. Features outside the chosen package are hidden and their pages can't be opened.
 *
 * This file has no server-only imports so the request proxy (src/proxy.ts) can use it too.
 */
export type KitPackage = 'chapel' | 'sanctuary' | 'cathedral'

export const PACKAGE_COOKIE = 'kk_package'
export const RANK: Record<KitPackage, number> = { chapel: 0, sanctuary: 1, cathedral: 2 }

export const PACKAGES: { id: KitPackage; label: string; size: string; adds: string }[] = [
  { id: 'chapel', label: 'Chapel', size: 'Under 200 people', adds: 'Website, four guest forms and the staff dashboard' },
  { id: 'sanctuary', label: 'Sanctuary', size: '200 to 1,200 people', adds: 'Adds Guest Care, Sunday tools, team roles and the email list' },
  { id: 'cathedral', label: 'Cathedral', size: 'Growing and multi-campus', adds: 'Adds Team Communication, campuses and the sermon library' },
]

/** Which package first includes each feature. */
export const FEATURES = {
  guestCare: 'sanctuary', // People, pipeline, follow-ups, tags, connect card
  sundays: 'sanctuary', // check-in, care alerts, serve schedule, Sunday Recap
  roles: 'sanctuary', // ministry leaders and approvals
  emailList: 'sanctuary', // Kit / Mailchimp connection and the Stay connected pop-up
  team: 'cathedral', // Team Communication and campuses
  library: 'cathedral', // Watch & catch up sermon library
  spanish: 'cathedral', // English / Español switch on the public site
  pages: 'sanctuary', // pages a church adds itself (Growth: up to 10, Embark: no limit)
  headerVideo: 'sanctuary', // a video behind the header, on the designs it suits
  aiWriter: 'cathedral', // help rewriting text in the page editor
  social: 'cathedral', // the social post planner (which plan gets it is still to be decided)
  planningCenter: 'sanctuary', // Planning Center events, sign-ups and groups shown on the site (Growth and up: Veronica, Dec 31)
  givingPage: 'cathedral', // a Give page on the church's own site, with the provider's form opening over it
} as const satisfies Record<string, KitPackage>
export type Feature = keyof typeof FEATURES

export const FEATURE_NAMES: Record<Feature, string> = {
  guestCare: 'Guest Care',
  sundays: 'Sunday check-in, serving and the Sunday Recap',
  roles: 'Ministry leaders and approvals',
  emailList: 'The email list',
  team: 'Team Communication',
  library: 'The sermon library',
  spanish: 'Spanish',
  pages: 'Adding your own pages',
  headerVideo: 'A video header',
  aiWriter: 'The writing helper',
  social: 'The social post planner',
  givingPage: 'Giving on your own site',
  planningCenter: 'The Planning Center connection',
}

/** How many pages a church may add itself. Care sites are one page; Growth has ten; Embark has no limit (Veronica, Dec 25, 2026). */
export const PAGE_LIMIT: Record<KitPackage, number | null> = { chapel: 0, sanctuary: 10, cathedral: null }

export const has = (pkg: KitPackage, f: Feature) => RANK[pkg] >= RANK[FEATURES[f]]
export const asPackage = (v: unknown): KitPackage | null => {
  const s = String(v ?? '').trim().toLowerCase()
  return s === 'chapel' || s === 'sanctuary' || s === 'cathedral' ? s : null
}
/** The package set for the whole site in Vercel, if any. */
export const pinnedPackage = (): KitPackage | null => asPackage(process.env.KIT_PACKAGE)

/** Dashboard collections, by the feature they belong to. */
export const GATED_COLLECTIONS: Record<string, Feature> = {
  people: 'guestCare',
  'social-posts': 'social',
  'follow-ups': 'guestCare',
  tags: 'guestCare',
  attendance: 'sundays',
  'serve-slots': 'sundays',
  signups: 'sundays',
  recaps: 'sundays',
  'team-announcements': 'team',
  teams: 'team',
  campuses: 'team',
  'team-posts': 'team',
  'team-files': 'team',
  comments: 'team',
  notifications: 'team',
  'read-receipts': 'team',
}
/** Dashboard pages that aren't collections. */
export const GATED_ADMIN_PAGES: Record<string, Feature> = {
  pipeline: 'guestCare',
  planner: 'social',
  'connect-card': 'guestCare',
  'check-in': 'sundays',
  teams: 'team',
  notifications: 'team',
}
/** Public pages. */
export const GATED_PAGES: Record<string, Feature> = {
  connect: 'guestCare',
  serve: 'sundays',
  recap: 'sundays',
  watch: 'library',
  calendar: 'planningCenter',
  signups: 'planningCenter',
  groups: 'planningCenter',
}
