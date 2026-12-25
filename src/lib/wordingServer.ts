import { cache } from 'react'
import { pinnedPackage } from './packageView'
import { currentChurch } from '../churches/current'
import { NO_PLAN, type SitePlan } from '../looks/Sections'

export type OwnWording = Record<string, string>

type Plans = Record<string, { order?: string[]; hidden?: string[] }>
const isObj = (o: unknown): o is Record<string, unknown> => Boolean(o) && typeof o === 'object' && !Array.isArray(o)

const doc = cache(async (): Promise<{ overrides: OwnWording; sections: Plans }> => {
  try {
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })
    const d = await payload.findGlobal({ slug: 'wording', depth: 0 })
    return { overrides: isObj(d?.overrides) ? (d.overrides as OwnWording) : {}, sections: isObj(d?.sections) ? (d.sections as Plans) : {} }
  } catch {
    return { overrides: {}, sections: {} }
  }
})
const saved = async () => (await doc()).overrides

/**
 * The lines this church has rewritten. On the demo they only apply to the visitor's own set-up church,
 * so the sample churches always read as designed.
 */
/** Built-in lines that read differently for a church with no building. The church can still reword them. */
const ONLINE: OwnWording = { 'Get directions': 'Join us online', 'Find us': 'Join us', 'Where we meet': 'Where we meet online' }
export const wordingFor = async (church: { fromSetup?: boolean; online?: boolean }): Promise<OwnWording> => {
  if (!(pinnedPackage() || church.fromSetup)) return {}
  return church.online ? { ...ONLINE, ...(await saved()) } : saved()
}
export const ownWording = cache(async (): Promise<OwnWording> => wordingFor(await currentChurch()))

/** True where this church's own edits show: always on its own site; on the demo, only for the visitor's set-up church. */
export const editsApply = (church: { fromSetup?: boolean }) => Boolean(pinnedPackage() || church.fromSetup)

/** The order this church put its sections in for a design, and the ones it switched off. */
export const sitePlan = async (church: { fromSetup?: boolean; slug: string }): Promise<SitePlan> => {
  if (!editsApply(church)) return NO_PLAN
  const p = (await doc()).sections[church.slug]
  return { order: Array.isArray(p?.order) ? p.order : [], hidden: Array.isArray(p?.hidden) ? p.hidden : [] }
}
