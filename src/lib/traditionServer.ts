import { cache } from 'react'
import { currentChurch } from '../churches/current'
import { reword, traditionOf } from '../churches/traditions'

/**
 * The back office in the church's own words: `say` turns a built-in label or help line into its tradition's
 * wording (Sabbath check-in, Priests and leaders). Sample churches on the demo read as written.
 */
export const officeWords = cache(async () => {
  const church = await currentChurch().catch(() => null)
  const t = traditionOf(church?.tradition)
  return { t, chosen: Boolean(church?.tradition), say: (s: string) => reword(t, s, true) }
})
