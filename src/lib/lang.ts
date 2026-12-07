/**
 * English / Español for the public site. Spanish comes with the Cathedral package.
 * English text is the key: t('Plan your visit') returns the Spanish from lib/es.ts, or the English if there is none yet.
 * No server-only imports here, so client components and the request proxy can use it.
 */
import { ES } from './es'

export type Lang = 'en' | 'es'
export const LANG_COOKIE = 'kk_lang'
export const asLang = (v: unknown): Lang | null => (v === 'es' || v === 'en' ? v : null)
export type T = (s: string) => string
export const makeT =
  (lang: Lang): T =>
  (s) =>
    lang === 'es' ? (ES[s] ?? s) : s
