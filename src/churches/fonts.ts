/**
 * The fonts a church can pick for its website (Brand & Church Details, and the setup). A short list on
 * purpose: every one is free, loads fast, has the weights the designs use, and reads well on a phone.
 * Leaving a choice empty keeps the font the design was drawn with.
 */
export type FontChoice = { label: string; css: string; google: string; kind: 'serif' | 'sans' }

export const FONTS: Record<string, FontChoice> = {
  playfair: { label: 'Playfair Display', css: '"Playfair Display",Georgia,serif', google: 'Playfair+Display:wght@400..900', kind: 'serif' },
  fraunces: { label: 'Fraunces', css: '"Fraunces",Georgia,serif', google: 'Fraunces:opsz,wght@9..144,400..800', kind: 'serif' },
  lora: { label: 'Lora', css: '"Lora",Georgia,serif', google: 'Lora:wght@400..700', kind: 'serif' },
  merriweather: { label: 'Merriweather', css: '"Merriweather",Georgia,serif', google: 'Merriweather:wght@400;700;900', kind: 'serif' },
  montserrat: { label: 'Montserrat', css: '"Montserrat",system-ui,sans-serif', google: 'Montserrat:wght@400..900', kind: 'sans' },
  poppins: { label: 'Poppins', css: '"Poppins",system-ui,sans-serif', google: 'Poppins:wght@400;500;600;700;800', kind: 'sans' },
  oswald: { label: 'Oswald', css: '"Oswald","Arial Narrow",sans-serif', google: 'Oswald:wght@400..700', kind: 'sans' },
  raleway: { label: 'Raleway', css: '"Raleway",system-ui,sans-serif', google: 'Raleway:wght@400..900', kind: 'sans' },
  archivo: { label: 'Archivo', css: '"Archivo",system-ui,sans-serif', google: 'Archivo:wght@400..900', kind: 'sans' },
  bricolage: { label: 'Bricolage Grotesque', css: '"Bricolage Grotesque",system-ui,sans-serif', google: 'Bricolage+Grotesque:wght@400..800', kind: 'sans' },
  inter: { label: 'Inter', css: '"Inter",system-ui,sans-serif', google: 'Inter:wght@400..800', kind: 'sans' },
  dmsans: { label: 'DM Sans', css: '"DM Sans",system-ui,sans-serif', google: 'DM+Sans:wght@400..800', kind: 'sans' },
  nunito: { label: 'Nunito Sans', css: '"Nunito Sans",system-ui,sans-serif', google: 'Nunito+Sans:wght@400..800', kind: 'sans' },
  opensans: { label: 'Open Sans', css: '"Open Sans",system-ui,sans-serif', google: 'Open+Sans:wght@400..800', kind: 'sans' },
  sourcesans: { label: 'Source Sans 3', css: '"Source Sans 3",system-ui,sans-serif', google: 'Source+Sans+3:wght@400..800', kind: 'sans' },
  worksans: { label: 'Work Sans', css: '"Work Sans",system-ui,sans-serif', google: 'Work+Sans:wght@400..800', kind: 'sans' },
  figtree: { label: 'Figtree', css: '"Figtree",system-ui,sans-serif', google: 'Figtree:wght@400..800', kind: 'sans' },
  publicsans: { label: 'Public Sans', css: '"Public Sans",system-ui,sans-serif', google: 'Public+Sans:wght@400..800', kind: 'sans' },
}

/** Fonts with enough presence for headings. */
export const HEADING_FONTS = ['playfair', 'fraunces', 'lora', 'merriweather', 'montserrat', 'poppins', 'oswald', 'raleway', 'archivo', 'bricolage', 'inter']
/** Fonts that stay easy to read in paragraphs. */
export const BODY_FONTS = ['inter', 'dmsans', 'nunito', 'opensans', 'sourcesans', 'worksans', 'figtree', 'publicsans', 'lora', 'merriweather']

export const fontOptions = (keys: string[]) => keys.map((value) => ({ value, label: `${FONTS[value].label} (${FONTS[value].kind === 'serif' ? 'serif' : 'sans-serif'})` }))

type Picked = { head?: string | null; body?: string | null } | null | undefined

/** The Google Fonts stylesheet for the fonts a church picked, or '' when it kept the design's. */
export function fontHref(site: Picked) {
  const picked = [...new Set([site?.head, site?.body].filter((k): k is string => Boolean(k && FONTS[k])))]
  return picked.length ? `https://fonts.googleapis.com/css2?${picked.map((k) => `family=${FONTS[k].google}`).join('&')}&display=swap` : ''
}

/**
 * The stylesheet lines that swap a design's fonts. Every design names its heading font --fd and its text
 * font --fb. Lantern also has a wide block-capital face (--wide) and a condensed label face (--caps) that
 * carry its headings, so the heading choice takes those; its script lettering is part of the design and stays.
 */
export function fontCss(site: Picked, root: string) {
  const head = site?.head && FONTS[site.head]?.css
  const body = site?.body && FONTS[site.body]?.css
  const out: string[] = []
  // Bloom names its heading font --fh; Hearth, Overflow, Bloom and Anthem name their text font --f.
  if (head) out.push(`--fd:${head}`, ...(root === '.ln' ? [`--wide:${head}`, `--caps:${head}`] : []), ...(root === '.bl' ? [`--fh:${head}`] : []))
  if (body) out.push(`--fb:${body}`, ...(['.he', '.ov', '.bl', '.an'].includes(root) ? [`--f:${body}`] : []))
  return out.length ? `${root}{${out.join(';')}}` : ''
}

/**
 * Guard rails: which fonts each design offers. A font is held back where it would fight the design.
 *  - Designs that set headings in capitals (Cedar, Lantern, Summit, Daybreak, Renew, Overflow, Anthem) leave out the two reading
 *    serifs, Lora and Merriweather, for headings: their shapes are drawn for sentences and go weak in all capitals.
 *  - The bold, modern designs (Summit, Renew, Overflow, Bloom, Anthem, Mosaic) keep paragraphs in a sans-serif.
 *  - Meadow's and Mosaic's rounded, friendly headings leave out the narrow Oswald.
 * And one pairing rule for every design: with a serif heading, paragraphs are a sans-serif or that same serif,
 * because two different serifs side by side look like a mistake.
 * To loosen or tighten a design, change its line in HELD_BACK.
 */
const HELD_BACK: Record<string, { head?: string[]; body?: string[] }> = {
  cedar: { head: ['lora', 'merriweather'] },
  lantern: { head: ['lora', 'merriweather'] },
  meadow: { head: ['oswald'] },
  summit: { head: ['lora', 'merriweather'], body: ['lora', 'merriweather'] },
  overflow: { head: ['lora', 'merriweather'], body: ['lora', 'merriweather'] },
  bloom: { body: ['lora', 'merriweather'] },
  anthem: { head: ['lora', 'merriweather'], body: ['lora', 'merriweather'] },
  daybreak: { head: ['lora', 'merriweather'] },
  renew: { head: ['lora', 'merriweather'], body: ['lora', 'merriweather'] },
  mosaic: { head: ['oswald'], body: ['lora', 'merriweather'] },
}

/** The fonts offered for a design, given the heading font picked so far (for the pairing rule). */
export function fontsFor(slug: string, head?: string | null) {
  const held = HELD_BACK[slug] ?? {}
  const heads = HEADING_FONTS.filter((k) => !held.head?.includes(k))
  const picked = head && heads.includes(head) ? head : null
  const bodies = BODY_FONTS.filter((k) => !held.body?.includes(k) && !(picked && FONTS[picked].kind === 'serif' && FONTS[k].kind === 'serif' && k !== picked))
  return { head: heads, body: bodies }
}

/** A saved choice that the design does not offer is ignored, so switching designs can never leave a clashing font behind. */
export function fittingFonts(slug: string, head?: string | null, body?: string | null) {
  const h = head && fontsFor(slug).head.includes(head) ? head : null
  const b = body && fontsFor(slug, h).body.includes(body) ? body : null
  return { head: h, body: b }
}
