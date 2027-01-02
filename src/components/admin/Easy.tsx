import { CopyLink } from './CopyLink'
import type { AdminViewServerProps, Payload } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'
import { canEmail, emailService } from '../../lib/emailList'
import { kitPackage } from '../../lib/package'
import { pinnedPackage } from '../../lib/packageView'
import { domainState, KK_MAIL, siteAddress } from '../../lib/domain'
import { prayerBoardOn } from '../../lib/prayerBoard'
import { DomainClient } from './DomainClient'
import { welcomeCanSend } from '../../lib/welcome'

/**
 * Two plain screens that keep the back office easy:
 *   /admin/photos       every place a photo shows on the site, with what is there now
 *   /admin/connections  every outside tool the site works with, each with one button
 * Neither has settings of its own: each button opens the one place that thing is changed.
 */

async function frame(props: AdminViewServerProps, path: string, body: (payload: Payload, admin: string) => Promise<React.ReactNode>) {
  const { initPageResult, params, searchParams } = props
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}${path}`)}`)
  const role = (user as unknown as { role?: string }).role
  if (role !== 'admin' && role !== 'editor') redirect(admin)
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={user ?? undefined}
      visibleEntities={visibleEntities}
      viewActions={payload.config.admin?.components?.actions}
    >
      <div className="ch-pipe ch-easy">{await body(payload, admin)}</div>
    </DefaultTemplate>
  )
}

/** The places a photo shows, in the order a visitor meets them. `show` is how many the site uses. */
const SPOTS = [
  { value: 'hero', name: 'Homepage header', note: 'The first thing a visitor sees. The newest three take turns.', show: 3 },
  { value: 'heroVideo', name: 'Header video', note: 'Plays in place of the header photos on designs with a video header. Growth and Embark.', show: 1, video: true },
  { value: 'gallery', name: 'Homepage photo strip', note: 'A row of life-of-the-church photos. The newest three show.', show: 3 },
  { value: 'visit', name: 'Plan your visit section', note: 'One photo beside your visit form.', show: 1 },
  { value: 'sermon', name: 'Sermon artwork', note: 'Used when a sermon has no video picture.', show: 1 },
] as const

type Photo = { id: string | number; url?: string | null; alt?: string | null; spot?: string | null; mimeType?: string | null; sizes?: { card?: { url?: string | null } | null } | null }

export async function Photos(props: AdminViewServerProps) {
  return frame(props, '/photos', async (payload, admin) => {
    const all = (await payload.find({ collection: 'media', where: { spot: { not_equals: 'library' } }, sort: '-createdAt', limit: 200, depth: 0 })).docs as unknown as Photo[]
    const video = kitPackage() !== 'chapel'
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Website · Photos</p>
            <h1>Photos, by where they show</h1>
            <p className="ch-welcome__sub">Each box is a place on your website. Replace a photo and the site updates right away. An empty box means the site is showing a plain background there.</p>
          </div>
        </div>
        <div className="ch-spots">
          {SPOTS.filter((s) => !('video' in s) || video).map((s) => {
            const here = all.filter((p) => p.spot === s.value).slice(0, s.show)
            const empty = Array.from({ length: Math.max(0, s.show - here.length) })
            return (
              <section key={s.value} className="ch-spot">
                <header>
                  <h2>{s.name}</h2>
                  <p>{s.note}</p>
                </header>
                <div className="ch-spot__row">
                  {here.map((p) => (
                    <a key={p.id} className="ch-spot__photo" href={`${admin}/collections/media/${p.id}`}>
                      {String(p.mimeType ?? '').startsWith('video') ? <span className="ch-spot__clip">Video clip</span> : <img src={p.sizes?.card?.url || p.url || ''} alt={p.alt || ''} loading="lazy" />}
                      <b>Replace</b>
                    </a>
                  ))}
                  {empty.map((_, i) => (
                    <a key={`e${i}`} className="ch-spot__photo ch-spot__photo--empty" href={`${admin}/collections/media/create?spot=${s.value}`}>
                      <span aria-hidden="true">+</span>
                      <b>Add {'video' in s ? 'a clip' : 'a photo'}</b>
                    </a>
                  ))}
                </div>
                {here.length >= s.show && (
                  <a className="ch-spot__more" href={`${admin}/collections/media/create?spot=${s.value}`}>
                    Add a newer one
                  </a>
                )}
              </section>
            )
          })}
          <section className="ch-spot ch-spot--links">
            <header>
              <h2>Photos that belong to something</h2>
              <p>These are changed where that thing is edited.</p>
            </header>
            <div className="ch-spot__links">
              <a href={`${admin}/setup?step=logo`}>Your logo</a>
              <a href={`${admin}/collections/leaders`}>Pastor and staff portraits</a>
              <a href={`${admin}/collections/ministries`}>Ministry photos</a>
              <a href={`${admin}/collections/events`}>Event flyers</a>
              <a href={`${admin}/collections/media`}>Every photo you have uploaded</a>
            </div>
          </section>
        </div>
      </>
    )
  })
}

/** Prayer requests: their own screen, out of the general Inbox. */
export async function Prayer(props: AdminViewServerProps) {
  return frame(props, '/prayer', async (payload, admin) => {
    const user = props.initPageResult.req.user
    // Read as the signed-in person, so "Pastors only" requests stay with Pastor / Admin logins.
    const res = await payload.find({ collection: 'inbox', where: { formType: { equals: 'prayer' } }, sort: '-createdAt', limit: 200, depth: 0, user, overrideAccess: false }).catch(() => null)
    type Row = { id: number | string; name?: string | null; status?: string | null; summary?: string | null; visibility?: string | null; board?: boolean | null; boardOk?: boolean | null; prayed?: number | null; createdAt: string }
    const rows = (res?.docs ?? []) as unknown as Row[]
    const words = (r: Row) => {
      const m = String(r.summary ?? '').match(/Prayer request: ([\s\S]*?)(?:\n[A-Z][^\n:]{2,40}: |$)/)
      const t = (m ? m[1] : String(r.summary ?? '')).trim()
      return t.length > 220 ? `${t.slice(0, 220)}…` : t
    }
    const groups = [
      ['new', 'New'],
      ['following-up', 'Praying and following up'],
      ['done', 'Done'],
    ] as const
    const boardOn = await prayerBoardOn()
    const waiting = boardOn ? rows.filter((r) => r.board && !r.boardOk).length : 0
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">People and follow-up · Prayer requests</p>
            <h1>Prayer requests</h1>
            <p className="ch-welcome__sub">
              Every prayer request from your website, kept apart from the rest of the Inbox. All of them are private. Requests marked “Pastors only” show only to Pastor / Admin logins.
              {boardOn ? ' A request shows on your prayer board only if the person asked to share it and you said yes.' : ''}
            </p>
          </div>
          {boardOn && (
            <a className="ch-btn ch-btn--line" href="/prayer-board" target="_blank" rel="noopener noreferrer">
              See the prayer board
            </a>
          )}
        </div>
        {waiting > 0 && (
          <p className="ch-dom__demo">
            {waiting === 1 ? '1 request is' : `${waiting} requests are`} waiting for your yes before showing on the prayer board. Open each one, read it, and tick “Show this on the prayer board”.
          </p>
        )}
        {rows.length === 0 && <p className="ch-dom__note">No prayer requests yet. When someone sends one from your website, it shows here.</p>}
        {groups.map(([key, title]) => {
          const list = rows.filter((r) => (r.status ?? 'new') === key)
          if (!list.length) return null
          return (
            <section className="ch-pray" key={key} aria-label={title}>
              <h2>
                {title} <span>{list.length}</span>
              </h2>
              {list.map((r) => (
                <a className="ch-pray__row" key={String(r.id)} href={`${admin}/collections/inbox/${r.id}`}>
                  <div>
                    <b>{r.name || 'Anonymous'}</b>
                    <span>{new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' })}</span>
                    {r.visibility === 'pastors' && <i className="is-private">Pastors only</i>}
                    {r.board && (r.boardOk ? <i className="is-on">On the board · {Number(r.prayed) || 0} prayed</i> : <i className="is-wait">Asked to share · waiting for your yes</i>)}
                    {!r.board && <i>Private</i>}
                  </div>
                  <p>{words(r)}</p>
                </a>
              ))}
            </section>
          )
        })}
      </>
    )
  })
}

/** Your website address: connect the domain a church owns, or ask Kingdom Kit for a new one. */
export async function Domain(props: AdminViewServerProps) {
  return frame(props, '/domain', async (payload) => {
    const role = (props.initPageResult.req.user as unknown as { role?: string } | null)?.role
    const start = await domainState(payload)
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Website · Your website address</p>
            <h1>Your website address</h1>
            <p className="ch-welcome__sub">The address people type to find you, like yourchurch.org. Use one you already own, or ask us for a new one.</p>
          </div>
        </div>
        {role === 'admin' ? <DomainClient start={start} address={siteAddress()} mail={KK_MAIL} /> : <p className="ch-dom__demo">Only a Pastor / Admin login can change the website address. Ask your pastor or site admin.</p>}
      </>
    )
  })
}

export async function Connections(props: AdminViewServerProps) {
  return frame(props, '/connections', async (payload, admin) => {
    const [info, extras, brand, series] = await Promise.all([
      payload.findGlobal({ slug: 'church-info', depth: 0 }).catch(() => null),
      payload.findGlobal({ slug: 'site-extras', depth: 0 }).catch(() => null),
      payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null),
      payload.findGlobal({ slug: 'welcome-series' as never, depth: 0 }).catch(() => null),
    ])
    const i = info as { givingLink?: string | null; liveLink?: string | null } | null
    const x = extras as { instagram?: string | null; facebook?: string | null; youtube?: string | null; tiktok?: string | null; reviewLink?: string | null } | null
    const site = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')
    const b = brand as { analyticsId?: string | null } | null
    const dom = brand as { siteDomain?: string | null; siteDomainLive?: boolean | null } | null
    const socials = [x?.facebook, x?.instagram, x?.youtube, x?.tiktok].filter(Boolean).length
    const list = emailService()
    const growth = kitPackage() !== 'chapel'
    const cards: Array<{ name: string; does: string; on: boolean; state: string; href?: string; action?: string; copy?: string; how?: string }> = [
      { name: 'Online giving', does: 'Your Give button opens the giving page you already use: Tithe.ly, Pushpay, Planning Center Giving or any other.', on: Boolean(i?.givingLink), state: i?.givingLink ? 'Connected' : 'Not connected', href: `${admin}/setup?step=links`, action: i?.givingLink ? 'Change the link' : 'Paste your giving link' },
      { name: 'Livestream', does: 'Your Watch live button opens your stream on YouTube, Facebook Live or Vimeo.', on: Boolean(i?.liveLink), state: i?.liveLink ? 'Connected' : 'Not connected', href: `${admin}/setup?step=links`, action: i?.liveLink ? 'Change the link' : 'Paste your stream link' },
      { name: 'Social pages', does: 'Facebook, Instagram, YouTube and TikTok links in every footer.', on: socials > 0, state: socials ? `${socials} of 4 connected` : 'Not connected', href: `${admin}/setup?step=links`, action: socials ? 'Change your links' : 'Add your pages' },
      { name: 'Visitor counts', does: 'Google Analytics shows how many people visit and which pages they read.', on: Boolean(b?.analyticsId), state: b?.analyticsId ? 'Connected' : 'Not connected', href: `${admin}/setup?step=links`, action: b?.analyticsId ? 'Change the ID' : 'Add your Analytics ID' },
      ...(growth
        ? [
            { name: 'Email list', does: 'People who sign up on your site are added to your Mailchimp or Kit list.', on: Boolean(list), state: list ? `Connected to ${list}` : 'Not connected', ...(list ? {} : { action: 'Ask us to connect it', href: 'mailto:getstarted@kingdomkit.co?subject=Connect%20our%20email%20list' }) },
            { name: 'Welcome emails', does: 'Three short emails to every first-time guest, sent by themselves over the first week.', on: Boolean((series as { on?: boolean } | null)?.on) && welcomeCanSend(), state: (series as { on?: boolean } | null)?.on ? (welcomeCanSend() ? 'On' : 'Switched on. Sends from your own church site, not from this demo') : 'Off', href: `${admin}/globals/welcome-series`, action: 'Edit the emails' },
          ]
        : []),
      ...(growth
        ? [
            {
              name: 'Planning Center',
              does: 'Your Planning Center events, sign-ups and groups show on your site by themselves, each on its own page. Change something in Planning Center and your site follows.',
              on: false,
              state: pinnedPackage() ? 'Not connected yet' : 'Sample on this demo',
              ...(pinnedPackage()
                ? { action: 'Ask us to connect it', href: 'mailto:getstarted@kingdomkit.co?subject=Connect%20our%20Planning%20Center' }
                : { action: 'See the sample pages', href: '/calendar', how: 'The sample has three pages: /calendar, /signups and /groups.' }),
            },
          ]
        : []),
      { name: 'Your website address', does: 'Use your own address, like yourchurch.org. Connect one you own or ask us for a new one.', on: Boolean(dom?.siteDomainLive), state: dom?.siteDomainLive ? `Connected: ${dom.siteDomain}` : dom?.siteDomain ? 'Waiting for your change to show up' : 'Not connected', href: `${admin}/domain`, action: 'Open your website address' },
      { name: 'Google reviews', does: 'A “Leave us a Google review” button on your link page, so members can review you in one tap.', on: Boolean(x?.reviewLink), state: x?.reviewLink ? 'Connected' : 'Not connected', href: `${admin}/globals/site-extras`, action: x?.reviewLink ? 'Change the link' : 'Paste your review link' },
      { name: 'Church calendar', does: 'Your events as a calendar people can add to Google Calendar, Apple Calendar or Outlook. It updates by itself when you add an event.', on: true, state: 'Always on', action: 'Copy the calendar link', copy: `${site || 'your site address'}/calendar.ics`, how: 'Share this link with your members. In Google Calendar it goes under “Other calendars”, then “From URL”.' },
      { name: 'Sermon feed', does: 'Your latest sermons as a feed. Mailchimp and Kit can use it to email each new sermon by themselves.', on: true, state: 'Always on', action: 'Copy the feed link', copy: `${site || 'your site address'}/sermons.xml`, how: 'Paste this into Mailchimp or Kit where it asks for a feed. It is read by those tools, not by people.' },
      { name: 'Email sending', does: 'Reminders, sign-up confirmations and the Sunday Recap go out from your church’s address.', on: canEmail(), state: canEmail() ? 'Connected' : 'Set up by Kingdom Kit when your site goes live' },
    ]
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Website · Connections</p>
            <h1>What your site is connected to</h1>
            <p className="ch-welcome__sub">Every outside tool your website works with is on this one screen. Each has one button. Nothing here needs a technical person.</p>
          </div>
        </div>
        <div className="ch-conns">
          {cards.map((c) => (
            <section key={c.name} className={`ch-conn${c.on ? ' is-on' : ''}`}>
              <p className="ch-conn__state">{c.state}</p>
              <h2>{c.name}</h2>
              <p>{c.does}</p>
              {c.how && <p className="ch-conn__how">{c.how}</p>}
              {c.copy && <code className="ch-conn__link">{c.copy}</code>}
              {c.copy && c.action && <CopyLink link={c.copy} label={c.action} />}
              {c.href && c.action && (
                <a className="ch-btn ch-btn--line" href={c.href}>
                  {c.action}
                </a>
              )}
            </section>
          ))}
        </div>
      </>
    )
  })
}
