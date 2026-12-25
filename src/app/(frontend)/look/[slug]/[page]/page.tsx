import React from 'react'
import { notFound } from 'next/navigation'
import { getHomeData } from '@/lib/site'
import { has } from '@/lib/packageView'
import { canSwitchPackage, viewPackage } from '@/lib/viewPackage'
import { asLook, lookBySlug } from '@/looks/looks'
import { Summit, SUMMIT_PAGES, type SummitPage } from '@/looks/Summit'
import { Riverbend } from '@/looks/Riverbend'
import { Daybreak, DAYBREAK_PAGES, type DaybreakPage } from '@/looks/Daybreak'
import { Bloom, BLOOM_PAGES, type BloomPage } from '@/looks/Bloom'
import { Overflow } from '@/looks/Overflow'
import { Anthem } from '@/looks/Anthem'
import { getSermonLibrary, getUpcomingEvents } from '@/looks/summitData'
import { getLang } from '@/lib/langServer'
import { makeT } from '@/lib/lang'
import { getLookExtras } from '@/looks/extras'
import { PackageBar } from '../../../PackageBar'
import { CHURCHES, namesOf } from '@/churches/churches'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

const TITLES: Record<string, string> = { sermons: 'Sermons', events: 'Events', new: 'New here', give: 'Give', ministries: 'Ministries', steps: 'Next steps', prayer: 'Prayer request' }
/** Designs whose layout has pages of its own, and which pages. Summit and Riverbend share one set; Daybreak adds Give; Bloom, Overflow and Anthem add Ministries, Next steps and Prayer request too. */
const PAGES: Record<string, readonly string[]> = { summit: SUMMIT_PAGES, riverbend: SUMMIT_PAGES, daybreak: DAYBREAK_PAGES, bloom: BLOOM_PAGES, overflow: BLOOM_PAGES, anthem: BLOOM_PAGES }
const pageOf = (slug: string | null, page: string): DaybreakPage | BloomPage | null => (slug !== null && PAGES[slug]?.includes(page) ? (page as DaybreakPage | BloomPage) : null)

export async function generateMetadata({ params }: { params: Promise<{ slug: string; page: string }> }) {
  const { slug, page } = await params
  const look = asLook(slug)
  // A spotlight page (a special night, a fast) is titled with its own name.
  const spot = look === 'daybreak' ? CHURCHES.daybreak.spotlights?.find((s) => s.slug === page) : undefined
  if (spot) return { title: spot.title }
  if (!look || !pageOf(look, page)) return {}
  // The site's title template adds the church's name.
  return { title: TITLES[page] }
}

/** A page of its own inside a ready-made design: /look/summit/sermons, /look/riverbend/events and so on. */
export default async function LookSubPage({ params, searchParams }: { params: Promise<{ slug: string; page: string }>; searchParams: Promise<{ s?: string }> }) {
  const p = await params
  const slug = asLook(p.slug)
  const [data, pkg, extras, sp] = await Promise.all([getHomeData(), viewPackage(), getLookExtras(), searchParams])
  // Daybreak: a sample church's spotlight pages, saved with the church (see ChurchSpotlight).
  const spot = slug === 'daybreak' && data.demo && data.church.slug === 'daybreak' ? data.church.spotlights?.find((s) => s.slug === p.page) : undefined
  const page = spot ? 'spot' : pageOf(slug, p.page)
  if (!slug || !page) notFound()
  const lang = await getLang()
  const t = makeT(lang, namesOf(data.church))
  const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library'), spanish: has(pkg, 'spanish') }
  const more = {
    sermons: page === 'sermons' && on.library ? await getSermonLibrary() : undefined,
    events: page === 'events' ? await getUpcomingEvents() : undefined,
    pick: typeof sp.s === 'string' ? sp.s : undefined,
  }
  const shared = { look: lookBySlug(slug), data, on, extras, t, lang, more }
  return (
    <>
      {canSwitchPackage() && <PackageBar pkg={pkg} look={slug} />}
      {slug === 'anthem' ? <Anthem {...shared} page={page as BloomPage} /> : slug === 'overflow' ? <Overflow {...shared} page={page as BloomPage} /> : slug === 'bloom' ? <Bloom {...shared} page={page as BloomPage} /> : slug === 'daybreak' ? <Daybreak {...shared} page={page as DaybreakPage} spot={spot} /> : slug === 'riverbend' ? <Riverbend {...shared} page={page as SummitPage} /> : <Summit {...shared} page={page as SummitPage} />}
    </>
  )
}
