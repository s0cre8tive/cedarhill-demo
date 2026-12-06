import { cookies } from 'next/headers'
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
export async function viewHas(f: Feature) {
  return has(await viewPackage(), f)
}
