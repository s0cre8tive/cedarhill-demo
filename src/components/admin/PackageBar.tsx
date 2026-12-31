import React from 'react'
import { FEATURE_NAMES, FEATURES, GATED_ADMIN_PAGES, GATED_COLLECTIONS, has, PACKAGES, type Feature } from '../../lib/packageView'
import { canSwitchPackage, viewPackage } from '../../lib/viewPackage'
import { KeepPlace } from '../KeepPlace'
import { DenominationPick } from '../DenominationPick'
import { DENOMINATION_COOKIE, demoDenomination, viewingOwn } from '../../churches/current'

/**
 * Demo-only strip across the top of the dashboard: which package you're viewing, and a switch.
 * It also hides menu items, dashboard cards and panels that the chosen package doesn't include
 * (src/proxy.ts keeps those pages closed if someone types the address).
 */
export const PackageBar = async () => {
  if (!canSwitchPackage()) return null
  const pkg = await viewPackage()
  const current = PACKAGES.find((p) => p.id === pkg)!
  const off = (Object.keys(FEATURES) as Feature[]).filter((f) => !has(pkg, f))

  const sel: string[] = []
  for (const [slug, f] of Object.entries(GATED_COLLECTIONS)) {
    if (!off.includes(f)) continue
    sel.push(`nav a[href$="/collections/${slug}"]`, `.dashboard__card-list li:has(a[href$="/collections/${slug}"])`, `.ch-welcome a[href*="/collections/${slug}"]`)
  }
  for (const [page, f] of Object.entries(GATED_ADMIN_PAGES)) {
    if (off.includes(f)) sel.push(`a[href$="/admin/${page}"]`, `.ch-welcome a[href*="/admin/${page}"]`)
  }
  for (const f of off) sel.push(`[data-pk="${f}"]`)
  if (off.includes('team')) sel.push('#nav-group-Team', '.dashboard__group:has(a[href$="/collections/teams"])', '.ch-bell', '.field-type:has(.ch-cm)', '.ch-cm')
  if (off.includes('sundays')) sel.push('#nav-group-Sundays', '.dashboard__group:has(a[href$="/collections/attendance"])')
  if (off.includes('guestCare')) sel.push('.ch-tour')
  if (off.includes('roles')) sel.push('.ch-welcome a[href*="approval"]')

  return (
    <div className="ch-pkgbar">
      <KeepPlace links=".ch-pkgbar__switch a" stay=".ch-pkgbar__switch a" />
      {sel.length > 0 && <style>{`${sel.join(',\n')} { display: none !important; }`}</style>}
      <p>
        <b>Demo.</b> Viewing the {current.label} package{off.length ? ` (hidden: ${off.map((f) => FEATURE_NAMES[f].toLowerCase()).join('; ')})` : ' (everything is on)'}.
      </p>
      {!(await viewingOwn()) && <DenominationPick value={await demoDenomination()} cookie={DENOMINATION_COOKIE} />}
      <div className="ch-pkgbar__switch" role="group" aria-label="View as">
        {PACKAGES.map((p) => (
          <a key={p.id} href={`/admin?package=${p.id}`} aria-current={p.id === pkg ? 'true' : undefined} title={`${p.size}. ${p.adds}.`}>
            {p.label}
          </a>
        ))}
      </div>
    </div>
  )
}
