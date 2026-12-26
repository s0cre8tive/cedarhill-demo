import { cache } from 'react'
import { cookies } from 'next/headers'
import { MINE_COOKIE } from '../globals/Brand'
import { fromBrand, savedBrand } from './saved'
import { currentLook } from '../looks/current'
import { pinnedPackage } from '../lib/packageView'
import { CHURCHES, namesOf, type Church } from './churches'
import { pinnedChurch } from './pinned'

export { pinnedChurch }

/**
 * The church this page, form, email or dashboard screen belongs to.
 * A real church's site is always its one church (see pinned.ts).
 * Demo: each ready-made design is its own sample church, so it follows the design in view.
 */
export const currentChurch = cache(async (): Promise<Church> => {
  // A real church: its own answers from Brand & Church Details, on top of the saved set it started from.
  const pinned = pinnedChurch()
  if (pinned) return fromBrand(pinned, await savedBrand())
  // Demo: the sample church for the design in view, unless this visitor has run the setup and is looking at their own.
  const sample = CHURCHES[await currentLook()]
  if (!(await viewingOwn())) return sample
  const brand = await savedBrand()
  return brand?.setupDone ? fromBrand(sample, brand) : sample
})

/** Demo only: has this visitor finished the setup and not gone back to the sample churches? */
export async function viewingOwn() {
  if (pinnedPackage()) return false
  try {
    return (await cookies()).get(MINE_COOKIE)?.value === '1'
  } catch {
    return false
  }
}

/** {church}, {short} and {town} for the site's built-in wording. */
export const currentNames = async () => namesOf(await currentChurch())

/**
 * Demo only: Cedar Hill's address, phone, service times and pastors come from the back office (staff can
 * edit them). The other sample churches show their own saved details until each church has its own
 * records in the back office.
 */
export const usesSavedDetails = (c: Church) => !pinnedPackage() && c.slug !== 'cedar' && !c.fromSetup
