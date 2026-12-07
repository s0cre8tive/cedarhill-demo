import { cookies } from 'next/headers'
import { asLang, LANG_COOKIE, makeT, type Lang } from './lang'
import { viewHas } from './viewPackage'

/** The language this visitor chose. Spanish is only offered when the package includes it. */
export async function getLang(): Promise<Lang> {
  try {
    const want = asLang((await cookies()).get(LANG_COOKIE)?.value)
    return want === 'es' && (await viewHas('spanish')) ? 'es' : 'en'
  } catch {
    return 'en'
  }
}
export async function getT() {
  return makeT(await getLang())
}
