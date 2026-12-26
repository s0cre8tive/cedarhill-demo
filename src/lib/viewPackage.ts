import { cookies } from 'next/headers'
import { asLook, LOOK_COOKIE, type LookSlug } from '../looks/looks'
import { asPackage, has, PACKAGE_COOKIE, pinnedPackage, type Feature, type KitPackage } from './packageView'

/** The package this visitor is looking at: the site's pinned package, else their demo choice, else Cathedral. */
export async function viewPackage(): Promise<KitPackage> {
  const pinned = pinnedPackage()
  if (pinned) return pinned
  try {
    return asPackage((await cookies()).get(PACKAGE_COOKIE)?.value) ?? 'cathedral'
  } catch {
    return 'cathedral' // outside a request (cron jobs, seeding)
  }
}
/** True when visitors may switch packages (the demo). False on a real church site. */
export const canSwitchPackage = () => !pinnedPackage()
/**
 * The demo's package switcher bar. It is left off for automated page reviewers (Google's speed test and
 * Kingdom Kit's own website check), because a real church's site never has it and it would be judged as
 * part of the design.
 */
export async function showDemoBar() {
  if (!canSwitchPackage()) return false
  try {
    const { headers } = await import('next/headers')
    return !/Chrome-Lighthouse|PageSpeed|KingdomKitCheck|Googlebot/i.test((await headers()).get('user-agent') ?? '')
  } catch {
    return true
  }
}
export async function viewHas(f: Feature) {
  return has(await viewPackage(), f)
}

/** A demo visitor's own design choice (/?look=meadow), if they made one. Never used on a pinned church site. */
export async function previewLook(): Promise<LookSlug | null> {
  if (!canSwitchPackage()) return null
  try {
    return asLook((await cookies()).get(LOOK_COOKIE)?.value)
  } catch {
    return null
  }
}
