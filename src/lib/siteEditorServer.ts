import { currentLook } from '../looks/current'
import { cookies, headers } from 'next/headers'
import { fillNames, namesOf, type Church } from '../churches/churches'
import manifest from '../wording/manifest.json'
import { editsApply, siteBlocks, sitePages, sitePlan, wordingFor } from './wordingServer'
import type { Block, SitePage } from './blocks'
import { has, PAGE_LIMIT } from './packageView'
import { viewPackage } from './viewPackage'
import { aiWriterReady } from './aiWriter'
import { BAND_LOOKS } from '../looks/bandLooks'

type Group = Array<{ label: string; items: Array<{ text: string; quiet?: boolean }> }>
const M = manifest as Record<string, Group>
/** Keep in step with OWN and POPUPS in components/admin/Wording.tsx. */
const OWN = ['cedar', 'lantern', 'meadow', 'summit', 'riverbend']
const POPUPS = ['lantern', 'meadow', 'summit', 'riverbend']

export type EditorProps = {
  /** False on the demo until the visitor has set up their own church: the sample churches are never edited. */
  ready: boolean
  look: string
  /** The design the site is showing now (Service Times & Contact, Website design). Staff can switch it from the site too. */
  design: string
  /** What is on the page now → the design's original line. How a clicked line is recognised. */
  lines: Record<string, string>
  plan: { order: string[]; hidden: string[] }
  /** Sections this church added to its page. */
  blocks: Block[]
  /** Pages this church added, and what its plan allows: no pages (Care), up to a number (Growth), or no limit (null, Embark). */
  pages: SitePage[]
  canPages: boolean
  pageLimit: number | null
  /** The writing helper ("Help me write"): Embark only, and only once its key is set. */
  canAI: boolean
  /** The scrolling band of words: on, off, or null when this design has none. */
  band: boolean | null
  admin: string
}

const squash = (s: string) => s.replace(/\s+/g, ' ').trim()

/**
 * What "Edit this page" needs, or null for anyone who is not signed-in staff. Visitors never receive the
 * editor: the check costs nothing for them because it only runs when a dashboard sign-in cookie is present.
 */
export async function siteEditor(church: Church): Promise<EditorProps | null> {
  const jar = await cookies()
  if (!jar.get('payload-token')) return null
  try {
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    const role = (user as unknown as { role?: string } | null)?.role
    if (role !== 'admin' && role !== 'editor') return null
    const admin = payload.config.routes.admin
    const ready = editsApply(church)
    const design = await currentLook()
    if (!ready) return { ready, look: church.slug, design, lines: {}, plan: { order: [], hidden: [] }, blocks: [], pages: [], canPages: false, pageLimit: 0, canAI: false, band: null, admin }
    const [own, plan, blocks, pages, pkg] = await Promise.all([wordingFor(church), sitePlan(church), siteBlocks(church), sitePages(church), viewPackage()])
    const names = namesOf(church)
    const lines: Record<string, string> = {}
    const groups = [M[OWN.includes(church.slug) ? church.slug : 'shared'], POPUPS.includes(church.slug) ? M.popups : [], M.forms]
    for (const g of groups) for (const s of g ?? []) for (const i of s.items) if (!i.quiet) lines[squash(fillNames(own[i.text] ?? i.text, names))] ??= i.text
    return { ready, look: church.slug, design, lines, plan: { order: plan.order, hidden: plan.hidden }, blocks, pages, canPages: has(pkg, 'pages'), pageLimit: PAGE_LIMIT[pkg], band: BAND_LOOKS.includes(church.slug) ? church.band !== false : null, canAI: has(pkg, 'aiWriter') && aiWriterReady(), admin }
  } catch {
    return null
  }
}
