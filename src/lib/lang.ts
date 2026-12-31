import { reword, traditionOf } from '../churches/traditions'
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
  Genesis: 'Génesis', Exodus: 'Éxodo', Deuteronomy: 'Deuteronomio', '2 Timothy': '2 Timoteo', '1 Timothy': '1 Timoteo', Psalm: 'Salmo', Psalms: 'Salmos', Proverbs: 'Proverbios', Ecclesiastes: 'Eclesiastés',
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
/**
 * `own` is the church's own wording (Website Wording in the dashboard), keyed by the original English line.
 * A rewritten line replaces the English. In Spanish the built-in translation still wins where there is one,
 * because the church's line was written in English; a rewritten line with no built-in Spanish uses its own.
 */
const inSpanish = (s: string, own?: Record<string, string> | null) => {
  const es = esText(s)
  if (es !== s) return es
  const mine = own?.[s]
  return mine !== undefined ? esText(mine) : s
}
/**
 * `own` may also carry the church's tradition under TRADITION_KEY. A built-in line the church has not reworded
 * is then said in that tradition's words (Sabbath for Sunday, Mass for service), wherever the line is written.
 */
export const TRADITION_KEY = '__tradition'
export const makeT = (lang: Lang, names: ChurchNames = DEFAULT_NAMES, own?: Record<string, string> | null): T => {
  const tradition = own?.[TRADITION_KEY] ? traditionOf(own[TRADITION_KEY]) : null
  return (s) => fillNames(lang === 'es' ? inSpanish(s, own) : (own?.[s] ?? (tradition ? reword(tradition, s) : s)), names)
}

/**
 * Sample content in a denomination's words (the demo's "Denomination" picker): every piece of wording in `v` is
 * said that denomination's way, and a Sunday service day becomes Saturday for churches that keep the Sabbath.
 * Only ever used on sample content. A church's own words are never rewritten for it.
 */
export function inDenominationWords<V>(v: V, key: unknown): V {
  const t = traditionOf(key)
  const walk = (x: unknown, k: string): unknown => {
    if (typeof x === 'string') {
      if (k === 'day') return t.day === 'Saturday' ? x.replace(/\bSunday(s?)\b/g, 'Saturday$1') : x
      return isWording(x, k) || k === 'name' ? reword(t, x) : x
    }
    if (Array.isArray(x)) return x.map((y) => walk(y, k))
    if (x && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null)) {
      const o: Record<string, unknown> = {}
      for (const [kk, val] of Object.entries(x)) o[kk] = KEEP.has(kk) && kk !== 'day' && kk !== 'name' ? val : walk(val, kk)
      return o
    }
    return x
  }
  return walk(v, '') as V
}

/** Fields that are names, addresses or keys the pages look things up by. They are never reworded. */
const KEEP = new Set(['id', 'slug', 'name', 'preacher', 'leaderName', 'author', 'speaker', 'areas', 'socials', 'address', 'day', 'url', 'src', 'href', 'link', 'video', 'email', 'phone', 'kind', 'type', 'look', 'date', 'handle', 'spot', 'what', 'short', 'town', 'street', 'cityLine', 'initials', 'logo', 'colors', 'at', 'place', 'tone', 'file', 'layout', 'align', 'variant', 'icon', 'style', 'mode', 'size', 'color', 'bg', 'theme', 'photo', 'photos', 'hidden', 'order', 'key'])
/** Fields that hold wording even when it is a single word ("Baptism" as an event's title). */
export const WORDING = new Set(['title', 'label', 'heading', 'question', 'answer', 'text', 'body', 'summary', 'details', 'tagline', 'about', 'bio', 'note', 'caption', 'quote', 'detail', 'location', 'series', 'lede', 'intro', 'message', 'linkText', 'kicker', 'promo', 'sub', 'top', 'big', 'foot', 'blurb', 'button', 'when', 'where', 'meets', 'time', 'headline', 'paragraphs', 'points', 'done', 'times', 'online', 'role', 'subject', 'tag'])
/** Wording, as opposed to a setting the pages read: more than one word, or a field known to hold wording. */
export const isWording = (s: string, key: string) => /\s/.test(s.trim()) || WORDING.has(key)
/**
 * A church's own content in Spanish: every piece of text in `v` that has saved Spanish wording is swapped in.
 * Text with no saved Spanish yet stays as written and is reported through `onMiss`. Names are shown through t()
 * instead, because pages match on them (a ministry's sign-up, a service's day). A single word in a field that is
 * not known to hold wording is left alone unless the built-in list has it: it may be a setting, not something to read.
 */
export function localize<V>(v: V, lang: Lang, onMiss?: (s: string) => void): V {
  if (lang !== 'es') return v
  const walk = (x: unknown, key: string): unknown => {
    if (typeof x === 'string') {
      if (!isWording(x, key)) return DICT[x] ?? x
      const es = esText(x)
      if (es === x && onMiss) onMiss(x)
      return es
    }
    if (Array.isArray(x)) return x.map((y) => walk(y, key))
    if (x && typeof x === 'object' && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null)) {
      const o: Record<string, unknown> = {}
      for (const [k, val] of Object.entries(x)) o[k] = KEEP.has(k) ? val : walk(val, k)
      return o
    }
    return x
  }
  return walk(v, '') as V
}
