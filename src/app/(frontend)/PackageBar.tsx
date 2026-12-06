import React from 'react'
import { PACKAGES, type KitPackage } from '@/lib/packageView'

/** Demo-only strip above the website: which package you're viewing, and a switch. */
export function PackageBar({ pkg, path = '/' }: { pkg: KitPackage; path?: string }) {
  const current = PACKAGES.find((p) => p.id === pkg)!
  return (
    <aside className="pkgbar" aria-label="Kingdom Kit demo package">
      <p className="pkgbar__what">
        <b>Kingdom Kit demo.</b> <span>You’re viewing the {current.label} package: {current.adds.replace(/^Adds /, 'adds ').replace(/^W/, 'w')}.</span>
      </p>
      <div className="pkgbar__switch" role="group" aria-label="View as">
        {PACKAGES.map((p) => (
          <a key={p.id} href={`${path}?package=${p.id}`} aria-current={p.id === pkg ? 'true' : undefined} title={`${p.size}. ${p.adds}.`}>
            {p.label}
          </a>
        ))}
      </div>
    </aside>
  )
}
