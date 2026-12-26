import React from 'react'
import { FooterSocial } from '@/looks/FooterSocial'
import { redirect } from 'next/navigation'
import { getHomeData } from '@/lib/site'
import Home from './Home'
import { PackageBar } from './PackageBar'
import { canSwitchPackage, previewLook, viewPackage, showDemoBar } from '@/lib/viewPackage'
import { has } from '@/lib/packageView'
import './home.css'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [data, pkg, preview] = await Promise.all([getHomeData(), viewPackage(), previewLook()])
  // The design staff picked in the dashboard (or, on the demo, the one this visitor is previewing).
  const look = preview ?? data.info.look
  if (look !== 'cedar') redirect(`/look/${look}`)
  // What this package includes decides which links and extras the homepage shows.
  const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library'), spanish: has(pkg, 'spanish') }
  return (
    <>
      {(await showDemoBar()) && <PackageBar pkg={pkg} mine={data.church.fromSetup ? data.church.name : undefined} />}
      <Home data={data} on={on} social={<FooterSocial />} />
    </>
  )
}
