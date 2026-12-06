import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { asPackage, FEATURES, GATED_ADMIN_PAGES, GATED_COLLECTIONS, GATED_PAGES, has, PACKAGE_COOKIE, pinnedPackage, type Feature } from './lib/packageView'

/**
 * Demo "view as": keeps each visitor's package choice and keeps pages outside that package closed.
 * On a real church site (KIT_PACKAGE set in Vercel) nothing here runs.
 */
export function proxy(req: NextRequest) {
  if (pinnedPackage()) return NextResponse.next()
  const url = req.nextUrl

  // /anything?package=sanctuary → remember it for this visitor, then show the same page without the tag.
  const pick = asPackage(url.searchParams.get('package'))
  if (pick) {
    const to = url.clone()
    to.searchParams.delete('package')
    const res = NextResponse.redirect(to)
    res.cookies.set(PACKAGE_COOKIE, pick, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })
    return res
  }

  const pkg = asPackage(req.cookies.get(PACKAGE_COOKIE)?.value) ?? 'cathedral'
  if (pkg === 'cathedral') return NextResponse.next()

  const parts = url.pathname.split('/').filter(Boolean)
  let feature: Feature | undefined
  if (parts[0] === 'admin') feature = parts[1] === 'collections' ? GATED_COLLECTIONS[parts[2]] : GATED_ADMIN_PAGES[parts[1]]
  else if (parts[0] === 'api') feature = GATED_COLLECTIONS[parts[1]]
  else if (parts.length) feature = GATED_PAGES[parts[0]]
  if (!feature || has(pkg, feature)) return NextResponse.next()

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
