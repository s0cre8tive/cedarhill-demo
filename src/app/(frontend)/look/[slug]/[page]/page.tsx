import React from 'react'
import { notFound } from 'next/navigation'
import { getHomeData } from '@/lib/site'
import { has } from '@/lib/packageView'
import { canSwitchPackage, viewPackage } from '@/lib/viewPackage'
import { asLook, lookBySlug } from '@/looks/looks'
import { Summit, SUMMIT_PAGES, type SummitPage } from '@/looks/Summit'
import { getSermonLibrary, getUpcomingEvents } from '@/looks/summitData'
import { getLang } from '@/lib/langServer'
import { makeT } from '@/lib/lang'
import { wordingFor } from '@/lib/wordingServer'
import { getLookExtras } from '@/looks/extras'
import { PackageBar } from '../../../PackageBar'
import { namesOf } from '@/churches/churches'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

const TITLES: Record<string, string> = { sermons: 'Sermons', events: 'Events', new: 'New here' }
/** Designs whose layout has pages of its own, and which pages. Summit is the first. */
const pageOf = (slug: string | null, page: string): SummitPage | null =>
  slug === 'summit' && (SUMMIT_PAGES as readonly string[]).includes(page) ? (page as SummitPage) : null

export async function generateMetadata({ params }: { params: Promise<{ slug: string; page: string }> }) {
  const { slug, page } = await params
  const look = asLook(slug)
  if (!look || !pageOf(look, page)) return {}
  // The site's title template adds the church's name.
  return { title: TITLES[page] }
}

/** A page of its own inside a ready-made design: /look/summit/sermons, /events and /new. */
export default async function LookSubPage({ params, searchParams }: { params: Promise<{ slug: string; page: string }>; searchParams: Promise<{ s?: string }> }) {
  const p = await params
  const slug = asLook(p.slug)
  const page = pageOf(slug, p.page)
  if (!slug || !page) notFound()
  const [data, pkg, extras, sp] = await Promise.all([getHomeData(), viewPackage(), getLookExtras(), searchParams])
  const lang = await getLang()
  const t = makeT(lang, namesOf(data.church), await wordingFor(data.church))
  const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library'), spanish: has(pkg, 'spanish') }
  const more = {
    sermons: page === 'sermons' && on.library ? await getSermonLibrary() : undefined,
    events: page === 'events' ? await getUpcomingEvents() : undefined,
    pick: typeof sp.s === 'string' ? sp.s : undefined,
  }
  return (
    <>
      {canSwitchPackage() && <PackageBar pkg={pkg} look={slug} />}
      <Summit look={lookBySlug(slug)} data={data} on={on} extras={extras} t={t} lang={lang} page={page} more={more} />
    </>
  )
}
