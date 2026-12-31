import React from 'react'
import { PACKAGES, type KitPackage } from '@/lib/packageView'
import { LOOKS, type LookSlug } from '@/looks/looks'
import { CHURCHES } from '@/churches/churches'
import { KeepPlace } from '@/components/KeepPlace'
import { DenominationPick } from '@/components/DenominationPick'
import { DENOMINATION_COOKIE, demoDenomination } from '@/churches/current'
import './pkgbar.css'

/** Demo-only strip above the website: which package and sample church (design) you're viewing, with a switch for each. */
export async function PackageBar({ pkg, look = 'cedar', mine }: { pkg: KitPackage; look?: LookSlug; mine?: string }) {
  const denomination = await demoDenomination()
  const current = PACKAGES.find((p) => p.id === pkg)!
  const design = LOOKS.find((l) => l.slug === look)!
  const here = look === 'cedar' ? '/' : `/look/${look}`
  return (
    <aside className="pkgbar" aria-label="Kingdom Kit demo">
      <KeepPlace links=".pkgbar a" stay=".pkgbar__switch a" />
      <p className="pkgbar__what">
        <b>Kingdom Kit demo.</b>{' '}
        <span>
          {current.label} package, {design.name} design.{' '}
          {mine ? (
            <>
              Your setup: {mine}. <a href={`${here}?mine=off`}>Back to the sample churches</a>
            </>
          ) : (
            <>Sample church: {CHURCHES[look].name}.</>
          )}
        </span>
      </p>
      <div className="pkgbar__right">
        {/* The samples in a denomination's words. A visitor's own set-up church follows its own setting instead. */}
        {!mine && <DenominationPick value={denomination} cookie={DENOMINATION_COOKIE} />}
        <details className="pkgbar__looks">
          <summary>Design: {design.name}</summary>
          <div className="pkgbar__menu">
            {LOOKS.map((l) => (
              <a key={l.slug} href={`/look/${l.slug}`} aria-current={l.slug === look ? 'true' : undefined}>
                <b>
                  {l.name}
                </b>
                <small>
                  {CHURCHES[l.slug].name} · {l.blurb}
                </small>
              </a>
            ))}
          </div>
        </details>
        <div className="pkgbar__switch" role="group" aria-label="View as package">
          {PACKAGES.map((p) => (
            <a key={p.id} href={`${here}?package=${p.id}`} aria-current={p.id === pkg ? 'true' : undefined} title={`${p.size}. ${p.adds}.`}>
              {p.label}
            </a>
          ))}
        </div>
      </div>
    </aside>
  )
}
