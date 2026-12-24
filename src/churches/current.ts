import { cache } from 'react'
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
export const currentChurch = cache(async (): Promise<Church> => pinnedChurch() ?? CHURCHES[await currentLook()])

/** {church}, {short} and {town} for the site's built-in wording. */
export const currentNames = async () => namesOf(await currentChurch())

/**
 * Demo only: Cedar Hill's address, phone, service times and pastors come from the back office (staff can
 * edit them). The other sample churches show their own saved details until each church has its own
 * records in the back office.
 */
export const usesSavedDetails = (c: Church) => !pinnedPackage() && c.slug !== 'cedar'
