import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'
import { visitSigOk } from '../../lib/visitCode'

type Row = { id: number | string; formType?: string; name?: string | null; arrivedAt?: string | null; meta?: { service?: string; date?: string; children?: boolean } | null }
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })

/**
 * /admin/arrive: where the welcome team lands when they scan a guest's welcome desk code. The first scan marks
 * the guest as arrived. Any signed-in login can scan, volunteers too: they see the guest's name, the service
 * they planned for and whether they are bringing children, and nothing else. Without a code, office logins
 * see who has arrived today.
 */
export async function Arrive({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  const q = (searchParams ?? {}) as Record<string, string | string[] | undefined>
  const v = typeof q.v === 'string' ? q.v : ''
  const k = typeof q.k === 'string' ? q.k : ''
  const back = `${admin}/arrive${v ? `?v=${encodeURIComponent(v)}&k=${encodeURIComponent(k)}` : ''}`
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(back)}`)
  const role = (user as unknown as { role?: string }).role
  const office = role === 'admin' || role === 'editor'

  let guest: Row | null = null
  let first = false
  let bad = false
  if (v) {
    if (/^\d{1,12}$/.test(v) && visitSigOk(v, k)) {
      const doc = (await payload.findByID({ collection: 'inbox', id: v, depth: 0, overrideAccess: true }).catch(() => null)) as unknown as Row | null
      if (doc && doc.formType === 'visit') {
        guest = doc
        if (!doc.arrivedAt) {
          first = true
          const now = new Date().toISOString()
          await payload.update({ collection: 'inbox', id: doc.id, data: { arrivedAt: now } as never, overrideAccess: true, context: { skipLog: true, noCrm: true } }).catch(() => null)
          guest = { ...doc, arrivedAt: now }
        }
      } else bad = true
    } else bad = true
  }

  // Who has arrived since midnight, Eastern time. Office logins only.
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
  const today = office
    ? ((await payload.find({ collection: 'inbox', where: { and: [{ formType: { equals: 'visit' } }, { arrivedAt: { greater_than: new Date(Date.now() - 36 * 3600e3).toISOString() } }] }, sort: '-arrivedAt', limit: 100, depth: 0, overrideAccess: true }).catch(() => null))?.docs ?? [])
        .map((d) => d as unknown as Row)
        .filter((d) => d.arrivedAt && new Date(d.arrivedAt).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) === day)
    : []
  const plan = (g: Row) => [g.meta?.service && !/^not sure/i.test(g.meta.service) ? g.meta.service : '', g.meta?.children ? 'Bringing children' : ''].filter(Boolean).join(' · ')

  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={payload} permissions={permissions} searchParams={searchParams} user={user ?? undefined} visibleEntities={visibleEntities} viewActions={payload.config.admin?.components?.actions}>
      <div className="ch-pipe ch-easy ch-arr">
        {guest && (
          <section className="ch-arr__hit" role="status">
            <p className="ch-kicker">{first ? 'Checked in' : `Already checked in at ${guest.arrivedAt ? clock(guest.arrivedAt) : 'an earlier time'}`}</p>
            <h1>{guest.name || 'A guest'} is here</h1>
            {plan(guest) && <p className="ch-arr__plan">{plan(guest)}</p>}
            <p className="ch-welcome__sub">Say hello, show them around, and help them find a seat.</p>
            {office && (
              <a className="ch-btn ch-btn--line" href={`${admin}/collections/inbox/${guest.id}`}>
                Open their visit request
              </a>
            )}
          </section>
        )}
        {bad && (
          <section className="ch-arr__hit is-bad" role="alert">
            <h1>That code did not work</h1>
            <p className="ch-welcome__sub">Ask the guest for their name and welcome them in. Their visit request is in the Inbox.</p>
          </section>
        )}
        {!guest && !bad && (
          <div className="ch-pipe__head">
            <div>
              <p className="ch-kicker">Sundays · Welcome desk</p>
              <h1>Welcome desk</h1>
              <p className="ch-welcome__sub">Guests who plan a visit get a welcome desk code. Point a phone camera at it and open the link. The guest is marked as arrived, and their name shows here.</p>
            </div>
          </div>
        )}
        {office && (
          <section className="ch-pray" aria-label="Here today">
            <h2>
              Here today <span>{today.length}</span>
            </h2>
            {today.length === 0 && <p className="ch-dom__note">No one has been checked in with a code yet today.</p>}
            {today.map((g) => (
              <a className="ch-pray__row" key={String(g.id)} href={`${admin}/collections/inbox/${g.id}`}>
                <div>
                  <b>{g.name || 'A guest'}</b>
                  <span>{g.arrivedAt ? clock(g.arrivedAt) : ''}</span>
                  {plan(g) && <i>{plan(g)}</i>}
                </div>
              </a>
            ))}
          </section>
        )}
      </div>
    </DefaultTemplate>
  )
}
