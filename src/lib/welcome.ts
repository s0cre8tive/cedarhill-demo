import type { Payload } from 'payload'
import { canEmail } from './emailList'
import { pinnedPackage } from './packageView'
import { kitPackage } from './package'
import { WELCOME_DEFAULTS } from '../globals/WelcomeSeries'

/**
 * The welcome email series: three short emails to a first-time guest.
 * Email 1 goes when the form arrives; emails 2 and 3 go from the morning job, a set number of days later.
 * Each guest's place in the series is kept on their form response (welcomeStep), and "Stop welcome
 * emails" on that response ends it. Never sends from the shared demo, where anyone can type any address.
 */

/** Forms that mean "I am new here". Prayer requests, salvation and membership get a person, not a series. */
export const WELCOME_FORMS = ['visit', 'card', 'connect']

type Series = Record<string, unknown> & { on?: boolean | null }
type Response = { id: string | number; name?: string | null; email?: string | null; formType?: string | null; createdAt?: string; welcomeStep?: number | null; welcomeStop?: boolean | null }
export type WelcomeStep = { days: number; subject: string; body: string }

export function welcomeSteps(series: Series | null): WelcomeStep[] {
  return WELCOME_DEFAULTS.map((d, i) => ({
    days: i === 0 ? 0 : Math.max(1, Number(series?.[`days${i + 1}`]) || d.days),
    subject: String(series?.[`subject${i + 1}`] || d.subject),
    body: String(series?.[`body${i + 1}`] || d.body),
  }))
}

/** Swaps the {first}, {church}, {times} and {visit} markers for the real thing. Pure. */
export function fillWelcome(text: string, v: { first: string; church: string; times: string; visit: string }) {
  return text.replace(/\{(first|church|times|visit)\}/g, (_, k: keyof typeof v) => v[k])
}

/** True when this site may send the series at all: a real church on a plan with Guest Care, with email set up. */
export const welcomeCanSend = () => Boolean(pinnedPackage()) && kitPackage() !== 'chapel' && canEmail()

async function context(payload: Payload) {
  const [series, brand, info] = await Promise.all([
    payload.findGlobal({ slug: 'welcome-series' as never, depth: 0 }).catch(() => null),
    payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null),
    payload.findGlobal({ slug: 'church-info', depth: 0 }).catch(() => null),
  ])
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')
  const b = brand as { name?: string | null } | null
  const i = info as { services?: Array<{ name?: string | null; day?: string | null; time?: string | null }> | null; street?: string | null; cityLine?: string | null } | null
  const times = (i?.services ?? []).map((s) => [s.day, s.time, s.name].filter(Boolean).join(' · ')).filter(Boolean).join('\n') || 'See our website for service times.'
  return {
    series: series as Series | null,
    church: b?.name || 'our church',
    times,
    visit: `${site}/visit`,
    address: [i?.street, i?.cityLine].filter(Boolean).join(', '),
  }
}

async function sendStep(payload: Payload, r: Response, n: number, ctx: Awaited<ReturnType<typeof context>>) {
  const step = welcomeSteps(ctx.series)[n]
  if (!step || !r.email) return false
  const v = { first: String(r.name || 'there').trim().split(/\s+/)[0], church: ctx.church, times: ctx.times, visit: ctx.visit }
  const foot = `\n\n${ctx.church}${ctx.address ? `\n${ctx.address}` : ''}\n\nYou are getting this because you filled in a form on our website. Reply to this email if you would rather not hear from us again.`
  await payload.sendEmail({ to: r.email, subject: fillWelcome(step.subject, v), text: fillWelcome(step.body, v) + foot })
  await payload.update({ collection: 'inbox', id: r.id, data: { welcomeStep: n + 1 } as never, context: { skipLog: true, noCrm: true } })
  return true
}

/** Email 1, when a form arrives. Quietly does nothing when the series is off or this site may not send. */
export async function welcomeOnArrival(payload: Payload, r: Response) {
  if (!welcomeCanSend() || !r.email || !WELCOME_FORMS.includes(String(r.formType))) return false
  const ctx = await context(payload)
  if (!ctx.series?.on) return false
  // One series per address: a guest who fills in two forms is not started twice.
  const earlier = await payload.find({ collection: 'inbox', where: { and: [{ email: { equals: r.email } }, { welcomeStep: { greater_than: 0 } }] }, limit: 1, depth: 0 })
  if (earlier.totalDocs) return false
  return sendStep(payload, r, 0, ctx)
}

/** Emails 2 and 3, from the morning job. */
export async function runWelcome(payload: Payload) {
  if (!welcomeCanSend()) return { skipped: 'This site does not send welcome emails.' }
  const ctx = await context(payload)
  if (!ctx.series?.on) return { skipped: 'Welcome emails are switched off.' }
  const steps = welcomeSteps(ctx.series)
  const waiting = await payload.find({
    collection: 'inbox',
    where: { and: [{ welcomeStep: { greater_than: 0 } }, { welcomeStep: { less_than: steps.length } }, { welcomeStop: { not_equals: true } }] },
    limit: 300,
    depth: 0,
  })
  let sent = 0
  for (const r of waiting.docs as unknown as Response[]) {
    const n = Number(r.welcomeStep) || 0
    const dueAt = new Date(r.createdAt || 0).getTime() + steps[n].days * 864e5
    if (Date.now() < dueAt) continue
    try {
      if (await sendStep(payload, r, n, ctx)) sent++
    } catch (err) {
      payload.logger.error({ err, msg: 'Could not send a welcome email' })
    }
  }
  return { waiting: waiting.totalDocs, sent }
}
