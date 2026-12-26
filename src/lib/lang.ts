/**
 * English / Español for the public site. Spanish comes with the Cathedral package.
 * English text is the key: t('Plan your visit') returns the Spanish from lib/es.ts, or the English if there is none yet.
 * The church is never written into the wording: {church}, {short} and {town} are filled in with the current
 * church's names, in both languages. t('Make {short} home') reads "Make Lantern Street home".
 * No server-only imports here, so client components and the request proxy can use it.
 */
import { ES } from './es'
import { ES_CONTENT } from './esContent'
import { CHURCHES, fillNames, namesOf, type ChurchNames } from '../churches/churches'

export type Lang = 'en' | 'es'
export const LANG_COOKIE = 'kk_lang'
export const asLang = (v: unknown): Lang | null => (v === 'es' || v === 'en' ? v : null)
export type T = (s: string) => string
export const DEFAULT_NAMES: ChurchNames = namesOf(CHURCHES.cedar)
/** Built-in wording first, then the sample churches' own content (lib/esContent.ts). */
const DICT: Record<string, string> = { ...ES_CONTENT, ...ES }
const BOOKS: Record<string, string> = {
  Genesis: 'Génesis', Exodus: 'Éxodo', Psalm: 'Salmo', Psalms: 'Salmos', Proverbs: 'Proverbios', Ecclesiastes: 'Eclesiastés',
  Isaiah: 'Isaías', Jeremiah: 'Jeremías', Matthew: 'Mateo', Mark: 'Marcos', Luke: 'Lucas', John: 'Juan', Acts: 'Hechos',
  Romans: 'Romanos', '1 Corinthians': '1 Corintios', '2 Corinthians': '2 Corintios', Galatians: 'Gálatas', Ephesians: 'Efesios',
  Philippians: 'Filipenses', Colossians: 'Colosenses', Hebrews: 'Hebreos', James: 'Santiago', '1 Peter': '1 Pedro',
  '2 Peter': '2 Pedro', Revelation: 'Apocalipsis',
}
/** "Psalm 1:1–3" → "Salmo 1:1–3". Only when the text starts with a book of the Bible followed by a chapter. */
const bookRef = (s: string) => s.replace(/^((?:[12] )?[A-Z][a-z]+)(?= \d)/, (b) => BOOKS[b] ?? b)
/** One piece of text in Spanish: the saved wording if there is any, else the English as written. */
/** Spanish the site wrote for what staff typed (lib/spanish.ts), loaded for the page being built. */
let SAVED: Record<string, string> = {}
export const setSavedSpanish = (m: Record<string, string>) => {
  SAVED = m
}
export const esText = (s: string): string => {
  const hit = DICT[s] ?? SAVED[s]
  if (hit !== undefined) return hit
  // Long text (an article, a pastor's note) is saved paragraph by paragraph.
  if (s.includes('\n')) return s.split('\n').map((p) => (p.trim() ? esText(p) : p)).join('\n')
  return bookRef(s)
}
export const makeT =
  (lang: Lang, names: ChurchNames = DEFAULT_NAMES): T =>
  (s) =>
    fillNames(lang === 'es' ? esText(s) : s, names)

/** Fields that are names, addresses or keys the pages look things up by. They are never reworded. */
const KEEP = new Set(['id', 'slug', 'name', 'day', 'url', 'src', 'href', 'link', 'video', 'email', 'phone', 'kind', 'look', 'date', 'handle', 'spot', 'what', 'short', 'town', 'street', 'cityLine', 'initials', 'logo', 'colors', 'at', 'place', 'tone', 'file'])
/**
 * A church's own content in Spanish: every piece of text in `v` that has saved Spanish wording is swapped in.
 * Text with no saved Spanish (anything staff typed themselves) stays as written. Names are shown through t() instead,
 * because pages match on them (a ministry's sign-up, a service's day).
 */
export function localize<V>(v: V, lang: Lang, onMiss?: (s: string) => void): V {
  if (lang !== 'es') return v
  const walk = (x: unknown): unknown => {
    if (typeof x === 'string') {
      const es = esText(x)
      if (es === x && onMiss) onMiss(x)
      return es
    }
    if (Array.isArray(x)) return x.map(walk)
    if (x && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null)) {
      const o: Record<string, unknown> = {}
      for (const [k, val] of Object.entries(x)) o[k] = KEEP.has(k) ? val : walk(val)
      return o
    }
    return x
  }
  return walk(v) as V
}
