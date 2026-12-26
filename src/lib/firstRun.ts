import type { Payload } from 'payload'
import { loadStarterContent, LEAD_PASTORS } from './starter'
import { loadPortrait } from './portraits'
import { loadStarterSundays } from './starterSundays'
import { scanCare } from './care'
import { teamCommOn } from './package'
import { pinnedPackage } from './packageView'
import { loadStarterTeam } from './starterTeam'

/**
 * Runs when the site starts. On a brand-new database it loads the Cedar Hill
 * demo content and photos. It never creates logins — on a live site the first
 * person to visit /admin creates the Pastor / Admin account.
 */
export async function firstRun(payload: Payload) {
  try {
    // A paying church's own site (its plan is fixed by KIT_PACKAGE) never gets the demo's made-up guests and members.
    await loadStarterContent(payload, { skipPeople: Boolean(pinnedPackage()) })
    await upgradeDemo(payload)
  } catch (err) {
    payload.logger.error({ err, msg: 'First-run setup skipped' })
  }
}

/** One-time updates for demos that were set up before a content change. */
async function upgradeDemo(payload: Payload) {
  // Nov 2026: check-in, serve, sign-ups, Watch and the Sunday Recap. Older demos get their sample data once.
  if (process.env.DEMO_RESET !== 'off') {
    const [slots, people] = await Promise.all([payload.count({ collection: 'serve-slots' }), payload.count({ collection: 'people' })])
    if (!slots.totalDocs && people.totalDocs) {
      await loadStarterSundays(payload)
      await scanCare(payload)
      payload.logger.info('Added the Sundays demo content (check-in, serve, recap)')
    }
  }
  // Nov 2026: Team Communication (Cathedral). Demos set up before it get the sample teams once.
  if (process.env.DEMO_RESET !== 'off' && teamCommOn()) {
    const [teams, people] = await Promise.all([payload.count({ collection: 'teams' }), payload.count({ collection: 'people' })])
    if (!teams.totalDocs && people.totalDocs && (await loadStarterTeam(payload))) {
      payload.logger.info('Added the Team Communication demo content')
    }
  }
  // Oct 2026: "Pastor Renee Walker" became "Pastors Jacob & Renee Walker" with a couple photo.
  const old = await payload.find({ collection: 'leaders', where: { name: { equals: 'Pastor Renee Walker' } }, limit: 1, depth: 0 })
  const doc = old.docs[0]
  if (!doc) return
  const photo = await loadPortrait(payload, LEAD_PASTORS.name)
  await payload.update({
    collection: 'leaders',
    id: doc.id,
    context: { skipLog: true },
    data: { ...LEAD_PASTORS, photo: photo ?? null } as never,
  })
  payload.logger.info('Updated the lead pastors to Jacob & Renee Walker')
}
