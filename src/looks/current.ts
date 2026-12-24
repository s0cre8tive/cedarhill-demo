import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { previewLook } from '@/lib/viewPackage'
import { asLook, type LookSlug } from './looks'

/** The design staff picked in the dashboard (Service Times & Contact, Website design). */
export const staffLook = cache(async (): Promise<LookSlug> => {
  try {
    const payload = await getPayload({ config })
    const ci = await payload.findGlobal({ slug: 'church-info', depth: 0 })
    return asLook((ci as { look?: string | null }).look) ?? 'cedar'
  } catch {
    return 'cedar'
  }
})

/** The design in use right now: a demo visitor's own pick, else the one staff chose in the dashboard. */
export async function currentLook(): Promise<LookSlug> {
  return (await previewLook()) ?? (await staffLook())
}
