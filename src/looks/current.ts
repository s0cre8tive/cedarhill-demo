import { getSiteInfo } from '@/lib/site'
import { previewLook } from '@/lib/viewPackage'
import type { LookSlug } from './looks'

/** The design in use right now: a demo visitor's own pick, else the one staff chose in the dashboard. */
export async function currentLook(): Promise<LookSlug> {
  const preview = await previewLook()
  if (preview) return preview
  try {
    return (await getSiteInfo()).info.look
  } catch {
    return 'cedar'
  }
}
