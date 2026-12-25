import { cache } from 'react'
import { pinnedPackage } from './packageView'
import { currentChurch } from '../churches/current'
import { NO_PLAN, type SitePlan } from '../looks/Sections'
import { cleanBlocks, cleanPages, type Block, type SitePage } from './blocks'

export type OwnWording = Record<string, string>

type Plans = Record<string, { order?: string[]; hidden?: string[] }>
const isObj = (o: unknown): o is Record<string, unknown> => Boolean(o) && typeof o === 'object' && !Array.isArray(o)

const doc = cache(async (): Promise<{ overrides: OwnWording; sections: Plans; blocks: Block[]; pages: SitePage[] }> => {
  try {
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })
    const d = await payload.findGlobal({ slug: 'wording', depth: 0 })
    const blocks = cleanBlocks((d as { blocks?: unknown })?.blocks)
    const pages = cleanPages((d as { pages?: unknown })?.pages)
    return { overrides: isObj(d?.overrides) ? (d.overrides as OwnWording) : {}, sections: isObj(d?.sections) ? (d.sections as Plans) : {}, blocks: Array.isArray(blocks) ? blocks : [], pages: Array.isArray(pages) ? pages : [] }
  } catch {
    return { overrides: {}, sections: {}, blocks: [], pages: [] }
  }
})
const saved = async () => (await doc()).overrides

/**
 * The lines this church has rewritten. On the demo they only apply to the visitor's own set-up church,
 * so the sample churches always read as designed.
 */
/** Built-in lines that read differently for a church with no building. The church can still reword them. */
const ONLINE: OwnWording = { 'Get directions': 'Join us online', 'Find us': 'Join us', 'Where we meet': 'Where we meet online' }
export const wordingFor = async (church: { fromSetup?: boolean; onlineOnly?: boolean }): Promise<OwnWording> => {
  if (!(pinnedPackage() || church.fromSetup)) return {}
  return church.onlineOnly ? { ...ONLINE, ...(await saved()) } : saved()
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

/** The sections this church added to its page. They go with the church, not with one design. */
export const siteBlocks = async (church: { fromSetup?: boolean }): Promise<Block[]> => (editsApply(church) ? (await doc()).blocks : [])

/** The pages this church added. Whether the plan in view includes pages is checked where they are shown. */
export const sitePages = async (church: { fromSetup?: boolean }): Promise<SitePage[]> => (editsApply(church) ? (await doc()).pages : [])
