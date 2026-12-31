import type { AdminViewServerProps, Payload } from 'payload'
import { officeWords } from '../../lib/traditionServer'
import { churchYear } from '../../churches/traditions'
import { PlannerActions } from './PlannerActions'
import { PlannerCompose } from './PlannerCompose'
import { linkedAccounts } from '../../lib/socialPoster'
import { PlannerConnect } from './PlannerConnect'
import { DefaultTemplate } from '@payloadcms/next/templates'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import React from 'react'
import { viewHas } from '../../lib/viewPackage'
import { HelpSearch, type HelpTask } from './HelpSearch'
import { TutorialPlayer } from './TutorialPlayer'
import { TUTORIAL_SECTIONS } from '../../lib/tutorials'

/**
 * Two screens that make the back office easy to find your way around (Veronica, Dec 30, 2026: "super easy to
 * understand and navigate, every piece ... dummy proof"):
 *   /admin/calendar   the church's events on a month calendar, with the weekly services marked
 *   /admin/help       "How do I…?": every common job in plain words, each with one button to the right screen
 *   /admin/tutorials  Kingdom Kit tutorials: the how-to videos, in sections, on every plan
 */

async function frame(props: AdminViewServerProps, path: string, cls: string, body: (payload: Payload, admin: string, role: string) => Promise<React.ReactNode>) {
  const { initPageResult, params, searchParams } = props
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}${path}`)}`)
  const role = (user as unknown as { role?: string }).role ?? ''
  if (role === 'volunteer') redirect(admin)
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
      <div className={`ch-pipe ch-easy ${cls}`}>{await body(payload, admin, role)}</div>
    </DefaultTemplate>
  )
}

/* ---------------------------------------------------------------- calendar */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const pad = (n: number) => String(n).padStart(2, '0')
/** Does a service's day ("Sunday", "Saturday and Sunday", "Monday to Friday", "Daily") fall on this weekday? */
const onDay = (day: string | null | undefined, d: number) => {
  const said = String(day ?? '').toLowerCase()
  if (!said) return false
  if (/\b(daily|every day)\b/.test(said)) return true
  if (/\bweekdays?\b/.test(said)) return d >= 1 && d <= 5
  const at = (name: string) => DAYS.findIndex((x) => name.startsWith(x.toLowerCase().slice(0, 3)))
  const range = /([a-z]+)\s*(?:to|through|thru|-|–|—)\s*([a-z]+)/.exec(said)
  if (range) {
    const [from, to] = [at(range[1]), at(range[2])]
    if (from >= 0 && to >= 0) return from <= to ? d >= from && d <= to : d >= from || d <= to
  }
  return said.includes(DAYS[d].toLowerCase()) || new RegExp(`\\b${DAYS[d].slice(0, 3).toLowerCase()}s?\\b`).test(said)
}
const ym = (y: number, m: number) => `${y}-${pad(m + 1)}`

type Ev = { id: string | number; title?: string | null; date?: string | null; time?: string | null; location?: string | null; approval?: string | null }
type Service = { name?: string | null; day?: string | null; time?: string | null }

export async function Calendar(props: AdminViewServerProps) {
  return frame(props, '/calendar', 'ch-cal', async (payload, admin) => {
    const sp = (await props.searchParams) as Record<string, string | string[] | undefined> | undefined
    const now = new Date()
    const asked = /^(\d{4})-(\d{2})$/.exec(String(sp?.month ?? ''))
    const year = asked ? Number(asked[1]) : now.getFullYear()
    const month = asked ? Math.min(11, Math.max(0, Number(asked[2]) - 1)) : now.getMonth()
    const first = new Date(Date.UTC(year, month, 1))
    const lead = first.getUTCDay()
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    const from = new Date(Date.UTC(year, month, 1 - lead))
    const cells = Math.ceil((lead + days) / 7) * 7
    const to = new Date(from.getTime() + cells * 86400000)

    const { t: tradition, say } = await officeWords()
    const sabbath = tradition.day === 'Saturday'
    // The named days of the church year for this tradition (none for churches that do not keep one).
    const named = new Map([...churchYear(tradition, year - 1), ...churchYear(tradition, year), ...churchYear(tradition, year + 1)].map((d) => [d.date, d.name]))
    const [found, info] = await Promise.all([
      payload.find({ collection: 'events', where: { and: [{ date: { greater_than_equal: from.toISOString() } }, { date: { less_than: to.toISOString() } }] }, sort: 'date', limit: 300, depth: 0, overrideAccess: false, user: props.initPageResult.req.user }),
      payload.findGlobal({ slug: 'church-info', depth: 0 }).catch(() => null),
    ])
    const events = found.docs as unknown as Ev[]
    const services = (((info as unknown as { services?: Service[] } | null)?.services ?? []) as Service[]).filter((s) => s?.day && s?.time)
    const byDay = new Map<string, Ev[]>()
    for (const e of events) {
      if (!e.date) continue
      const k = e.date.slice(0, 10)
      byDay.set(k, [...(byDay.get(k) ?? []), e])
    }
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const prev = month === 0 ? ym(year - 1, 11) : ym(year, month - 1)
    const next = month === 11 ? ym(year + 1, 0) : ym(year, month + 1)
    const inMonth = events.filter((e) => e.date && Number(e.date.slice(5, 7)) === month + 1)

    return (
      <>
        <div className="ch-pipe__head ch-cal__head">
          <div>
            <p className="ch-kicker">Calendar</p>
            <h1>
              {MONTHS[month]} {year}
            </h1>
            <p className="ch-pages__lede">Everything on your church calendar. Tap an event to change it. What you add here shows on your website.</p>
          </div>
          <div className="ch-cal__nav">
            <Link prefetch={false} href={`${admin}/calendar?month=${prev}`} aria-label="Previous month">
              ← {MONTHS[(month + 11) % 12]}
            </Link>
            <Link prefetch={false} href={`${admin}/calendar`}>
              This month
            </Link>
            <Link prefetch={false} href={`${admin}/calendar?month=${next}`} aria-label="Next month">
              {MONTHS[(month + 1) % 12]} →
            </Link>
            <Link prefetch={false} className="ch-cal__add" href={`${admin}/collections/events/create`}>
              + Add an event
            </Link>
          </div>
        </div>

        <div className="ch-cal__grid" role="table" aria-label={`${MONTHS[month]} ${year}`}>
          <div className="ch-cal__row ch-cal__row--head" role="row">
            {DAYS.map((d) => (
              <div key={d} role="columnheader" aria-label={d} className={sabbath && d === 'Saturday' ? 'is-sabbath' : undefined}>
                <span className="ch-cal__long">{sabbath && d === 'Saturday' ? `${d} · ${tradition.dayName}` : d}</span>
                <span className="ch-cal__short" aria-hidden="true">
                  {d.slice(0, 3)}
                </span>
              </div>
            ))}
          </div>
          {Array.from({ length: cells / 7 }).map((_, w) => (
            <div key={w} className="ch-cal__row" role="row">
              {Array.from({ length: 7 }).map((__, d) => {
                const day = new Date(from.getTime() + (w * 7 + d) * 86400000)
                const key = day.toISOString().slice(0, 10)
                const mine = byDay.get(key) ?? []
                const out = day.getUTCMonth() !== month
                const weekly = services.filter((s) => onDay(s.day, d))
                const feast = named.get(key)
                return (
                  <div key={key} role="cell" className={`ch-cal__day${out ? ' is-out' : ''}${key === today ? ' is-today' : ''}${mine.length ? ' has-events' : ''}${sabbath && d === 6 ? ' is-sabbath' : ''}`}>
                    <span className="ch-cal__num">{key === today ? `Today, ${day.getUTCDate()}` : day.getUTCDate()}</span>
                    {feast && <span className="ch-cal__feast">{feast}</span>}
                    {!out &&
                      weekly.map((s, i) => (
                        <span key={i} className="ch-cal__svc" title="A weekly service, from Service times">
                          {s.time} {s.name}
                        </span>
                      ))}
                    {mine.map((e) => (
                      <Link prefetch={false} key={e.id} className={`ch-cal__ev${e.approval && e.approval !== 'live' ? ' is-waiting' : ''}`} href={`${admin}/collections/events/${e.id}`}>
                        <b>{e.title || 'Untitled event'}</b>
                        {e.time && <small>{e.time}</small>}
                        {e.approval && e.approval !== 'live' && <small>Waiting for approval</small>}
                      </Link>
                    ))}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className="ch-cal__key">
          <span>
            <i className="ch-cal__dot ch-cal__dot--ev" /> An event. Tap it to change it.
          </span>
          <span>
            <i className="ch-cal__dot ch-cal__dot--wait" /> Waiting for the office to approve.
          </span>
          {named.size > 0 && (
            <span>
              <i className="ch-cal__dot ch-cal__dot--feast" /> A day of the church year, added for you.
            </span>
          )}
          {sabbath && (
            <span>
              <i className="ch-cal__dot ch-cal__dot--sabbath" /> {tradition.dayName}, from Friday sunset to Saturday sunset.
            </span>
          )}
          {services.length > 0 && (
            <span>
              <i className="ch-cal__dot ch-cal__dot--svc" /> {say('A weekly service.')} Change these in{' '}
              <Link prefetch={false} href={`${admin}/globals/church-info`}>
                Service times
              </Link>
              .
            </span>
          )}
        </div>

        <section className="ch-cal__list" aria-label={`Events in ${MONTHS[month]}`}>
          <h2>In {MONTHS[month]}</h2>
          {inMonth.length === 0 ? (
            <p>
              Nothing on the calendar this month.{' '}
              <Link prefetch={false} href={`${admin}/collections/events/create`}>
                Add an event
              </Link>
              .
            </p>
          ) : (
            <ul>
              {inMonth.map((e) => (
                <li key={e.id}>
                  <Link prefetch={false} href={`${admin}/collections/events/${e.id}`}>
                    <span className="ch-cal__when">
                      {DAYS[new Date(e.date!).getUTCDay()].slice(0, 3)} {Number(e.date!.slice(8, 10))}
                    </span>
                    <span>
                      <b>{e.title || 'Untitled event'}</b>
                      <small>{[e.time, e.location].filter(Boolean).join(' · ')}</small>
                    </span>
                    <i aria-hidden="true">Change →</i>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </>
    )
  })
}

/* ---------------------------------------------------------------- social post planner */

type Post = { serviceNote?: string | null; image?: unknown; images?: unknown; video?: unknown; kind?: string | null; id: string | number; caption?: string | null; date?: string | null; status?: string | null; writtenBy?: string | null; onFacebook?: boolean | null; onInstagram?: boolean | null; onTikTok?: boolean | null; onYouTube?: boolean | null; link?: string | null }
const STATUS: Record<string, string> = { draft: 'Draft', pending: 'Waiting for approval', approved: 'Approved, ready to post', scheduled: 'Scheduled to post by itself', posted: 'Posted' }

/** /admin/planner: the social posts the church has planned, by day, with what needs doing on each. */
export async function Planner(props: AdminViewServerProps) {
  return frame(props, '/planner', 'ch-plan', async (payload, admin, role) => {
    const staff = role === 'admin' || role === 'editor'
    const from = new Date(Date.now() - 14 * 864e5)
    const found = await payload.find({ collection: 'social-posts' as never, where: { date: { greater_than_equal: from.toISOString() } }, sort: 'date', limit: 200, depth: 1, overrideAccess: false, user: props.initPageResult.req.user })
    const posts = found.docs as unknown as Post[]
    const linked = await linkedAccounts(payload)
    const auto = linked.on && linked.hasProfile
    const now = Date.now()
    const waiting = posts.filter((p) => p.status === 'pending')
    const due = posts.filter((p) => p.status === 'approved' && new Date(String(p.date)).getTime() <= now)
    // A post handed to the posting service counts as out once its time has passed.
    const gone = (p: Post) => p.status === 'posted' || (p.status === 'scheduled' && new Date(String(p.date)).getTime() <= now)
    const ahead = posts.filter((p) => !gone(p) && !due.includes(p))
    const done = posts.filter(gone).reverse().slice(0, 8)
    const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : '')
    const where = (p: Post) => [p.onFacebook && 'Facebook', p.onInstagram && 'Instagram', p.onTikTok && 'TikTok', p.onYouTube && 'YouTube'].filter(Boolean) as string[]
    const kindOf = (p: Post) => { const n = Array.isArray(p.images) ? p.images.length : 0; return p.kind === 'carousel' ? `Carousel · ${n} photo${n === 1 ? '' : 's'}` : p.kind === 'reel' ? 'Reel · video' : p.kind === 'story' ? `Story · ${p.video ? 'video' : 'photo'}` : '' }
    const pic = (p: Post) => { const m = (p.kind === 'carousel' && Array.isArray(p.images) ? p.images[0] : p.image) as { url?: string | null; sizes?: { thumbnail?: { url?: string | null } } } | null; return (m && typeof m === 'object' && (m.sizes?.thumbnail?.url || m.url)) || '' }
    const card = (p: Post) => (
      <li key={p.id} className={`ch-plan__post is-${p.status}`}>
        <div className="ch-plan__top">
          <b>{when(p.date)}</b>
          <span className="ch-plan__status">{p.status === 'scheduled' && gone(p) ? 'Posted by itself' : (STATUS[String(p.status)] ?? p.status)}</span>
        </div>
        {pic(p) && <img className="ch-plan__pic" src={pic(p)} alt="" loading="lazy" />}
        <p>{p.caption}</p>
        <div className="ch-plan__meta">
          {kindOf(p) && <i className="ch-plan__kind">{kindOf(p)}</i>}
          {where(p).map((w) => (
            <i key={w}>{w}</i>
          ))}
          {p.writtenBy && <small>Written by {p.writtenBy}</small>}
          {p.serviceNote && <small className="ch-plan__svc">{p.serviceNote}</small>}
          {p.link && (
            <a href={p.link} target="_blank" rel="noopener">
              See the post ↗
            </a>
          )}
        </div>
        <div className="ch-plan__row">
          <PlannerActions id={String(p.id)} caption={p.caption ?? ''} status={String(p.status)} canApprove={staff} />
          <Link prefetch={false} href={`${admin}/collections/social-posts/${p.id}`}>
            Change →
          </Link>
        </div>
      </li>
    )
    const block = (title: string, note: string, list: Post[], empty: string) => (
      <section className="ch-plan__block">
        <h2>
          {title} {list.length > 0 && <span>{list.length}</span>}
        </h2>
        <p>{note}</p>
        {list.length ? <ul>{list.map(card)}</ul> : <p className="ch-plan__none">{empty}</p>}
      </section>
    )
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Marketing</p>
            <h1>Social post planner</h1>
            <p className="ch-pages__lede">Write it once, pick the day and time, and you are done.</p>
          </div>
          <div className="ch-cal__nav">
            <Link prefetch={false} className="ch-cal__add" href={`${admin}/collections/social-posts/create`}>
              Open the full form
            </Link>
          </div>
        </div>
        <PlannerConnect linked={linked} staff={staff} />
        {auto ? (
          <p className="ch-plan__how is-on">
            <b>Kingdom Kit posts for you.</b> Write the post and pick its time. Once it is approved, it goes out by itself on Facebook and Instagram: a post, a carousel, a reel or a story. TikTok and YouTube are still posted by hand.
          </p>
        ) : (
          <p className="ch-plan__how">
            <b>How this works.</b> Write the post and pick its time. When that time comes it shows under “Post these now”: copy the words, post them, and mark it as posted. Posting by itself starts once Facebook and Instagram are connected above.
          </p>
        )}
        <PlannerCompose staff={staff} auto={auto} />
        {block('Post these now', 'Approved, and their time has come.', due, 'Nothing is due right now.')}
        {staff && block('Waiting for your approval', 'Written by a ministry leader. Read each one, then approve it or open it to change it.', waiting, 'Nothing is waiting on you.')}
        {block('Coming up', auto ? 'Scheduled posts and drafts, in the order they go out.' : 'Drafts and approved posts, in the order they go out.', ahead.filter((p) => staff ? p.status !== 'pending' : true), 'Nothing is planned yet. Write your first post above.')}
        {block('Posted lately', 'The last few that went out.', done, 'Nothing has been marked as posted yet.')}
      </>
    )
  })
}

/* ---------------------------------------------------------------- how do I…? */

export async function Help(props: AdminViewServerProps) {
  return frame(props, '/help', 'ch-help', async (_payload, admin, role) => {
    const staff = role === 'admin' || role === 'editor'
    const [guestCare, sundays, team, pages] = await Promise.all([viewHas('guestCare'), viewHas('sundays'), viewHas('team'), viewHas('pages')])
    const a = (p: string) => `${admin}${p}`
    const all: Array<HelpTask & { show?: boolean }> = [
      // Website
      { group: 'Your website', q: 'Change words on my website', how: 'Open your site with the editor on, click any line, type, and press Save.', to: '/?edit=1', out: true, show: staff, words: 'text edit wording headline typo' },
      { group: 'Your website', q: 'See every page and what I can change on it', how: 'A list of your pages with a Change link beside each thing.', to: a('/website'), show: staff, words: 'pages map overview' },
      { group: 'Your website', q: 'Change a photo', how: 'Each box is a place on your site. Replace the photo in the box.', to: a('/photos'), show: staff, words: 'picture image header video' },
      { group: 'Your website', q: 'Put a message across the top of the site', how: 'Type the message, choose the day it should turn itself off, and save.', to: a('/globals/announcement'), show: staff, words: 'banner announcement alert closed weather' },
      { group: 'Your website', q: 'Change our service times, address or phone', how: 'One screen holds your times, address, phone, email and giving link.', to: a('/globals/church-info'), show: staff, words: 'contact hours location give' },
      { group: 'Your website', q: 'Add an event', how: 'Press Add new, fill in the name and date, and save. It shows under Coming up.', to: a('/collections/events/create'), words: 'calendar activity sign up' },
      { group: 'Your website', q: 'See the church calendar', how: 'A month view of every event, with your weekly services marked.', to: a('/calendar'), words: 'month schedule dates' },
      { group: 'Your website', q: 'Post Sunday’s sermon', how: 'Press Add new, paste the video link, add the title and speaker, and save.', to: a('/collections/sermons/create'), show: staff, words: 'message video youtube preach' },
      { group: 'Your website', q: 'Add or change a pastor', how: 'Each pastor has a name, title, photo and story.', to: a('/collections/leaders'), show: staff, words: 'staff leader bio' },
      { group: 'Your website', q: 'Add or change a ministry', how: 'Each ministry has a name, a few words and a photo.', to: a('/collections/ministries'), words: 'kids youth groups' },
      { group: 'Your website', q: 'Change our logo, colors or fonts', how: 'Your brand lives in one place. Change it there and the whole site follows.', to: a('/globals/brand'), show: staff, words: 'brand design look palette' },
      { group: 'Your website', q: 'Add a new page', how: 'Open your site with the editor on, press Pages, then Add a page.', to: '/?edit=1', out: true, show: staff && pages, words: 'missions staff page new' },
      { group: 'Your website', q: 'Undo a change someone made', how: 'History lists every save. Pick an earlier one and put it back.', to: a('/wording'), show: staff, words: 'restore revert mistake history' },
      // People
      { group: 'People and follow-up', q: 'Read messages from the website', how: 'Every form a visitor fills in lands in the Inbox. Mark each one as you follow up.', to: a('/collections/inbox'), show: staff, words: 'forms prayer visit connect card email' },
      { group: 'People and follow-up', q: 'See who still needs a follow-up', how: 'The board shows every guest, who is following up, and what is overdue.', to: a('/pipeline'), show: guestCare, words: 'pipeline guests assign overdue' },
      { group: 'People and follow-up', q: 'Look someone up', how: 'Search by name, email or phone.', to: a('/collections/people'), show: guestCare, words: 'member guest record find' },
      // Marketing
      { group: 'Marketing', q: 'Change the emails new guests get', how: 'The welcome emails go out on their own after a guest form. Edit the words here.', to: a('/globals/welcome-series'), show: staff, words: 'welcome series automatic email' },
      { group: 'Marketing', q: 'Add our Facebook, Instagram or YouTube', how: 'Paste each link. They show in your footer.', to: a('/globals/site-extras'), show: staff, words: 'social tiktok links' },
      { group: 'Marketing', q: 'Print a QR code for the connect card', how: 'Print it for seat backs or put it on a slide.', to: a('/connect-card'), show: guestCare, words: 'qr code card print' },
      // Sundays
      { group: 'Sundays', q: 'Check people in on Sunday', how: 'Open check-in on a tablet at the door.', to: a('/check-in'), show: sundays, words: 'attendance kids door' },
      { group: 'Sundays', q: 'See who is serving this week', how: 'The serve schedule lists each spot and who filled it.', to: a('/collections/serve-slots'), show: sundays, words: 'volunteer schedule serve' },
      // Team
      { group: 'Marketing', q: 'Plan a social media post', how: 'Write the post, pick where and when it goes out, and save. The planner shows what is due.', to: a('/planner'), show: await viewHas('social'), words: 'facebook instagram tiktok youtube schedule caption' },
      { group: 'Team', q: 'Send a message to a team', how: 'Open the team and post. Everyone on it is told.', to: a('/teams'), show: team, words: 'announce post volunteers' },
      // Settings
      { group: 'Getting started', q: 'Watch a Kingdom Kit tutorial', how: 'Short videos that walk you through your back office, one job at a time.', to: a('/tutorials'), words: 'video tutorial watch learn training how to getting started brett' },
      { group: 'Settings', q: 'Give someone a login', how: 'Add their name and email, and choose what they are allowed to do.', to: a('/collections/users'), show: role === 'admin', words: 'staff user password access role' },
      { group: 'Settings', q: 'Go through the setup questions again', how: 'Ten short screens: name, design, logo, colors, times, pastors, photos.', to: a('/setup'), show: staff, words: 'setup start wizard design theme' },
    ]
    const { say } = await officeWords()
    const tasks: HelpTask[] = all.filter((t) => t.show !== false).map(({ show: _show, ...t }) => ({ ...t, group: say(t.group), q: say(t.q), how: say(t.how) }))
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Help</p>
            <h1>How do I…?</h1>
            <p className="ch-pages__lede">Find the job you came to do. Each one opens the right screen.</p>
          </div>
          <Link prefetch={false} className="ch-btn ch-btn--line" href={`${admin}/tutorials`}>
            ▶ Watch the tutorials
          </Link>
        </div>
        <HelpSearch tasks={tasks} />
      </>
    )
  })
}

/* ---------------------------------------------------------------- Kingdom Kit tutorials */

/** The how-to videos. Every plan and every staff login sees all of them; nothing here is switched by package. */
export async function Tutorials(props: AdminViewServerProps) {
  return frame(props, '/tutorials', 'ch-tuts', async (_payload, admin) => {
    const sections = TUTORIAL_SECTIONS.filter((s) => s.tutorials.length > 0)
    return (
      <>
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Help</p>
            <h1>Kingdom Kit tutorials</h1>
            <p className="ch-pages__lede">Short videos that walk you through your back office, one job at a time. Watch along and pause whenever you like.</p>
          </div>
          <Link prefetch={false} className="ch-btn ch-btn--line" href={`${admin}/help`}>
            How do I…?
          </Link>
        </div>
        {sections.length > 1 && (
          <nav className="ch-tuts__nav" aria-label="Tutorial sections">
            {sections.map((s) => (
              <a key={s.id} href={`#section-${s.id}`}>
                {s.title}
              </a>
            ))}
          </nav>
        )}
        {sections.map((s) => (
          <section key={s.id} className="ch-tuts__section" id={`section-${s.id}`} aria-label={s.title}>
            <header>
              <h2>{s.title}</h2>
              <p>{s.about}</p>
            </header>
            {s.tutorials.map((t) => (
              <TutorialPlayer key={t.slug} t={t} />
            ))}
          </section>
        ))}
        <p className="ch-tuts__more">More tutorials are on the way. Looking for one job right now? <Link prefetch={false} href={`${admin}/help`}>Open “How do I…?”</Link></p>
      </>
    )
  })
}
