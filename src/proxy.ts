import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { asLook, LOOK_COOKIE } from './looks/looks'
import { asLang, LANG_COOKIE } from './lib/lang'
import { asPackage, FEATURES, GATED_ADMIN_PAGES, GATED_COLLECTIONS, GATED_PAGES, has, PACKAGE_COOKIE, pinnedPackage, type Feature } from './lib/packageView'

/**
 * The English / Español switch runs on every site: it remembers the visitor's language.
 * Demo "view as": keeps each visitor's package choice and keeps pages outside that package closed.
 * On a real church site (KIT_PACKAGE set in Vercel) nothing past the language switch runs.
 */
export function proxy(req: NextRequest) {
  const url = req.nextUrl

  // /anything?lang=es → remember the language, then show the same page.
  const lang = asLang(url.searchParams.get('lang'))
  if (lang) {
    const to = url.clone()
    to.searchParams.delete('lang')
    const res = NextResponse.redirect(to)
    res.cookies.set(LANG_COOKIE, lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
    return res
  }

  if (pinnedPackage()) return NextResponse.next()

  // /anything?package=sanctuary → remember it for this visitor, then show the same page without the tag.
  const pick = asPackage(url.searchParams.get('package'))
  if (pick) {
    const to = url.clone()
    to.searchParams.delete('package')
    const res = NextResponse.redirect(to)
    res.cookies.set(PACKAGE_COOKIE, pick, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })
    return res
  }

  // Demo: /?mine=off leaves the church a visitor set up and goes back to the sample churches.
  if (url.searchParams.get('mine') === 'off') {
    const to = url.clone()
    to.searchParams.delete('mine')
    const res = NextResponse.redirect(to)
    res.cookies.delete('kk_mine')
    return res
  }

  // /look/meadow → show that design and remember it for this visitor, so "/" and the back links follow.
  // /look/cedar is the original design at "/". /?look=site forgets the choice (back to what staff picked).
  const seg = url.pathname.split('/').filter(Boolean)
  // A design's own pages (/look/summit/sermons) count as that design too.
  const lookPick = seg[0] === 'look' && seg.length >= 2 ? asLook(seg[1]) : null
  const keep = { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' as const }
  if (lookPick === 'cedar') {
    const to = url.clone()
    to.pathname = '/'
    const res = NextResponse.redirect(to)
    res.cookies.set(LOOK_COOKIE, 'cedar', keep)
    return res
  }
  if (url.searchParams.has('look')) {
    const to = url.clone()
    const want = asLook(to.searchParams.get('look'))
    to.searchParams.delete('look')
    if (want) to.pathname = `/look/${want}`
    const res = NextResponse.redirect(to)
    if (!want) res.cookies.delete(LOOK_COOKIE)
    return res
  }
  const pass = () => {
    const res = NextResponse.next()
    if (lookPick && req.cookies.get(LOOK_COOKIE)?.value !== lookPick) res.cookies.set(LOOK_COOKIE, lookPick, keep)
    return res
  }

  const pkg = asPackage(req.cookies.get(PACKAGE_COOKIE)?.value) ?? 'cathedral'
  if (pkg === 'cathedral') return pass()

  const parts = url.pathname.split('/').filter(Boolean)
  let feature: Feature | undefined
  if (parts[0] === 'admin') feature = parts[1] === 'collections' ? GATED_COLLECTIONS[parts[2]] : GATED_ADMIN_PAGES[parts[1]]
  else if (parts[0] === 'api') feature = GATED_COLLECTIONS[parts[1]]
  else if (parts.length) feature = GATED_PAGES[parts[0]]
  if (!feature || has(pkg, feature)) return pass()

  if (parts[0] === 'api') {
    return NextResponse.json({ errors: [{ message: `This is part of the ${FEATURES[feature]} package.` }] }, { status: 403 })
  }
  const to = url.clone()
  to.pathname = parts[0] === 'admin' ? '/admin' : '/not-in-package'
  to.search = `?locked=${feature}`
  return NextResponse.redirect(to)
}

export const config = {
  // Everything except Next's own files and files with an extension (images, fonts, icons).
  matcher: ['/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)'],
}
