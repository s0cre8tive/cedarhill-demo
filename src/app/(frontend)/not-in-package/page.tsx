import React from 'react'
import { FEATURE_NAMES, FEATURES, PACKAGES, type Feature } from '@/lib/packageView'
import { viewPackage } from '@/lib/viewPackage'
import { currentChurch } from '@/churches/current'
import '../home.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Not in this package', robots: 'noindex' }

/** Shown when a demo visitor opens a page that the package they're viewing doesn't include. */
export default async function NotInPackage({ searchParams }: { searchParams: Promise<{ locked?: string }> }) {
  const key = (await searchParams).locked as Feature | undefined
  const feature = key && key in FEATURES ? key : undefined
  const [pkg, church] = await Promise.all([viewPackage(), currentChurch()])
  const need = feature ? FEATURES[feature] : 'sanctuary'
  const label = (id: string) => PACKAGES.find((p) => p.id === id)?.label ?? id
  return (
    <main className="pkg-locked">
      <p className="pkg-locked__kicker">Kingdom Kit demo</p>
      <h1>{feature ? `${FEATURE_NAMES[feature]}: part of the ${label(need)} package.` : `That’s part of the ${label(need)} package.`}</h1>
      <p>
        You’re viewing {church.short} as the <b>{label(pkg)}</b> package, which doesn’t include it.
      </p>
      <div className="pkg-locked__btns">
        <a className="btn btn--violet" href={`/?package=${need}`}>
          View as {label(need)}
        </a>
        <a className="btn btn--line" href="/">
          Back to the {label(pkg)} site
        </a>
      </div>
    </main>
  )
}
