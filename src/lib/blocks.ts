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
}
export const MAX_BLOCKS = 20
export const MAX_GALLERY = 6
export const MAX_QUESTIONS = 12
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
  if (b.type === 'banner') return !b.heading && !b.body
  if (b.type === 'photoText') return !b.heading && !b.body && !b.photo
  return !b.heading && !b.body
}
