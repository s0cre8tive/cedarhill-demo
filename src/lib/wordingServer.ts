import { cache } from 'react'
import { pinnedPackage } from './packageView'
import { currentChurch } from '../churches/current'

export type OwnWording = Record<string, string>

const saved = cache(async (): Promise<OwnWording> => {
  try {
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })
    const doc = await payload.findGlobal({ slug: 'wording', depth: 0 })
    const o = doc?.overrides
    return o && typeof o === 'object' && !Array.isArray(o) ? (o as OwnWording) : {}
  } catch {
    return {}
  }
})

/**
 * The lines this church has rewritten. On the demo they only apply to the visitor's own set-up church,
 * so the sample churches always read as designed.
 */
export const wordingFor = async (church: { fromSetup?: boolean }): Promise<OwnWording> => (pinnedPackage() || church.fromSetup ? saved() : {})
export const ownWording = cache(async (): Promise<OwnWording> => wordingFor(await currentChurch()))
