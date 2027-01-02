/**
 * Sections a church adds to its page with "Edit this page" (part two of the visual editor).
 * A church picks a ready-made kind and fills in the words; each design draws it in its own look.
 * Saved with Website Wording, so every change is in the same history and can be restored.
 * This file has no server code: the editor in the browser and the site on the server both use it.
 */
export const BLOCK_KINDS = [
  { type: 'text', label: 'Text', hint: 'A heading and a few paragraphs.' },
  { type: 'photoText', label: 'Photo with text', hint: 'A photo beside a heading, a paragraph and a button.' },
  { type: 'gallery', label: 'Photo gallery', hint: 'Up to six photos in a row.' },
  { type: 'people', label: 'People', hint: 'Photos with names and roles: staff, elders, a team.' },
  { type: 'video', label: 'Video', hint: 'A YouTube or Vimeo video that plays on the page.' },
  { type: 'banner', label: 'Button banner', hint: 'One line and a button, to send people somewhere.' },
  { type: 'faq', label: 'Questions and answers', hint: 'Questions people can open to read the answer.' },
] as const
export type BlockType = (typeof BLOCK_KINDS)[number]['type']
export type BlockTone = 'plain' | 'tint' | 'dark'
export type Block = {
  id: string
  type: BlockType
  tone?: BlockTone
  heading?: string
  body?: string
  /** A photo's id in Photos. */
  photo?: string | number | null
  side?: 'left' | 'right'
  photos?: Array<string | number>
  /** Video address (YouTube or Vimeo). */
  url?: string
  /** Button wording and where it goes. */
  label?: string
  link?: string
  items?: Array<{ q: string; a: string }>
  /** People: a photo, a name and a role each. */
  people?: Array<{ name: string; role?: string; photo?: string | number | null }>
}
export const MAX_BLOCKS = 20
export const MAX_GALLERY = 6
export const MAX_QUESTIONS = 12
export const MAX_PEOPLE = 12
export const blockKey = (id: string) => `x-${id}`
export const labelOf = (type: string) => BLOCK_KINDS.find((k) => k.type === type)?.label ?? 'Section'

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const idOk = (v: unknown): v is string | number => (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v))

/** Where a button may go: a page on this site, a web address, an email address or a phone number. Anything else is dropped. */
export const safeLink = (v: unknown) => {
  const s = str(v, 500)
  if (/^(\/(?!\/)|#)/.test(s)) return s
  if (/^(https?:\/\/|mailto:|tel:)[^\s<>"']+$/i.test(s)) return s
  // "example.org/give" typed without the https.
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s<>"']*)?$/i.test(s)) return `https://${s}`
  return ''
}

/** The address that plays a YouTube or Vimeo video inside the page, or '' when the link is neither. */
export const videoEmbed = (v: unknown) => {
  const s = str(v, 500)
  const yt = s.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|shorts\/))([\w-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`
  const vm = s.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`
  return ''
}

/**
 * Checks a saved list of added sections and returns it tidied, or a sentence saying what is wrong.
 * Everything is plain text: nothing typed here is ever treated as code on the page.
 */
export function cleanBlocks(v: unknown): Block[] | string {
  if (v == null) return []
  if (!Array.isArray(v)) return 'Added sections must be a list.'
  if (v.length > MAX_BLOCKS) return `A page can have up to ${MAX_BLOCKS} added sections.`
  const out: Block[] = []
  const seen = new Set<string>()
  for (const raw of v) {
    if (!raw || typeof raw !== 'object') return 'An added section is not in the right shape.'
    const b = raw as Record<string, unknown>
    const id = typeof b.id === 'string' && /^[a-z0-9]{4,24}$/.test(b.id) ? b.id : ''
    const kind = BLOCK_KINDS.find((k) => k.type === b.type)
    if (!id || seen.has(id) || !kind) return 'An added section is not in the right shape.'
    seen.add(id)
    const block: Block = { id, type: kind.type, tone: b.tone === 'tint' || b.tone === 'dark' ? b.tone : 'plain', heading: str(b.heading, 160) }
    if (kind.type === 'text' || kind.type === 'photoText' || kind.type === 'banner') block.body = str(b.body, 4000)
    if (kind.type === 'photoText' || kind.type === 'banner') {
      block.label = str(b.label, 60)
      block.link = safeLink(b.link)
      if (block.label && !block.link) return `Add where the “${block.label}” button should go: a web address, or a page like /give.`
    }
    if (kind.type === 'photoText') {
      block.photo = idOk(b.photo) ? b.photo : null
      block.side = b.side === 'right' ? 'right' : 'left'
    }
    if (kind.type === 'gallery') block.photos = (Array.isArray(b.photos) ? b.photos : []).filter(idOk).slice(0, MAX_GALLERY)
    if (kind.type === 'video') {
      block.url = str(b.url, 500)
      if (block.url && !videoEmbed(block.url)) return 'That video link is not a YouTube or Vimeo address.'
    }
    if (kind.type === 'people')
      block.people = (Array.isArray(b.people) ? b.people : [])
        .map((p) => ({ name: str((p as { name?: unknown })?.name, 80), role: str((p as { role?: unknown })?.role, 80), photo: idOk((p as { photo?: unknown })?.photo) ? ((p as { photo: string | number }).photo) : null }))
        .filter((p) => p.name || p.photo)
        .slice(0, MAX_PEOPLE)
    if (kind.type === 'faq')
      block.items = (Array.isArray(b.items) ? b.items : [])
        .map((i) => ({ q: str((i as { q?: unknown })?.q, 240), a: str((i as { a?: unknown })?.a, 2000) }))
        .filter((i) => i.q && i.a)
        .slice(0, MAX_QUESTIONS)
    out.push(block)
  }
  return out
}

/** True when there is nothing in a section for a visitor to see, so the site leaves it out. */
export const isEmptyBlock = (b: Block) => {
  if (b.type === 'gallery') return !(b.photos ?? []).length
  if (b.type === 'video') return !videoEmbed(b.url)
  if (b.type === 'faq') return !(b.items ?? []).length
  if (b.type === 'people') return !(b.people ?? []).length
  if (b.type === 'banner') return !b.heading && !b.body
  if (b.type === 'photoText') return !b.heading && !b.body && !b.photo
  return !b.heading && !b.body
}

/* ---------- pages a church adds (Growth and Embark) ---------- */
export type SitePage = {
  id: string
  /** Shown as the page's heading, in the browser tab and in the menu. */
  title: string
  /** The page's address: /missions */
  slug: string
  /** One line under the heading. Optional. */
  intro?: string
  /** In the site's menu. */
  menu: boolean
  blocks: Block[]
}
/** A safety ceiling, not a plan limit: plan limits are in lib/packageView.ts (PAGE_LIMIT). */
export const MAX_PAGES = 100
/** Addresses the site already uses. A page cannot take one of these. */
export const RESERVED = new Set([
  'admin', 'api', 'cron', 'look', 'links', 'visit', 'connect', 'member', 'prayer', 'recap', 'salvation', 'serve', 'watch', 'events', 'articles', 'calendar', 'groups', 'signups', 'prayer-board', 'ministry-meeting', 'visit-code',
  'not-in-package', 'sermons', 'new', 'home', 'give', 'media', 'churches', 'demo', 'logos', 'looks', 'favicon', 'tab-icon', 'robots', 'sitemap', 'next', 'static',
])
export const slugify = (title: string) =>
  title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')

/** Checks a saved list of pages and returns it tidied, or a sentence saying what is wrong. */
export function cleanPages(v: unknown): SitePage[] | string {
  if (v == null) return []
  if (!Array.isArray(v)) return 'Pages must be a list.'
  if (v.length > MAX_PAGES) return `A site can have up to ${MAX_PAGES} added pages.`
  const out: SitePage[] = []
  const ids = new Set<string>()
  const slugs = new Set<string>()
  for (const raw of v) {
    if (!raw || typeof raw !== 'object') return 'A page is not in the right shape.'
    const p = raw as Record<string, unknown>
    const id = typeof p.id === 'string' && /^[a-z0-9]{4,24}$/.test(p.id) ? p.id : ''
    const title = str(p.title, 80)
    const slug = typeof p.slug === 'string' ? p.slug : ''
    if (!id || ids.has(id)) return 'A page is not in the right shape.'
    if (!title) return 'Every page needs a name.'
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 60) return `“${title}” needs an address made of letters, numbers and dashes.`
    if (RESERVED.has(slug)) return `The address /${slug} is already used by your site. Pick a different one for “${title}”.`
    if (slugs.has(slug)) return `Two pages share the address /${slug}. Each page needs its own.`
    const blocks = cleanBlocks(p.blocks)
    if (typeof blocks === 'string') return blocks
    ids.add(id)
    slugs.add(slug)
    out.push({ id, title, slug, intro: str(p.intro, 240), menu: p.menu !== false, blocks })
  }
  return out
}

/* ---------- ready-made page layouts ---------- */
/**
 * Seven starting points for a new page, plus a blank one (heading, menu and footer only). A layout is only a list
 * of the same sections a church can add by hand, filled with wording to replace: lines in [square brackets]
 * say what to write there. Every section can be edited, moved, copied or removed afterward.
 * A page made from a layout starts out of the menu, so the bracketed wording is not in front of visitors
 * until the church has replaced it.
 */
type Draft = Omit<Block, 'id'>
export type PageLayout = { key: string; label: string; hint: string; title: string; intro: string; blocks: Draft[] }
export const PAGE_LAYOUTS: PageLayout[] = [
  { key: 'blank', label: 'Blank page', hint: 'Just your menu, the page name and your footer. Add sections yourself.', title: '', intro: '', blocks: [] },
  {
    key: 'story',
    label: 'Our story',
    hint: 'How the church began, who leads it, and an invitation to visit.',
    title: 'Our story',
    intro: 'Where we came from and where we are headed.',
    blocks: [
      { type: 'text', tone: 'plain', heading: 'How we began', body: '[Two or three sentences: when and how the church started, and who started it.]\n\n[One or two sentences: what the church is like today.]' },
      { type: 'photoText', tone: 'tint', side: 'left', heading: 'Who leads us', body: '[Introduce your pastor or pastors in two or three sentences. Add a photo with “Choose a photo”.]' },
      { type: 'people', tone: 'plain', heading: 'Our team', people: [{ name: '[Name]', role: '[Role]' }, { name: '[Name]', role: '[Role]' }, { name: '[Name]', role: '[Role]' }] },
      { type: 'text', tone: 'tint', heading: 'What we are here for', body: '[Your mission in a sentence or two, in everyday words.]' },
      { type: 'gallery', tone: 'plain', heading: 'Life together', photos: [] },
      { type: 'banner', tone: 'dark', heading: 'Come and see for yourself', body: 'We would love to meet you this Sunday.', label: 'Plan a visit', link: '/visit' },
    ],
  },
  {
    key: 'beliefs',
    label: 'What we believe',
    hint: 'A short welcome and your beliefs as a list people can open one at a time.',
    title: 'What we believe',
    intro: 'The heart of our faith, in plain words.',
    blocks: [
      { type: 'text', tone: 'plain', heading: '', body: '[One or two sentences introducing what your church believes and why it matters to you.]' },
      {
        type: 'faq',
        tone: 'plain',
        heading: 'Our beliefs',
        items: [
          { q: 'God', a: '[What your church believes about God.]' },
          { q: 'Jesus', a: '[What your church believes about Jesus.]' },
          { q: 'The Holy Spirit', a: '[What your church believes about the Holy Spirit.]' },
          { q: 'The Bible', a: '[What your church believes about the Bible.]' },
          { q: 'Salvation', a: '[What your church believes about salvation.]' },
          { q: 'The Church', a: '[What your church believes about the Church.]' },
        ],
      },
      { type: 'banner', tone: 'tint', heading: 'Have a question about any of this?', body: 'We are glad to talk it through.', label: 'Ask for prayer or a conversation', link: '/prayer' },
    ],
  },
  {
    key: 'expect',
    label: 'What to expect',
    hint: 'For first-time guests: what a Sunday is like, with common questions answered.',
    title: 'What to expect',
    intro: 'Your first Sunday, start to finish.',
    blocks: [
      { type: 'photoText', tone: 'plain', side: 'right', heading: 'A Sunday with us', body: '[Describe a Sunday in three or four sentences: how long it lasts, what the music and message are like, and how people dress.]' },
      {
        type: 'faq',
        tone: 'tint',
        heading: 'Questions guests ask',
        items: [
          { q: 'Where do I park?', a: '[Where to park, and which door to use.]' },
          { q: 'What about my kids?', a: '[What you offer for children, and how check-in works.]' },
          { q: 'What should I wear?', a: '[What people usually wear.]' },
          { q: 'Will I be asked to give or stand up?', a: '[Put a first-time guest at ease.]' },
        ],
      },
      { type: 'gallery', tone: 'plain', heading: 'What it looks like', photos: [] },
      { type: 'banner', tone: 'dark', heading: 'Let us know you are coming', body: 'Someone will meet you at the door and show you around.', label: 'Plan a visit', link: '/visit' },
    ],
  },
  {
    key: 'ministry',
    label: 'A ministry',
    hint: 'One ministry in depth: who it is for, when it meets, and how to join.',
    title: 'Kids ministry',
    intro: '[Who this ministry is for, in a few words.]',
    blocks: [
      { type: 'photoText', tone: 'plain', side: 'left', heading: 'What we are about', body: '[Two or three sentences about this ministry: who it is for and what happens there.]' },
      { type: 'text', tone: 'tint', heading: 'When and where', body: '[The day, the time and the room or address.]\n\n[Who leads it, and how to reach them.]' },
      { type: 'people', tone: 'plain', heading: 'Who leads it', people: [{ name: '[Name]', role: '[Role]' }, { name: '[Name]', role: '[Role]' }] },
      { type: 'gallery', tone: 'tint', heading: 'A look inside', photos: [] },
      { type: 'faq', tone: 'plain', heading: 'Good to know', items: [{ q: '[A question people often ask]', a: '[Your answer.]' }, { q: '[Another question]', a: '[Your answer.]' }] },
      { type: 'banner', tone: 'dark', heading: 'Ready to join in?', body: '', label: 'Get connected', link: '/connect' },
    ],
  },
  {
    key: 'missions',
    label: 'Missions and outreach',
    hint: 'Where you serve, in words and photos, and how people can take part.',
    title: 'Missions and outreach',
    intro: 'How we serve our neighbors, near and far.',
    blocks: [
      { type: 'text', tone: 'plain', heading: 'Why we go', body: '[Two or three sentences about why your church serves beyond its walls.]' },
      { type: 'photoText', tone: 'tint', side: 'right', heading: 'Close to home', body: '[What you do in your own town: a food pantry, a school partnership, a shelter.]' },
      { type: 'photoText', tone: 'plain', side: 'left', heading: 'Around the world', body: '[Where you send or support missionaries, and what they do there.]' },
      { type: 'gallery', tone: 'plain', heading: 'From the field', photos: [] },
      { type: 'banner', tone: 'dark', heading: 'There is a place for you in this', body: '', label: 'Serve with us', link: '/serve' },
    ],
  },
  {
    key: 'give',
    label: 'Giving',
    hint: 'Why you give, the ways to give, and questions people ask about it.',
    title: 'Giving',
    intro: 'Thank you for your generosity.',
    blocks: [
      { type: 'text', tone: 'plain', heading: 'Why we give', body: '[Two or three sentences about what giving makes possible at your church.]' },
      {
        type: 'faq',
        tone: 'tint',
        heading: 'Ways to give',
        items: [
          { q: 'Online', a: '[How to give online. Then add a “Button banner” section below with your giving link.]' },
          { q: 'In person', a: '[Where and when to give during a service.]' },
          { q: 'By mail', a: '[The name and address to send a check to.]' },
        ],
      },
      { type: 'faq', tone: 'plain', heading: 'Questions about giving', items: [{ q: 'Is my gift tax-deductible?', a: '[Your answer, and how people get a giving statement.]' }, { q: 'Where does the money go?', a: '[Your answer.]' }] },
    ],
  },
  {
    key: 'serve',
    label: 'Serve',
    hint: 'The teams people can join, what each one does, and a sign-up button.',
    title: 'Serve with us',
    intro: 'Find your place on a team.',
    blocks: [
      { type: 'text', tone: 'plain', heading: 'Everyone has something to give', body: '[Two or three sentences inviting people to serve, and what it has meant to others.]' },
      {
        type: 'faq',
        tone: 'tint',
        heading: 'Teams you can join',
        items: [
          { q: 'Welcome team', a: '[What this team does and how much time it takes.]' },
          { q: 'Kids', a: '[What this team does and how much time it takes.]' },
          { q: 'Worship and tech', a: '[What this team does and how much time it takes.]' },
          { q: '[Another team]', a: '[What this team does and how much time it takes.]' },
        ],
      },
      { type: 'gallery', tone: 'plain', heading: 'Serving together', photos: [] },
      { type: 'banner', tone: 'dark', heading: 'Ready to jump in?', body: 'Tell us what you are interested in and a leader will reach out.', label: 'Sign up to serve', link: '/serve' },
    ],
  },
]
