import { cookies, headers } from 'next/headers'
import { fillNames, namesOf, type Church } from '../churches/churches'
import manifest from '../wording/manifest.json'
import { editsApply, siteBlocks, sitePlan, wordingFor } from './wordingServer'
import type { Block } from './blocks'

type Group = Array<{ label: string; items: Array<{ text: string; quiet?: boolean }> }>
const M = manifest as Record<string, Group>
/** Keep in step with OWN and POPUPS in components/admin/Wording.tsx. */
const OWN = ['cedar', 'lantern', 'meadow', 'summit', 'riverbend']
const POPUPS = ['lantern', 'meadow', 'summit', 'riverbend']

export type EditorProps = {
  /** False on the demo until the visitor has set up their own church: the sample churches are never edited. */
  ready: boolean
  look: string
  /** What is on the page now → the design's original line. How a clicked line is recognised. */
  lines: Record<string, string>
  plan: { order: string[]; hidden: string[] }
  /** Sections this church added to its page. */
  blocks: Block[]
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
    if (!ready) return { ready, look: church.slug, lines: {}, plan: { order: [], hidden: [] }, blocks: [], admin }
    const [own, plan, blocks] = await Promise.all([wordingFor(church), sitePlan(church), siteBlocks(church)])
    const names = namesOf(church)
    const lines: Record<string, string> = {}
    const groups = [M[OWN.includes(church.slug) ? church.slug : 'shared'], POPUPS.includes(church.slug) ? M.popups : [], M.forms]
    for (const g of groups) for (const s of g ?? []) for (const i of s.items) if (!i.quiet) lines[squash(fillNames(own[i.text] ?? i.text, names))] ??= i.text
    return { ready, look: church.slug, lines, plan: { order: plan.order, hidden: plan.hidden }, blocks, admin }
  } catch {
    return null
  }
}
