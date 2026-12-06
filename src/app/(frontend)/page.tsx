import React from 'react'
import { getHomeData } from '@/lib/site'
import Home from './Home'
import { PackageBar } from './PackageBar'
import { canSwitchPackage, viewPackage } from '@/lib/viewPackage'
import { has } from '@/lib/packageView'
import './home.css'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [data, pkg] = await Promise.all([getHomeData(), viewPackage()])
  // What this package includes decides which links and extras the homepage shows.
  const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library') }
  return (
    <>
      {canSwitchPackage() && <PackageBar pkg={pkg} />}
      <Home data={data} on={on} />
    </>
  )
}
