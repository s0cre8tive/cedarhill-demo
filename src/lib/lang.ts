/**
 * English / Español for the public site. Spanish comes with the Cathedral package.
 * English text is the key: t('Plan your visit') returns the Spanish from lib/es.ts, or the English if there is none yet.
 * The church is never written into the wording: {church}, {short} and {town} are filled in with the current
 * church's names, in both languages. t('Make {short} home') reads "Make Lantern Street home".
 * No server-only imports here, so client components and the request proxy can use it.
 */
import { ES } from './es'
import { CHURCHES, fillNames, namesOf, type ChurchNames } from '../churches/churches'

export type Lang = 'en' | 'es'
export const LANG_COOKIE = 'kk_lang'
export const asLang = (v: unknown): Lang | null => (v === 'es' || v === 'en' ? v : null)
export type T = (s: string) => string
export const DEFAULT_NAMES: ChurchNames = namesOf(CHURCHES.cedar)
export const makeT =
  (lang: Lang, names: ChurchNames = DEFAULT_NAMES): T =>
  (s) =>
    fillNames(lang === 'es' ? (ES[s] ?? s) : s, names)
