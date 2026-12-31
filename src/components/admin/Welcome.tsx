import { kitBrand } from './Brand'
import { officeWords } from '../../lib/traditionServer'
import type { Payload, TypedUser, Where } from 'payload'
import React from 'react'
import { ResetDemo } from './ResetDemo'
import { setupChecklist } from '../../lib/setupChecklist'
import { emailService } from '../../lib/emailList'
import { missingPeople } from '../../lib/care'
import { openServeShifts } from '../../lib/recap'
import { teamCommOn } from '../../lib/package'
import { TeamBoard } from './TeamBoard'
import { currentChurch } from '../../churches/current'
import { pinnedPackage } from '../../lib/packageView'
import { PublishSite } from './PublishSite'
import { siteAddress } from '../../lib/domain'
import { CheckGains } from './CheckGains'
import { gainsFor, gapKeys, holdBacks, scoreNow } from '../../lib/checkGains'
import type { CheckResult } from '../../lib/headStart'
import { PUBLISH_NEEDS } from '../../lib/setupEndpoints'

type Props = { payload: Payload; user?: TypedUser | null }
type U = { name?: string; role?: string; ministry?: unknown } | null

function greeting() {
  const h = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/New_York' }).format(new Date()),
  )
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const ICONS = {
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z',
  approve: 'M9 12l2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  clock: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  event: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  photo: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
  board: 'M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v13h-4z',
  check: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  people: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
}

const Ic = ({ d }: { d: string }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

const ago = (iso: string) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** What is showing on the site today, in the words a visitor reads. */
async function siteNow(payload: Payload) {
  const today = new Date(new Date().toDateString()).toISOString()
  const day = (iso: unknown) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(String(iso)))
  const [banner, info, events, sermons, photos] = await Promise.all([
    payload.findGlobal({ slug: 'announcement', depth: 0 }).catch(() => null),
    payload.findGlobal({ slug: 'church-info', depth: 0 }).catch(() => null),
    payload.find({ collection: 'events', where: { and: [{ date: { greater_than_equal: today } }, { approval: { equals: 'live' } }] }, sort: 'date', limit: 3, depth: 0 }).catch(() => null),
    payload.find({ collection: 'sermons', sort: '-date', limit: 1, depth: 0 }).catch(() => null),
    payload.count({ collection: 'media', where: { spot: { not_equals: 'library' } } }).catch(() => null),
  ])
  const b = banner as { show?: boolean | null; message?: string | null; hideAfter?: string | null } | null
  const live = b?.show && b.message && (!b.hideAfter || new Date(b.hideAfter).getTime() + 864e5 > Date.now())
  const services = ((info as { services?: Array<{ name?: string | null; day?: string | null; time?: string | null }> | null } | null)?.services ?? []).map((x) => [x.day, x.time].filter(Boolean).join(' · ') || x.name || '')
  const s = sermons?.docs[0] as { title?: string; date?: string } | undefined
  const days = s?.date ? Math.floor((Date.now() - new Date(s.date).getTime()) / 864e5) : null
  return {
    banner: live ? String(b?.message) : '',
    service: services[0] || '',
    moreServices: Math.max(0, services.length - 1),
    events: (events?.docs ?? []).map((e) => `${day(e.date)} · ${e.title}`),
    sermon: s?.title || '',
    sermonAge: days === null ? '' : days <= 0 ? 'Posted today' : days < 8 ? `Posted ${days} day${days === 1 ? '' : 's'} ago` : `Posted ${day(s?.date)}. A new one may be due`,
    photos: photos?.totalDocs ?? 0,
  }
}

export const Welcome = async ({ payload, user }: Props) => {
  const church = await currentChurch()
  // The home screen speaks the church's tradition: Sabbath check-in, homily, priests.
  const { say } = await officeWords()
  const brandNow = await payload.findGlobal({ slug: 'brand', depth: 0 })
  const setupDone = Boolean(brandNow.setupDone)
  const published = Boolean(brandNow.published)
  // After setup: what is still sample content. On the demo, only for the visitor who set up their own church.
  const staff = (user as unknown as U)?.role === 'admin' || (user as unknown as U)?.role === 'editor'
  const checklist = staff && setupDone && (pinnedPackage() || church.fromSetup) ? await setupChecklist(payload, payload.config.routes.admin) : []
  // The old site's score from the head start: its gaps are listed first, so the lowest scores improve first.
  const before = (checklist.length ? brandNow.checkBefore : null) as CheckResult | null
  const gaps = gapKeys(before)
  const todo = checklist.filter((i) => !i.done).sort((a, b) => Number(gaps.has(b.key)) - Number(gaps.has(a.key)))
  const gains = gainsFor(before, checklist)
  // An estimate of the new site's score, shown while it is still being set up (a measured score replaces it after publishing).
  const estimate = brandNow.checkAfter ? null : scoreNow(before, gains)
  const pointsFor = (key: string) => gains.filter((g) => g.state === 'todo' && g.task === key).reduce((s, g) => s + g.points, 0)
  const admin = payload.config.routes.admin
  const u = user as unknown as U
  // "On your site right now": the five things staff change most weeks, as a visitor sees them today.
  const now = staff ? await siteNow(payload) : null
  const first = String(u?.name ?? '').split(' ')[0]
  const isLeader = u?.role === 'leader'

  // Volunteers (Cathedral) get Team Communication and nothing else.
  if (u?.role === 'volunteer') {
    return (
      <section className="ch-welcome">
        <div className="ch-welcome__head">
          <div>
            <p className="ch-kicker">{church.name} · Team</p>
            <h1>
              {greeting()}
              {first ? `, ${first}` : ''}.
            </h1>
            <p className="ch-welcome__sub">Here’s what your team needs you to know.</p>
          </div>
          <a className="ch-btn" href={`${admin}/teams`}>
            Go to my teams
          </a>
        </div>
        {teamCommOn() && user ? (
          <TeamBoard payload={payload} user={user} />
        ) : (
          <p className="ch-team__empty">Team Communication isn’t turned on for this site. Ask the church office.</p>
        )}
        <p className="ch-hint">
          Tip: choose how often we email you under <a href={`${admin}/account`}>your account</a>.
        </p>
      </section>
    )
  }
  const today = new Date(new Date().setHours(0, 0, 0, 0)).toISOString()

  let newCount = 0
  let pending = 0
  let upcoming = 0
  let changes: Array<{ id: string | number; summary?: string | null; source?: string | null; status?: string | null; by?: string | null; createdAt: string; href?: string | null }> = []
  let myMinistry: { id: string | number; name: string } | null = null
  let newGuests = 0
  let dueCount = 0
  let myTasks: Array<{ id: string | number; title: string; due?: string | null; person?: { id: string | number; fullName?: string | null } | null; late: boolean }> = []
  const meId = String((user as unknown as { id?: string | number } | null)?.id ?? '')
  const endOfToday = new Date(new Date().setHours(23, 59, 59, 999)).toISOString()

  try {
    const me = (user as unknown as { id?: string | number } | null)?.id
    if (me) {
      const mineOpen: { and: Where[] } = { and: [{ assignedTo: { equals: me } }, { done: { not_equals: true } }] }
      const [ng, due, list] = await Promise.all([
        payload.count({ collection: 'people', where: { stage: { equals: 'new-guest' } } }),
        payload.count({ collection: 'follow-ups', where: { and: [...mineOpen.and, { due: { less_than_equal: endOfToday } }] } }),
        payload.find({ collection: 'follow-ups', where: mineOpen, sort: 'due', limit: 5, depth: 1 }),
      ])
      newGuests = ng.totalDocs
      dueCount = due.totalDocs
      myTasks = list.docs.map((t) => ({
        id: t.id,
        title: t.title,
        due: t.due as string | null,
        person: (t.person && typeof t.person === 'object' ? t.person : null) as { id: string | number; fullName?: string | null } | null,
        late: Boolean(t.due && String(t.due).slice(0, 10) < new Date().toISOString().slice(0, 10)),
      }))
    }
  } catch {
    /* nice-to-have */
  }

  try {
    if (isLeader) {
      const mid = typeof u?.ministry === 'object' && u?.ministry ? (u.ministry as { id: string | number }).id : u?.ministry
      if (mid) {
        const m = await payload.findByID({ collection: 'ministries', id: mid as string, depth: 0 }).catch(() => null)
        if (m) myMinistry = { id: m.id, name: m.name }
        const [p, up] = await Promise.all([
          payload.count({ collection: 'events', where: { and: [{ ministry: { equals: mid } }, { approval: { equals: 'pending' } }] } }),
          payload.count({ collection: 'events', where: { and: [{ ministry: { equals: mid } }, { date: { greater_than_equal: today } }] } }),
        ])
        pending = p.totalDocs
        upcoming = up.totalDocs
      }
    } else {
      const [inbox, p, up, log] = await Promise.all([
        payload.count({ collection: 'inbox', where: { status: { equals: 'new' } }, user, overrideAccess: false }),
        payload.count({ collection: 'events', where: { approval: { equals: 'pending' } } }),
        payload.count({ collection: 'events', where: { and: [{ date: { greater_than_equal: today } }, { approval: { equals: 'live' } }] } }),
        payload.find({ collection: 'changes', sort: '-createdAt', limit: 6, depth: 0 }),
      ])
      newCount = inbox.totalDocs
      pending = p.totalDocs
      upcoming = up.totalDocs
      changes = log.docs as typeof changes
    }
  } catch {
    /* counts are a nice-to-have */
  }

  // Sundays: check-in, care alerts, serving, the recap and connect cards.
  let hereCount = 0
  let careCount = 0
  let openSpots = 0
  let recap: { id: string | number; status?: string | null } | null = null
  let cardsWeek = 0
  if (!isLeader) {
    try {
      const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
      const sun = new Date(`${ymd}T12:00:00.000Z`)
      sun.setUTCDate(sun.getUTCDate() - sun.getUTCDay())
      const [here, missing, shifts, rc, cards] = await Promise.all([
        payload.count({ collection: 'attendance', where: { date: { equals: sun.toISOString() } } }),
        missingPeople(payload),
        openServeShifts(payload),
        payload.find({ collection: 'recaps', sort: '-weekOf', limit: 1, depth: 0 }),
        payload.count({ collection: 'inbox', where: { and: [{ formType: { equals: 'card' } }, { createdAt: { greater_than: new Date(Date.now() - 7 * 864e5).toISOString() } }] } }),
      ])
      hereCount = here.totalDocs
      careCount = missing.length
      openSpots = shifts.reduce((n, s) => n + s.open, 0)
      recap = rc.docs[0] ? { id: rc.docs[0].id, status: rc.docs[0].status } : null
      cardsWeek = cards.totalDocs
    } catch {
      /* nice-to-have */
    }
  }

  type Tile = { href: string; title: string; text: string; icon: string; badge?: number; tone?: 'violet' | 'coral' | 'green' }

  const crmTiles: Tile[] = [
    {
      href: `${admin}/pipeline`,
      title: 'People pipeline',
      text: newGuests ? `${newGuests} new ${newGuests === 1 ? 'guest' : 'guests'} to welcome` : 'See everyone by stage',
      icon: ICONS.board,
      badge: newGuests,
      tone: 'green',
    },
    {
      href: `${admin}/collections/follow-ups?where[done][not_equals]=true&where[assignedTo][equals]=${meId}&sort=due`,
      title: 'My follow-ups',
      text: dueCount ? `${dueCount} due today or overdue` : 'Nothing due today',
      icon: ICONS.check,
      badge: dueCount,
    },
  ]

  const sundayTiles: Tile[] = [
    {
      href: `${admin}/check-in`,
      title: say('Sunday check-in'),
      text: hereCount ? say(`${hereCount} checked in last Sunday`) : 'Tap people in as they arrive',
      icon: ICONS.check,
      tone: 'green',
    },
    {
      href: `${admin}/check-in`,
      title: 'Care alerts',
      text: careCount ? say(`${careCount} ${careCount === 1 ? 'person has' : 'people have'} missed 3 Sundays`) : 'Everyone’s been around lately',
      icon: ICONS.people,
      badge: careCount,
      tone: careCount ? 'coral' : undefined,
    },
    {
      href: `${admin}/collections/serve-slots`,
      title: 'Serve schedule',
      text: openSpots ? `${openSpots} open ${openSpots === 1 ? 'spot' : 'spots'} this week` : 'Every shift is covered',
      icon: ICONS.event,
      badge: openSpots,
    },
    {
      href: recap ? `${admin}/collections/recaps/${recap.id}` : `${admin}/collections/recaps`,
      title: say('Sunday Recap'),
      text: recap?.status === 'draft' ? 'This week’s draft is ready to send' : recap ? 'Sent · next draft Monday' : 'Drafted every Monday',
      icon: ICONS.megaphone,
      badge: recap?.status === 'draft' ? 1 : 0,
      tone: 'violet',
    },
    {
      href: `${admin}/connect-card`,
      title: 'Connect card QR',
      text: cardsWeek ? `${cardsWeek} ${cardsWeek === 1 ? 'card' : 'cards'} this week` : 'Print it or show it on screen',
      icon: ICONS.inbox,
    },
  ]

  const tiles: Tile[] = isLeader
    ? [
        {
          href: `${admin}/collections/events/create`,
          title: `Add a ${myMinistry?.name ?? 'ministry'} event`,
          text: 'The office reviews it before it goes live',
          icon: ICONS.event,
          tone: 'violet',
        },
        {
          href: `${admin}/collections/events?where[approval][equals]=pending`,
          title: 'Waiting for approval',
          text: pending ? `${pending} of your events waiting` : 'Nothing waiting',
          icon: ICONS.approve,
          badge: pending,
        },
        {
          href: myMinistry ? `${admin}/collections/ministries/${myMinistry.id}` : `${admin}/collections/ministries`,
          title: 'Update my ministry',
          text: 'Meeting time, description and photo',
          icon: ICONS.people,
        },
        {
          href: `${admin}/collections/media/create`,
          title: 'Upload a photo',
          text: 'Use it on your events or ministry',
          icon: ICONS.photo,
        },
      ]
    : [
        {
          href: `${admin}/collections/inbox?where[status][equals]=new`,
          title: 'Check the inbox',
          text: newCount ? `${newCount} new ${newCount === 1 ? 'response' : 'responses'} waiting` : 'You’re all caught up',
          icon: ICONS.inbox,
          badge: newCount,
          tone: 'violet',
        },
        {
          href: `${admin}/collections/events?where[approval][equals]=pending`,
          title: 'Approve ministry posts',
          text: pending ? `${pending} waiting for you` : 'Nothing waiting',
          icon: ICONS.approve,
          badge: pending,
          tone: pending ? 'coral' : undefined,
        },
        {
          href: `${admin}/globals/church-info`,
          title: 'Update service times',
          text: 'Times, address, phone & giving link',
          icon: ICONS.clock,
        },
        {
          href: `${admin}/collections/events/create`,
          title: 'Add an event',
          text: upcoming ? `${upcoming} coming up on the site` : 'Nothing scheduled yet',
          icon: ICONS.event,
        },
        {
          href: `${admin}/collections/sermons/create`,
          title: say('Post a sermon'),
          text: 'Paste the YouTube link',
          icon: ICONS.mic,
        },
        {
          href: `${admin}/globals/announcement`,
          title: 'Post an announcement',
          text: 'A banner across the top of the site',
          icon: ICONS.megaphone,
        },
        {
          href: `${admin}/collections/media/create`,
          title: 'Upload a photo',
          text: 'Choose where it shows',
          icon: ICONS.photo,
        },
        {
          href: `${admin}/collections/ministries`,
          title: 'Ministries',
          text: 'Times, leaders and photos',
          icon: ICONS.people,
        },
        {
          href: `${admin}/globals/church-info`,
          title: 'Change the design',
          text: 'Nine looks. Your content stays put',
          icon: ICONS.photo,
        },
      ]

  return (
    <section className="ch-welcome">
      <div className="ch-welcome__head">
        <div>
          <p className="ch-kicker">{isLeader ? `${myMinistry?.name ?? 'Ministry'} · Leader view` : kitBrand(church) ? (pinnedPackage() ? 'Kingdom Kit Back Office' : `Kingdom Kit Back Office · demo church: ${church.name}`) : `${church.name} · ${church.dash?.name || 'Website dashboard'}`}</p>
          <h1>
            {greeting()}
            {first ? `, ${first}` : ''}.
          </h1>
          <p className="ch-welcome__sub">What would you like to update today?</p>
        </div>
        <a className="ch-btn" href="/" target="_blank" rel="noopener">
          View the website ↗
        </a>
      </div>

      {/* The home screen answers two questions first: what is waiting on me, and what can I do. Everything else folds away below. */}
      <section className="ch-need" aria-label="Needs your attention">
        <h2>Needs your attention</h2>
        <div className="ch-need__list">
          {[...tiles, ...(isLeader ? [] : crmTiles), ...(isLeader ? [] : sundayTiles)]
            .filter((t) => (t.badge ?? 0) > 0)
            .map((t) => (
              <a key={`need-${t.title}`} href={t.href} {...(sundayTiles.includes(t) ? { 'data-pk': 'sundays' } : {})}>
                <b className="ch-need__n">{t.badge}</b>
                <span>
                  <strong>{t.title}</strong>
                  <small>{t.text}</small>
                </span>
                <i aria-hidden="true">Open →</i>
              </a>
            ))}
        </div>
        <p className="ch-need__none">Nothing is waiting on you. You’re all caught up.</p>
      </section>

      <section className="ch-quick" aria-label="What do you want to do?">
        <h2>What do you want to do?</h2>
        <div className="ch-quick__grid">
          {!isLeader && (
            <a className="is-main" href={`${admin}/website`}>
              <b>Edit the website</b>
              <small>Words, photos and pages</small>
            </a>
          )}
          <a href={`${admin}/collections/events/create`}>
            <b>Add an event</b>
            <small>Shows under Coming up</small>
          </a>
          {!isLeader && (
            <a href={`${admin}/collections/sermons/create`}>
              <b>{say('Post a sermon')}</b>
              <small>Paste the video link</small>
            </a>
          )}
          {!isLeader && (
            <a href={`${admin}/photos`}>
              <b>Change a photo</b>
              <small>Pick the spot, swap it</small>
            </a>
          )}
          {!isLeader && (
            <a href={`${admin}/collections/inbox`}>
              <b>Read messages</b>
              <small>Forms from your website</small>
            </a>
          )}
          <a href={`${admin}/calendar`}>
            <b>See the calendar</b>
            <small>Events and services</small>
          </a>
        </div>
        <a className="ch-quick__all" href={`${admin}/help`}>
          Looking for something else? See everything you can do →
        </a>
      </section>

      {now && (
        <div className="ch-now">
          <h2>On your site right now</h2>
          <p>
            What a visitor sees today. Tap one to change it, or <a className="ch-now__all" href={`${admin}/website`}>see every page of your website</a>.
          </p>
          <div className="ch-now__grid">
            <a className={`ch-now__item${now.banner ? '' : ' is-empty'}`} href={`${admin}/globals/announcement`}>
              <small>Top banner</small>
              <b>{now.banner || 'No banner showing'}</b>
              <i>{now.banner ? 'Change the banner' : 'Post a banner'}</i>
            </a>
            <a className={`ch-now__item${now.service ? '' : ' is-empty'}`} href={`${admin}/globals/church-info`}>
              <small>Service times</small>
              <b>{now.service || 'No service times yet'}</b>
              {now.moreServices > 0 && <span>and {now.moreServices} more</span>}
              <i>Change a time</i>
            </a>
            <a className={`ch-now__item${now.events.length ? '' : ' is-empty'}`} href={`${admin}/collections/events${now.events.length ? '' : '/create'}`}>
              <small>Coming up</small>
              <b>{now.events[0] || 'No events coming up'}</b>
              {now.events.slice(1).map((e) => (
                <span key={e}>{e}</span>
              ))}
              <i>{now.events.length ? 'Add or change an event' : 'Add an event'}</i>
            </a>
            <a className={`ch-now__item${now.sermon ? '' : ' is-empty'}`} href={`${admin}/collections/sermons/create`}>
              <small>{say('Latest sermon')}</small>
              <b>{now.sermon || say('No sermon posted yet')}</b>
              {now.sermonAge && <span>{now.sermonAge}</span>}
              <i>{say('Post Sunday’s sermon')}</i>
            </a>
            <a className="ch-now__item" href={`${admin}/photos`}>
              <small>Photos</small>
              <b>{now.photos ? `${now.photos} placed on the site` : 'No photos placed yet'}</b>
              <i>Swap a photo</i>
            </a>
          </div>
        </div>
      )}

      {!isLeader && (!pinnedPackage() || !setupDone) && (
        <a className="ch-setupcard" href={`${admin}/setup`}>
          <div>
            <b>{pinnedPackage() ? 'Set up your church: about five minutes' : setupDone ? 'Change your setup answers' : 'Try the setup with your own church'}</b>
            <span>
              {pinnedPackage()
                ? 'Add your name, logo, colors and service times. Every page, form and this dashboard fill in from your answers.'
                : say('Answer ten short screens (name, design, logo, colors and fonts, service times, pastors, photos) and watch a sample site become yours.')}
            </span>
          </div>
          <i aria-hidden="true">{setupDone ? 'Open →' : 'Start →'}</i>
        </a>
      )}

      {before && typeof before.score === 'number' && (
        <CheckGains before={before} after={brandNow.checkAfter as CheckResult | null} rows={gains} holds={holdBacks(brandNow.checkAfter as CheckResult | null, admin, String(brandNow.name || ''))} offers={!pinnedPackage() || process.env.ADDON_OFFERS === 'on'} canRecheck={Boolean(pinnedPackage() && published && process.env.NEXT_PUBLIC_SERVER_URL)} />
      )}

      {checklist.length > 0 && (
        <PublishSite
          published={published}
          blockers={todo.filter((i) => PUBLISH_NEEDS.includes(i.key)).map((i) => ({ label: i.label, href: i.href, action: i.action }))}
          reminders={todo
            .filter((i) => !PUBLISH_NEEDS.includes(i.key) && (i.group !== 'extras' || (estimate && pointsFor(i.key) > 0)))
            .map((i) => ({ label: i.label, note: i.note, href: i.href, action: i.action, points: estimate ? pointsFor(i.key) : 0 }))
            .sort((a, b) => b.points - a.points)}
          score={estimate}
        />
      )}

      {staff && (published || !pinnedPackage()) && (
        <section className="ch-dom__home" aria-label="Your website address">
          <div>
            <h2>Your website address</h2>
            <p>
              {(brandNow as { siteDomain?: string | null }).siteDomain ? (
                <>
                  <b>{String((brandNow as { siteDomain?: string | null }).siteDomain)}</b> · {(brandNow as { siteDomainLive?: boolean | null }).siteDomainLive ? 'Connected' : 'Waiting for your change to show up'}
                </>
              ) : (
                <>
                  Your site is on <b>{siteAddress() || 'its Kingdom Kit address'}</b>. Put it on your own name, like yourchurch.org.
                </>
              )}
            </p>
          </div>
          <a className="ch-btn" href={`${admin}/domain`}>
            {(brandNow as { siteDomain?: string | null }).siteDomain ? 'Open your website address' : 'Connect your own address'}
          </a>
        </section>
      )}

      {checklist.length > 0 && todo.length > 0 && (
        <section className="ch-todo" aria-label="Finish setting up">
          <header>
            <b>
              Finish setting up: {checklist.length - todo.length} of {checklist.length} done
            </b>
            <span className="ch-todo__bar" aria-hidden="true">
              <i style={{ width: `${Math.round(((checklist.length - todo.length) / checklist.length) * 100)}%` }} />
            </span>
          </header>
          <ul>
            {todo.map((i) => (
              <li key={i.key}>
                <div>
                  <b>
                    {i.label}
                    {gaps.has(i.key) ? <em className="ch-todo__gap">Missing on your old site</em> : null}
                  </b>
                  <span>{i.note}</span>
                </div>
                <a href={i.href}>{i.action} →</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {teamCommOn() && user && (
        <details className="ch-fold" data-pk="team">
          <summary>Team announcements and notifications</summary>
          <div className="ch-fold__body">
            <TeamBoard payload={payload} user={user} />
          </div>
        </details>
      )}


      {process.env.DEMO_RESET !== 'off' && u?.role !== 'admin' && (
        <details className="ch-fold">
          <summary>Demo tour: three things to try</summary>
          <div className="ch-fold__body">
        <div className="ch-tour">
          <p className="ch-tour__title">Demo tour · try these three things</p>
          <ol>
            {isLeader ? (
              <>
                <li>
                  <a href={`${admin}/collections/events/create`}>Add a Cedar Youth event</a> and press Save. It won’t go live
                  yet: it waits for the church office.
                </li>
                <li>
                  Open the <a href={`${admin}/pipeline`}>Pipeline board</a>, pick the <b>Youth</b> tag and move Devin to{' '}
                  <b>Second visit</b>.
                </li>
                <li>
                  <a href={`${admin}/logout`}>Sign out</a> and sign back in as Tasha (<code>office@kingdomkit.demo</code>) to
                  approve your event.
                </li>
              </>
            ) : (
              <>
                <li>
                  <a href={`${admin}/globals/church-info`}>Change a service time</a>, press Save, then{' '}
                  <a href="/" target="_blank" rel="noopener">
                    view the website
                  </a>
                  . It’s already updated.
                </li>
                <li>
                  <a href={`${admin}/collections/events?where[approval][equals]=pending`}>Approve Marcus’s Youth Lock-In</a>.
                  Open it, switch Approval to Live and save. It appears under Coming up.
                </li>
                <li>
                  Fill out{' '}
                  <a href="/visit" target="_blank" rel="noopener">
                    Plan a visit
                  </a>{' '}
                  on the website, then find yourself on the <a href={`${admin}/pipeline`}>Pipeline board</a> with a follow-up
                  waiting.
                </li>
              </>
            )}
          </ol>
          <p className="ch-tour__fine">This is a shared demo. Everything resets every night.</p>
        </div>
          </div>
        </details>
      )}

      <details className="ch-fold">
        <summary>
          All shortcuts <small>every job as a button</small>
        </summary>
        <div className="ch-fold__body">
      <div className="ch-tiles">
        {[...tiles.slice(0, 1), ...crmTiles, ...tiles.slice(1)].map((t) => (
          <a key={t.title} href={t.href} className={`ch-tile${t.tone ? ` ch-tile--${t.tone}` : ''}`}>
            <span className="ch-tile__ic">
              <Ic d={t.icon} />
              {t.badge ? <b className="ch-badge">{t.badge}</b> : null}
            </span>
            <strong>{t.title}</strong>
            <span>{t.text}</span>
          </a>
        ))}
      </div>

      {!isLeader && (
        <>
          <h2 className="ch-tiles__h" data-pk="sundays">{say('Sundays')} &amp; care</h2>
          <div className="ch-tiles" data-pk="sundays">
            {sundayTiles.map((t) => (
              <a key={t.title} href={t.href} className={`ch-tile${t.tone ? ` ch-tile--${t.tone}` : ''}`}>
                <span className="ch-tile__ic">
                  <Ic d={t.icon} />
                  {t.badge ? <b className="ch-badge">{t.badge}</b> : null}
                </span>
                <strong>{t.title}</strong>
                <span>{t.text}</span>
              </a>
            ))}
          </div>
        </>
      )}
        </div>
      </details>

      {myTasks.length > 0 && (
        <details className="ch-fold" data-pk="guestCare">
          <summary>
            Your follow-ups <small>{myTasks.length} open</small>
          </summary>
          <div className="ch-fold__body">
        <div className="ch-feed ch-tasks" data-pk="guestCare">
          <div className="ch-feed__top">
            <h2>Your follow-ups</h2>
            <div className="ch-feed__keys">
              <a href={`${admin}/collections/follow-ups?where[done][not_equals]=true&where[assignedTo][equals]=${meId}&sort=due`}>See all →</a>
            </div>
          </div>
          {myTasks.map((t) => (
            <a key={t.id} className="ch-feed__item" href={`${admin}/collections/follow-ups/${t.id}`}>
              <span className={`ch-chip ${t.late ? 'ch-chip--coral' : 'ch-chip--violet'}`}>
                {t.due
                  ? t.late
                    ? 'Overdue'
                    : new Date(t.due).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
                  : 'No date'}
              </span>
              <span className="ch-feed__what">
                {t.title}
                {t.person?.fullName && <small>{t.person.fullName}</small>}
              </span>
              <span className="ch-chip ch-chip--green">Open</span>
            </a>
          ))}
        </div>
          </div>
        </details>
      )}

      {!isLeader && (
        <details className="ch-fold">
          <summary>Recent changes</summary>
          <div className="ch-fold__body">
        <div className="ch-feed">
          <div className="ch-feed__top">
            <h2>Recent changes</h2>
            <div className="ch-feed__keys">
              <span className="ch-chip ch-chip--violet">Dashboard</span>
              <span className="ch-chip ch-chip--coral">Email · coming soon</span>
              <a href={`${admin}/collections/changes`}>See all →</a>
            </div>
          </div>
          {changes.length ? (
            changes.map((c) => (
              <a key={c.id} className="ch-feed__item" href={c.href || `${admin}/collections/changes/${c.id}`}>
                <span className={`ch-chip ${c.source === 'email' ? 'ch-chip--coral' : 'ch-chip--violet'}`}>
                  {c.source === 'email' ? 'Email' : c.source === 'system' ? 'System' : 'Dashboard'}
                </span>
                <span className="ch-feed__what">
                  {c.summary}
                  <small>
                    {c.by} · {ago(c.createdAt)}
                  </small>
                </span>
                <span className={`ch-chip ${c.status === 'pending' ? 'ch-chip--gold' : c.status === 'blocked' ? 'ch-chip--coral' : 'ch-chip--green'}`}>
                  {c.status === 'pending' ? 'Needs approval' : c.status === 'blocked' ? 'Blocked' : 'Live'}
                </span>
              </a>
            ))
          ) : (
            <p className="ch-feed__empty">Changes you make will show up here.</p>
          )}
        </div>
          </div>
        </details>
      )}

      {!isLeader && (
        <div className={`ch-mail${emailService() ? ' is-on' : ''}`} data-pk="emailList">
          <span className="ch-mail__dot" aria-hidden="true" />
          <p>
            {emailService() ? (
              <>
                <b>Email list connected to {emailService()}.</b> People who sign up on the website are added automatically.
              </>
            ) : (
              <>
                <b>Email list not connected yet.</b> Sign-ups are saved in People with the Email list tag. Connect Kit or
                Mailchimp to send them your weekly note.
              </>
            )}
          </p>
          <a className="ch-mail__link" href={`${admin}/pipeline`}>
            See sign-ups →
          </a>
        </div>
      )}

      {u?.role === 'admin' && process.env.DEMO_RESET !== 'off' && <ResetDemo />}

      <p className="ch-hint">
        Tip: changes show on the website as soon as you press <b>Save</b>
        {isLeader ? ' and the office approves them.' : '.'}
      </p>
    </section>
  )
}
