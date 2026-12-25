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
  if (head) out.push(`--fd:${head}`, ...(root === '.ln' ? [`--wide:${head}`, `--caps:${head}`] : []))
  if (body) out.push(`--fb:${body}`)
  return out.length ? `${root}{${out.join(';')}}` : ''
}
