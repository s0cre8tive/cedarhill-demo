import { cookies } from 'next/headers'
import { asLang, LANG_COOKIE, makeT, type Lang } from './lang'
import { viewHas } from './viewPackage'
import { currentNames } from '../churches/current'
import { ownWording } from './wordingServer'

/** The language this visitor chose. Spanish is only offered when the package includes it. */
export async function getLang(): Promise<Lang> {
  try {
    const want = asLang((await cookies()).get(LANG_COOKIE)?.value)
    return want === 'es' && (await viewHas('spanish')) ? 'es' : 'en'
  } catch {
    return 'en'
  }
}
/** Translator for server pages, with the current church's names filled in. */
export async function getT() {
  const [lang, names, own] = await Promise.all([getLang(), currentNames(), ownWording()])
  return makeT(lang, names, own)
}
