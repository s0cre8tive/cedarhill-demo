import React from 'react'
import { notFound } from 'next/navigation'
import { getHomeData } from '@/lib/site'
import { has } from '@/lib/packageView'
import { canSwitchPackage, viewPackage, showDemoBar } from '@/lib/viewPackage'
import { asLook, lookBySlug } from '@/looks/looks'
import { Look } from '@/looks/Look'
import { Lantern } from '@/looks/Lantern'
import { Meadow } from '@/looks/Meadow'
import { Hearth } from '@/looks/Hearth'
import { Summit } from '@/looks/Summit'
import { Riverbend } from '@/looks/Riverbend'
import { Daybreak } from '@/looks/Daybreak'
import { Renew } from '@/looks/Renew'
import { Bloom } from '@/looks/Bloom'
import { Overflow } from '@/looks/Overflow'
import { Anthem } from '@/looks/Anthem'
import { Mosaic } from '@/looks/Mosaic'
import { getLang } from '@/lib/langServer'
import { makeT } from '@/lib/lang'
import { wordingFor } from '@/lib/wordingServer'
import { getLookExtras } from '@/looks/extras'
import { PackageBar } from '../../PackageBar'
import { namesOf } from '@/churches/churches'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

/** The church in one of the ready-made designs. The original design lives at "/" (the proxy sends /look/cedar there). */
export default async function LookPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = asLook((await params).slug)
  if (!slug || slug === 'cedar') notFound()
  const [data, pkg, extras] = await Promise.all([getHomeData(), viewPackage(), getLookExtras()])
  const lang = await getLang()
  const t = makeT(lang, namesOf(data.church), await wordingFor(data.church))
  const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library'), spanish: has(pkg, 'spanish') }
  return (
    <>
      {(await showDemoBar()) && <PackageBar pkg={pkg} look={slug} mine={data.church.fromSetup ? data.church.name : undefined} />}
      {/* Lantern, Meadow, Hearth, Summit, Riverbend, Daybreak, Renew, Bloom, Overflow, Anthem and Mosaic have their own layouts. */}
      {slug === 'lantern' ? (
        <Lantern look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'meadow' ? (
        <Meadow look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'hearth' ? (
        <Hearth look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'summit' ? (
        <Summit look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'riverbend' ? (
        <Riverbend look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'daybreak' ? (
        <Daybreak look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'renew' ? (
        <Renew look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'bloom' ? (
        <Bloom look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'overflow' ? (
        <Overflow look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'mosaic' ? (
        <Mosaic look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : slug === 'anthem' ? (
        <Anthem look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      ) : (
        <Look look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} />
      )}
    </>
  )
}
