import React from 'react'
import { FooterSocial } from '@/looks/FooterSocial'
import { notFound } from 'next/navigation'
import { getHomeData, ownPages, shownBlocks, staffViewing } from '@/lib/site'
import { blockKey } from '@/lib/blocks'
import { has } from '@/lib/packageView'
import { canSwitchPackage, previewLook, viewPackage, showDemoBar } from '@/lib/viewPackage'
import { Added, type OwnPageParts } from '@/looks/Added'
import { lookBySlug } from '@/looks/looks'
import { Look } from '@/looks/Look'
import { Lantern } from '@/looks/Lantern'
import { Meadow } from '@/looks/Meadow'
import { Summit } from '@/looks/Summit'
import { Riverbend } from '@/looks/Riverbend'
import { Hearth } from '@/looks/Hearth'
import { Daybreak } from '@/looks/Daybreak'
import { Renew } from '@/looks/Renew'
import { Overflow } from '@/looks/Overflow'
import { Bloom } from '@/looks/Bloom'
import { Anthem } from '@/looks/Anthem'
import { Mosaic } from '@/looks/Mosaic'
import { getLookExtras } from '@/looks/extras'
import { getLang } from '@/lib/langServer'
import { makeT } from '@/lib/lang'
import { wordingFor } from '@/lib/wordingServer'
import { namesOf } from '@/churches/churches'
import Home from '../Home'
import { PackageBar } from '../PackageBar'
import { HomeLinks } from './HomeLinks'
// Cedar's stylesheet, kept inside Cedar's own wrapper so it cannot touch the other designs (scripts/scope-home.mjs).
import '../home.scoped.css'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

const find = async (slug: string) => (await ownPages()).find((p) => p.slug === slug) ?? null

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const p = await find((await params).page)
  // The site's title template adds the church's name.
  return p ? { title: p.title, description: p.intro || undefined } : {}
}

/**
 * A page the church added itself (Growth and Embark): /missions, /our-story and so on. It is a heading and a
 * list of the same ready-made sections the home page can hold. The design in use draws it, with the same menu
 * and footer as its home page. Built and edited with "Edit this page" on the site.
 */
export default async function OwnPage({ params }: { params: Promise<{ page: string }> }) {
  const page = await find((await params).page)
  if (!page) notFound()
  const [data, pkg, extras, preview, blocks, lang] = await Promise.all([getHomeData(), viewPackage(), getLookExtras(), previewLook(), shownBlocks(page.blocks, await staffViewing()), getLang()])
  // The design staff picked in the dashboard (or, on the demo, the one this visitor is previewing).
  const slug = preview ?? data.info.look
  const t = makeT(lang, namesOf(data.church), await wordingFor(data.church))
  const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library'), spanish: has(pkg, 'spanish') }
  const custom: OwnPageParts = {
    title: page.title,
    intro: page.intro,
    body: blocks.map((b) => <Added key={b.id} block={b} data-kk-sec={blockKey(b.id)} />),
  }
  const shared = { look: lookBySlug(slug), data, on, extras, t, lang, custom }
  return (
    <>
      {(await showDemoBar()) && <PackageBar pkg={pkg} look={slug === 'cedar' ? undefined : slug} mine={data.church.fromSetup ? data.church.name : undefined} />}
      {slug === 'cedar' ? (
        <Home data={data} on={on} custom={custom} social={<FooterSocial />} />
      ) : slug === 'lantern' ? (
        <Lantern {...shared} />
      ) : slug === 'meadow' ? (
        <Meadow {...shared} />
      ) : slug === 'summit' ? (
        <Summit {...shared} />
      ) : slug === 'riverbend' ? (
        <Riverbend {...shared} />
      ) : slug === 'hearth' ? (
        <Hearth {...shared} />
      ) : slug === 'daybreak' ? (
        <Daybreak {...shared} />
      ) : slug === 'renew' ? (
        <Renew {...shared} />
      ) : slug === 'overflow' ? (
        <Overflow {...shared} />
      ) : slug === 'bloom' ? (
        <Bloom {...shared} />
      ) : slug === 'anthem' ? (
        <Anthem {...shared} />
      ) : slug === 'mosaic' ? (
        <Mosaic {...shared} />
      ) : (
        <Look {...shared} />
      )}
      {/* The design's menu and footer link to sections of the home page; from here those links go home first. */}
      <HomeLinks home={slug === 'cedar' ? '/' : `/look/${slug}`} />
    </>
  )
}
