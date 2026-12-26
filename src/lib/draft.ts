import { cookies, headers } from 'next/headers'
import type { Church } from '../churches/churches'

export type DraftState = {
  /** The church has set up its site and has not published it yet. */
  draft: boolean
  /** The person looking is signed in to the dashboard, so they may see the draft. */
  staff: boolean
}

/**
 * A church's own site is a private draft until staff press Publish. The sample churches are never drafts.
 * The sign-in check only runs for a draft, and only when a dashboard cookie is present, so it costs
 * visitors to a published site nothing.
 */
export async function draftState(church: Church): Promise<DraftState> {
  if (!church.fromSetup || church.published) return { draft: false, staff: false }
  try {
    if (!(await cookies()).get('payload-token')) return { draft: true, staff: false }
    const { getPayload } = await import('payload')
    const config = (await import('@payload-config')).default
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    return { draft: true, staff: Boolean(user) }
  } catch {
    return { draft: true, staff: false }
  }
}
