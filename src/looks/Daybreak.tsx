import { beliefsButton } from '../churches/beliefs'
import React from 'react'
import type { HeaderMedia, HomeData, Photo } from '@/lib/site'
import type { Look as LookDef } from './looks'
import type { LookExtras } from './extras'
import type { LookOn } from './Look'
import type { Lang, T } from '@/lib/lang'
import type { ChurchPhoto, ChurchSpotlight } from '@/churches/churches'
import type { LibrarySermon } from './summitData'
import { SUMMIT_PAGES, type SummitMore, type SummitPage } from './Summit'
import { LOOK_FONTS } from './css'
import { LanternBehaviors, LanternVisitForm } from './LanternClient'
import { SummitBehaviors } from './SummitClient'
import { DaybreakBehaviors, DaybreakNewsletter, DaybreakSignUp } from './DaybreakClient'
import { OwnStyle } from './OwnStyle'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { FooterSocial } from '@/looks/FooterSocial'
import { srcSet } from '@/lib/srcset'
import './daybreak.css'

/**
 * The Daybreak design, with its own layout: black, cream and white with a thin serif. A full-window header
 * that plays short video clips and photos one after another (staff upload them in Photos), a menu bar that sits over
 * it and a full menu that drops under the bar, numbered cards for the week's gatherings, photo cards with
 * glass labels, sideways rows for events and sermons, and a black footer with three photo tiles.
 *
 * Daybreak is a Growth design. It has Summit's pages (Sermons, Events, New here) and a Give page of its
 * own; see look/[slug]/[page]. The Give page takes no card details: its buttons open the giving link the
 * church saved in the dashboard. Pop-up sign-ups come from LanternClient.tsx and the sermon search from
 * SummitClient.tsx. Content comes from the church's identity (src/churches) and the back office.
 */
export const DAYBREAK_PAGES = [...SUMMIT_PAGES, 'give'] as const
/** 'spot' is a spotlight page: one big thing the church is promoting, at its own address. */
export type DaybreakPage = SummitPage | 'give' | 'spot'

type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const pics = (list: Array<ChurchPhoto | Photo | null | undefined>) => list.map(pic).filter((p): p is Pic => Boolean(p))
const at = (p: Pic | null | undefined) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { long: o({ month: 'long', day: 'numeric' }), full: o({ month: 'long', day: 'numeric', year: 'numeric' }) }
}
const ytId = (url: string) => url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)?.[1] ?? ''
/** A player address for a YouTube or Vimeo link. It does not start by itself. */
const embed = (url: string) => {
  const yt = ytId(url)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}?rel=0`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  return vm ? `https://player.vimeo.com/video/${vm[1]}` : ''
}
const ministryAction = (name: string): { kind: 'kids' | 'ministry'; label: string } => {
  if (/kid|child|youth|student|nursery|little|teen/i.test(name)) return { kind: 'kids', label: 'Sign up' }
  if (/team/i.test(name)) return { kind: 'ministry', label: 'Join the team' }
  if (/outreach|serve|pantry|mission|care|neighbor|meal|breakfast/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}
const PlayIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
)
const Arrow = () => (
  <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M0 7h16M10 1l6 6-6 6" />
  </svg>
)
const Chevron = () => (
  <i>
    <svg width="8" height="12" viewBox="0 0 8 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M1 1l5 5-5 5" />
    </svg>
  </i>
)
const SocialIcon = ({ name }: { name: string }) =>
  name === 'Instagram' ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r=".9" fill="currentColor" stroke="none" />
    </svg>
  ) : name === 'YouTube' ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none" />
    </svg>
  ) : (
    <b aria-hidden="true">{name[0]}</b>
  )

export function Daybreak({
  look,
  data,
  on,
  extras: x,
  t,
  lang,
  page = 'home',
  shared,
  more = {},
  spot,
  custom,
}: {
  /** A page the church added: drawn with this design's menu and footer. */
  custom?: OwnPageParts
  look: LookDef
  data: HomeData
  on: LookOn
  extras: LookExtras
  t: T
  lang: Lang
  page?: DaybreakPage
  /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */
  shared?: React.ReactNode
  more?: SummitMore
  /** The spotlight to show when page is 'spot'. */
  spot?: ChurchSpotlight
}) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  const base = `/look/${look.slug}`
  const to = (p: Exclude<DaybreakPage, 'spot'>) => (p === 'home' ? base : `${base}/${p}`)
  /** A section of the home page, from any page. */
  const home = (id: string) => (page === 'home' ? `#${id}` : `${base}#${id}`)
  // On the demo, a sample church shows the photos saved with it. A church's own site shows what staff uploaded.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const heroes = pics(saved?.heroes.length ? saved.heroes : photos.heroes).slice(0, 4)
  // The header reel: photos and short clips that play one after another.
  // A sample church plays the clips saved with it. A church's own site plays what staff uploaded to
  // "Homepage header" in Photos (photos or clips), and falls back to its header photos.
  const reel: HeaderMedia[] = saved?.clips?.length
    ? saved.clips.map((url) => ({ kind: 'video', url, alt: '' }))
    : !sample && photos.heroMedia.length
      ? photos.heroMedia
      : heroes.map((p) => ({ kind: 'image', url: p.url, alt: '' }))
  const poster = saved?.clips?.length ? saved.poster : undefined
  const everything = pics([...photos.heroes, ...photos.gallery, ...ministries.map((m) => m.photo)])
  const savedRow = pics(saved?.row ?? [])
  /** The numbered photo from the church's saved set, or any photo the church has. */
  const rowPic = (i: number): Pic | null => savedRow[i] ?? (everything.length ? everything[i % everything.length] : null)
  const weekPics = pics(saved?.trio ?? [])
  const eventPics = pics(saved?.events ?? [])
  const sermonPic = pic(saved?.sermon) ?? pic(photos.sermon)
  const findPic = pic(saved?.exterior) ?? pic(x.areaPhoto)
  const standIns = pics(saved?.library ?? [])
  const headPic: Record<Exclude<DaybreakPage, 'home'>, Pic | null> = {
    sermons: heroes[0] ?? null,
    events: eventPics[0] ?? heroes[2] ?? heroes[0] ?? null,
    new: heroes[1] ?? heroes[0] ?? null,
    give: rowPic(6),
    spot: pic(spot?.photo) ?? heroes[0] ?? null,
  }
  // What the church is promoting: one in the announcement bar, one in the header's featured card.
  // A sample church's are saved with it; a church's own site uses its announcement and next event.
  const spots = sample ? (church.spotlights ?? []) : []
  const barSpot = spots.find((s) => s.place === 'bar')
  const featSpot = spots.find((s) => s.place === 'featured')
  const spotLink = (s: { slug: string } | string) => `${base}/${typeof s === 'string' ? s : s.slug}`

  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const lines = church.headline.map((l) => t(l))
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const whenOf = (s: { day?: string | null; time: string }) => [s.day ? t(`${s.day}s`) : '', s.time].filter(Boolean).join(' · ')

  const short = (x.library.length ? x.library : sermons).map((s) => ({ series: '', summary: '', ...s }))
  // The full library belongs to packages that include it. Without it, the Sermons page shows the latest few.
  const library: LibrarySermon[] = page === 'sermons' && on.library && more.sermons?.length ? more.sermons : short.slice(0, on.library ? 12 : 3)
  const latest = library[0]
  const watch = (s: { id: string }) => `${to('sermons')}?s=${s.id}#player`
  const thumb = (s: { video: string }, i: number): Pic | null => {
    const yt = ytId(s.video)
    return yt ? { url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '' } : (standIns[i % Math.max(standIns.length, 1)] ?? sermonPic)
  }
  const eventPic = (e: { image?: Photo | null }, i: number): Pic | null =>
    eventPics.length ? eventPics[i % eventPics.length] : (pic(e.image) ?? (everything.length ? everything[i % everything.length] : null))

  const nav: Array<[Exclude<DaybreakPage, 'spot'>, string]> = [
    ['new', 'New here'],
    ['sermons', 'Watch'],
    ['events', 'Events'],
    ['give', 'Give'],
  ]
  const steps: Array<[string, string, string, string, Pic | null]> = [
    ['', to('new'), t('Plan your first visit'), t('Someone will save you a seat and meet you at the door.'), rowPic(0)],
    ['member', '/member', t('Make {short} home'), t('Start membership and we’ll connect you with a ministry.'), rowPic(3)],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us so we can celebrate and help with what comes next.'), heroes[0] ?? rowPic(2)],
    ['prayer', '/prayer', t('Ask for prayer'), t('Our prayer team reads every request.'), rowPic(4)],
  ]
  const initials = (n: string) => n.replace(/^(Pastors?|Rev\.|Dr\.)\s+/, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')
  const kidsMinistries = ministries.filter((m) => ministryAction(m.name).kind === 'kids')
  const otherMinistries = ministries.filter((m) => ministryAction(m.name).kind !== 'kids')
  const give = info.givingLink
  const langLink = on.spanish && (
    <a href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
      {lang === 'es' ? 'English' : 'Español'}
    </a>
  )

  type CardEvent = { id: string; title: string; date: string; time: string; details: string; signUp: boolean; image?: Photo | null }
  const eventCard = (e: CardEvent, i: number) => {
    const p = eventPic(e, i)
    return (
      <article className="evc" key={e.id}>
        <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
        <small>{[fmt(lang, e.date).long, e.time].filter(Boolean).join(' · ')}</small>
        <h3>{e.title}</h3>
        <p>{e.details}</p>
        {e.signUp ? (
          <a className="up" href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
            {t('Sign up')}
          </a>
        ) : (
          <a className="up" href={`/events/${e.id}`}>
            {t('Details')}
          </a>
        )}
      </article>
    )
  }
  const newsletter = on.emailList && (
    <section className="cream news" id="newsletter">
      <div className="wrap news__g">
        <div>
          <p className="eyebrow">{t('{short} newsletter')}</p>
          <h2>{t('Start your week with us')}</h2>
          <p className="sub">{t('One short email every Monday morning: a verse, Sunday’s message and what’s coming up.')}</p>
        </div>
        <DaybreakNewsletter />
      </div>
    </section>
  )
  const PageHead = ({ p, label, title, children }: { p: Exclude<DaybreakPage, 'home'>; label: string; title: string; children: React.ReactNode }) => (
    <div className="phead">
      {headPic[p] && <img src={headPic[p]!.url} alt="" style={at(headPic[p])} />}
      <div className="wrap">
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  )

  let body: React.ReactNode
  if (shared) {
    body = shared
  } else if (custom) {
    body = (
      <main>
        <OwnHead title={custom.title} intro={custom.intro} />
        {custom.body}
      </main>
    )
  } else if (page === 'sermons') {
    const playing = library.find((s) => s.id === more.pick) ?? latest
    const src = playing?.video ? embed(playing.video) : ''
    const series = Array.from(new Set(library.map((s) => s.series).filter(Boolean)))
    const full = on.library && library.length > 3
    body = (
      <main>
        <PageHead p="sermons" label={t('Watch')} title={t('Sermons')}>
          {on.library ? t('Every message, newest first. Search by title, speaker or passage.') : t('Watch the latest messages from {short}.')}
        </PageHead>
        {playing ? (
          <>
            <section className="dark" id="player">
              <div className="wrap nowp">
                <div className="screen">
                  {src ? (
                    <iframe src={src} title={playing.title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                  ) : (
                    <>
                      {sermonPic && <img src={sermonPic.url} alt="" style={at(sermonPic)} />}
                      {playing.video && (
                        <a href={playing.video} target="_blank" rel="noopener" aria-label={`${t('Watch the message')}: ${playing.title}`}>
                          <PlayIcon />
                        </a>
                      )}
                    </>
                  )}
                </div>
                <div>
                  <p className="eyebrow">{[playing === latest ? t('Latest sermon') : t('Now playing'), playing.series, fmt(lang, playing.date).long].filter(Boolean).join(' · ')}</p>
                  {playing.scripture && <p className="passage">{playing.scripture}</p>}
                  <h2>{playing.title}</h2>
                  <p className="by">{playing.preacher}</p>
                  {playing.summary && <p className="sum">{playing.summary}</p>}
                </div>
              </div>
            </section>
            <section>
              <div className="wrap">
                <div className="head">
                  <h2>{full ? t('Sermon Library') : t('Latest sermons')}</h2>
                </div>
                {full && (
                  <div className="tools" role="group" aria-label={t('Filter sermons')}>
                    {series.length > 1 && (
                      <>
                        <button className="chip js-chip" type="button" aria-pressed="true" data-series="">
                          {t('All')}
                        </button>
                        {series.map((s) => (
                          <button key={s} className="chip js-chip" type="button" aria-pressed="false" data-series={s}>
                            {s}
                          </button>
                        ))}
                      </>
                    )}
                    <input className="js-lib-q" type="search" placeholder={t('Search by title, speaker or passage')} aria-label={t('Search sermons')} />
                  </div>
                )}
                <div className="libgrid js-lib">
                  {library.map((s, i) => {
                    const p = thumb(s, i)
                    return (
                      <article className="sv" key={s.id} data-series={s.series} data-q={`${s.title} ${s.series} ${s.preacher} ${s.scripture}`.toLowerCase()}>
                        <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                        <small className="k">{[s.series, fmt(lang, s.date).long].filter(Boolean).join(' · ')}</small>
                        <b>{s.title}</b>
                        <small>{[s.scripture, s.preacher].filter(Boolean).join(' · ')}</small>
                        <a className="up" href={watch(s)} aria-label={`${t('Watch')}: ${s.title}`} aria-current={s.id === playing.id ? 'true' : undefined}>
                          {s.id === playing.id ? t('Now playing') : t('Watch')}
                        </a>
                      </article>
                    )
                  })}
                </div>
                <p className="lib__none js-lib-none" hidden>
                  {t('No sermons match that search.')}
                </p>
              </div>
            </section>
          </>
        ) : (
          <section>
            <div className="wrap">
              <p className="sub">{t('The first message will be posted here soon.')}</p>
            </div>
          </section>
        )}
        {newsletter}
      </main>
    )
  } else if (page === 'events') {
    const all: CardEvent[] = more.events ?? events
    body = (
      <main>
        <PageHead p="events" label={t('Calendar')} title={t('Events')}>
          {t('Come to one thing and meet a few people. Sign-ups take less than a minute.')}
        </PageHead>
        <section>
          <div className="wrap">{all.length ? <div className="evgrid">{all.map(eventCard)}</div> : <p className="sub">{t('Nothing on the calendar this week. Check back soon.')}</p>}</div>
        </section>
        {newsletter}
      </main>
    )
  } else if (page === 'give') {
    // A sample church gives through the demo's own sample page, so its button is a small form that stays on
    // the site. A real church's button opens its giving provider in a new window.
    const giveLink = (cls: string, label: string) =>
      give.startsWith('/') ? (
        <form action={give} method="get" style={{ display: 'inline' }}>
          <button className={cls} type="submit" style={{ font: 'inherit', cursor: 'pointer' }}>
            {label}
          </button>
        </form>
      ) : (
        <a className={cls} href={give} target="_blank" rel="noopener">
          {label}
        </a>
      )
    const ways: Array<{ key: string; main?: boolean; title: string; text: React.ReactNode; action?: React.ReactNode }> = [
      ...(give
        ? [
            { key: 'online', main: true, title: t('Give Online'), text: t('Card or bank account. Takes about a minute.'), action: giveLink('btn btn--white', t('Give now')) },
            { key: 'recurring', title: t('Recurring Giving'), text: t('Set up a weekly or monthly gift once and change it whenever you need to.'), action: giveLink('link', t('Set it up')) },
          ]
        : []),
      {
        key: 'sunday',
        title: sunday?.day ? t(`Give on ${sunday.day}`) : t('Give in person'),
        text: t('Giving boxes are by the doors at every service.'),
        action: (
          <a className="link" href={to('new')}>
            {t('Plan a visit')}
          </a>
        ),
      },
      {
        key: 'mail',
        title: t('Give by Mail'),
        text: (
          <>
            {church.name}, {t('Attn: Giving')}
            <br />
            {info.street}
            <br />
            {info.cityLine}
          </>
        ),
      },
    ]
    const wherePic = rowPic(7)
    body = (
      <main>
        <PageHead p="give" label={t('Generosity')} title={t('Give')}>
          {t('Everything {short} does in {town} runs on the generosity of people like you. Thank you for giving.')}
        </PageHead>
        <nav className="gnav" aria-label={t('Give sections')}>
          <div className="wrap">
            <b>{t('Give')}</b>
            <a href="#ways">{t('Ways to give')}</a>
            <a href="#where">{t('Where it goes')}</a>
            <a href="#give-help">{t('Help')}</a>
          </div>
        </nav>
        <section id="ways">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('Ways to give')}</p>
                <h2>{t('Choose how you give')}</h2>
              </div>
              <p className="sub">{t('Every gift goes to the same place: the work of {short} in {town}. Pick the way that works for you.')}</p>
            </div>
            <div className="ways" data-n={ways.length}>
              {ways.map((w, i) => (
                <div className={w.main ? 'way way--main' : 'way'} key={w.key}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{w.title}</h3>
                  <p>{w.text}</p>
                  {w.action}
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="banner gbanner" id="where">
          {wherePic && <img src={wherePic.url} alt="" loading="lazy" style={at(wherePic)} />}
          <div className="wrap">
            <p className="eyebrow">{t('Where it goes')}</p>
            <h2>{t('Every gift serves {town}.')}</h2>
            <p>{t('Your giving keeps Sunday mornings and every ministry at {short} going all year.')}</p>
            <div className="btns">
              {give && giveLink('btn btn--white', t('Give now'))}
              {ministries.length > 0 && (
                <a className="btn btn--line" href={home('ministries')}>
                  {t('See our ministries')}
                </a>
              )}
            </div>
          </div>
        </section>
        <section className="gray" id="give-help">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('Giving help')}</p>
                <h2>{t('Questions and resources')}</h2>
              </div>
            </div>
            <div className="helps">
              <a href={info.email ? `mailto:${info.email}` : to('new')}>
                <h3>{t('Questions')}</h3>
                <p>
                  {t('Anything about giving? Call or send the office a note and we’ll get back to you.')} {info.phone}
                </p>
                <span className="up">{t('Contact us')}</span>
              </a>
              {give && (
                <a href={give} target="_blank" rel="noopener">
                  <h3>{t('My Giving')}</h3>
                  <p>{t('See your past gifts, update a recurring gift or download a year-end statement.')}</p>
                  <span className="up">{t('View now')}</span>
                </a>
              )}
              <a href="/prayer" data-pop="prayer">
                <h3>{t('Need Help Yourself?')}</h3>
                <p>{t('If money is tight right now, tell us. We’d be glad to pray with you and point you to help.')}</p>
                <span className="up">{t('Ask for prayer')}</span>
              </a>
            </div>
          </div>
        </section>
        {newsletter}
      </main>
    )
  } else if (page === 'spot' && spot) {
    body = (
      <main>
        <PageHead p="spot" label={t(spot.label)} title={t(spot.title)}>
          {[t(spot.when), spot.where ? t(spot.where) : ''].filter(Boolean).join(' · ')}
        </PageHead>
        <nav className="gnav" aria-label={t('On this page')}>
          <div className="wrap">
            <b>{t(spot.title)}</b>
            {spot.blocks.map((b) => (
              <a key={b.id} href={`#${b.id}`}>
                {t(b.title)}
              </a>
            ))}
            {spot.signUp && <a href="#sign-up">{t('Sign up')}</a>}
          </div>
        </nav>
        <section className="spot__intro">
          <div className="wrap">
            <p>{t(spot.intro)}</p>
            {spot.signUp && (
              <a className="btn" href="#sign-up">
                {t(spot.signUp.button)}
              </a>
            )}
          </div>
        </section>
        {spot.blocks.map((b, k) => (
          <section className={k % 2 ? undefined : 'gray'} id={b.id} key={b.id}>
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{String(k + 1).padStart(2, '0')}</p>
                  <h2>{t(b.title)}</h2>
                </div>
                {b.intro && <p className="sub">{t(b.intro)}</p>}
              </div>
              <div className="ways" data-n={b.items.length}>
                {b.items.map((it) => (
                  <div className="way" key={it.title}>
                    {it.tag && <span className="n">{t(it.tag)}</span>}
                    <h3>{t(it.title)}</h3>
                    <p>{t(it.text)}</p>
                    {it.link && (
                      <a className="link" href={spotLink(it.link.spot)}>
                        {t(it.link.label)}
                      </a>
                    )}
                  </div>
                ))}
              </div>
              {b.note && <p className="caution">{t(b.note)}</p>}
            </div>
          </section>
        ))}
        {spot.signUp && (
          <section className="cream" id="sign-up">
            <div className="wrap new__g">
              <div className="spot__why">
                <p className="eyebrow">{t('Sign up')}</p>
                <h2>{t(spot.signUp.title)}</h2>
                <p className="sub">{t(spot.signUp.text)}</p>
                {spot.signUp.points && (
                  <ul>
                    {spot.signUp.points.map((p) => (
                      <li key={p}>{t(p)}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="formbox">
                <DaybreakSignUp what={spot.signUp.what} button={spot.signUp.button} done={spot.signUp.done} />
              </div>
            </div>
          </section>
        )}
      </main>
    )
  } else if (page === 'new') {
    body = (
      <main>
        <PageHead p="new" label={t('New here')} title={t('Your first Sunday')}>
          {t('Park anywhere in the front lot and look for the welcome team. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat.')}
        </PageHead>
        <section className="cream">
          <div className="wrap new__g">
            <div className="faq">
              <p className="eyebrow">{x.faqs.length ? t('Questions people ask before a first visit') : t('When and where')}</p>
              {x.faqs.length > 0 ? (
                <>
                  {x.faqs.map((f, i) => (
                    <details key={f.id} open={i === 0}>
                      <summary>{f.question}</summary>
                      <p>{f.answer}</p>
                    </details>
                  ))}
                  <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                      __html: JSON.stringify({
                        '@context': 'https://schema.org',
                        '@type': 'FAQPage',
                        mainEntity: x.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
                      }).replace(/</g, '\\u003c'),
                    }}
                  />
                </>
              ) : (
                info.services.map((s) => (
                  <details key={s.name} open>
                    <summary>{t(s.name)}</summary>
                    <p>{whenOf(s)}</p>
                  </details>
                ))
              )}
            </div>
            <div className="formbox" id="visit">
              <h2>{t('We’ll save you a seat.')}</h2>
              <p>
                {info.street}, {city} · <a href={info.phoneHref}>{info.phone}</a>
              </p>
              <LanternVisitForm services={serviceOptions} />
            </div>
          </div>
        </section>
      </main>
    )
  } else {
    const next = events[0]
    const featured = featSpot
      ? { when: t(featSpot.when), title: t(featSpot.title), text: t(featSpot.promo), href: spotLink(featSpot), link: t('Full details') }
      : next
        ? { when: fmt(lang, next.date).full, title: next.title, text: next.details, href: `/events/${next.id}`, link: t('Event details') }
        : null
    const first = ministries[0]
    const pair = ministries.slice(1, 3)
    const rest = ministries.slice(3)
    const ministryTile = (m: (typeof ministries)[number], i: number) => {
      const a = ministryAction(m.name)
      // Until each sample church has its own ministries (stage 2), the sample's saved photos stand in, matched to the demo's ministry order.
      const p = (sample ? (savedRow[[8, 9, 5, 10, 11, 6][i] ?? -1] ?? null) : null) ?? pic(m.photo) ?? rowPic(i)
      return (
        <a className="glass" key={m.id} href={home('ministries')} data-pop={a.kind} data-what={m.name}>
          {p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}
          <span className="lab">
            {m.meets && <span className="tag">{m.meets}</span>}
            <h3>{t(m.name)}</h3>
            <span className="up">{t(a.label)}</span>
          </span>
        </a>
      )
    }
    const bannerPic = rowPic(5)
    const glass: Array<[string, Pic | null, string, string, string]> = [
      [to('new'), rowPic(0), t('New here?'), t('Warm welcomes and a strong cup of coffee.'), t('Plan your visit')],
      ...(leaders.length ? ([[home('pastors'), rowPic(1), t('Meet our pastors'), t('They’ll probably remember your name by week two.'), t('Say hello')]] as Array<[string, Pic | null, string, string, string]>) : []),
      [to('sermons'), rowPic(2), t('Watch a message'), t('Practical teaching from the Bible, every Sunday.'), t('Watch now')],
    ]
    body = (
      <main>
        <Sections plan={data.plan}>
        <section className="hero" aria-label={t('Welcome')}>
          <div className="hero__bg js-reel" aria-hidden="true">
            {poster && <img className="poster" src={poster} srcSet={srcSet(poster)} sizes="100vw" fetchPriority="high" alt="" />}
            {reel.map((m, i) =>
              m.kind === 'video' ? (
                <video key={m.url} className="clip" muted playsInline loop={reel.length === 1} preload={i === 0 ? 'auto' : 'metadata'} src={m.url} />
              ) : (
                <img key={m.url} className={i === 0 && !poster ? 'clip on' : 'clip'} src={m.url} alt="" />
              ),
            )}
          </div>
          <div className="hero__in">
            {church.kicker && <p className="lede">{t(church.kicker)}</p>}
            <h1>
              {lines.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </h1>
            <div className="btns">
              <a className="btn btn--white" href={to('new')}>
                {t('Join in person')}
              </a>
              <a className="btn btn--line" href={to('sermons')}>
                {t('Watch now')}
              </a>
            </div>
          </div>
          {x.socials.length > 0 && (
            <div className="side side--l">
              {x.socials.slice(0, 3).map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener" aria-label={`${church.short} ${t('on')} ${name}`}>
                  <SocialIcon name={name} />
                </a>
              ))}
              <i />
              <span>{t('Follow')}</span>
            </div>
          )}
          <div className="side side--r">
            <button type="button" className="js-discover">
              <span>{t('Discover')}</span>
              <i />
              <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M1 1l5 5 5-5" />
              </svg>
            </button>
          </div>
          {featured && (
            <aside className="feat js-feat" aria-label={t('Featured event')}>
              <button className="x js-feat-x" type="button" aria-label={t('Hide featured event')}>
                ×
              </button>
              <small>{featured.when}</small>
              <h3>{featured.title}</h3>
              <p>{featured.text}</p>
              <a className="up" href={featured.href}>
                {featured.link}
              </a>
            </aside>
          )}
        </section>

        <section className="cream" id="week">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('This week')}</p>
                <h2>{t('Join Us This Week')}</h2>
                <p className="sub">
                  {t('Every week at')} {info.street} {t('in')} {city}.
                </p>
              </div>
              <a className="link" href={to('new')}>
                {t('Plan your visit')}
              </a>
            </div>
            <div className="cardrow">
              {info.services.slice(0, 3).map((s, i) => {
                const p = weekPics[i] ?? rowPic(i)
                const m = ministries.find((k) => k.name === s.name)
                return (
                  <article className="wk" key={s.name}>
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
                    <h3>
                      {t(s.name)} {i === 0 && <em>{t('Main gathering')}</em>}
                    </h3>
                    <p className="time">{whenOf(s)}</p>
                    {s.note && <p>{t(s.note)}</p>}
                    {i === 0 ? (
                      <a className="link" href={info.mapLink} target="_blank" rel="noopener">
                        {t('Directions')}
                      </a>
                    ) : m ? (
                      <button className="link" type="button" data-pop={ministryAction(m.name).kind} data-what={m.name}>
                        {t(ministryAction(m.name).label)}
                      </button>
                    ) : (
                      <a className="link" href={ministries.length ? home('ministries') : to('new')}>
                        {ministries.length ? t('Find your people') : t('Plan your visit')}
                      </a>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section id="about">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('About {short}')}</p>
                <h2>{t(church.about.title)}</h2>
                {church.about.paragraphs[0] && <p className="sub">{t(church.about.paragraphs[0])}</p>}
              </div>
            </div>
            <div className="glassrow" data-n={glass.length}>
              {glass.map(([href, p, title, text, link]) => (
                <a className="glass" href={href} key={title}>
                  {p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}
                  <span className="lab">
                    <h3>{title}</h3>
                    <p>{text}</p>
                    <span className="up">{link}</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="gray" id="coming-up">
          <div className="wrap">
            <div className="head rowhead">
              <h2>{t('What’s Coming Up')}</h2>
              <div className="tools2">
                <a className="link" href={to('events')}>
                  {t('Full calendar')}
                </a>
                {events.length > 3 && (
                  <div className="arrows" data-for="db-ev-row">
                    <button type="button" aria-label={t('Scroll back')}>
                      ‹
                    </button>
                    <button type="button" aria-label={t('Scroll forward')}>
                      ›
                    </button>
                  </div>
                )}
              </div>
            </div>
            {events.length ? (
              <div className="scroller" id="db-ev-row">
                {events.map(eventCard)}
              </div>
            ) : (
              <p className="sub">{t('Nothing on the calendar this week. Check back soon.')}</p>
            )}
          </div>
        </section>

        {library.length > 0 && (
          <section id="message">
            <div className="wrap">
              <div className="head rowhead">
                <div>
                  <h2>{t('Watch Sermons')}</h2>
                  <p className="sub">{t('Last Sunday’s message and recent sermons.')}</p>
                </div>
                <div className="tools2">
                  <a className="link" href={to('sermons')}>
                    {t('More sermons')}
                  </a>
                  {library.length > 4 && (
                    <div className="arrows" data-for="db-sv-row">
                      <button type="button" aria-label={t('Scroll back')}>
                        ‹
                      </button>
                      <button type="button" aria-label={t('Scroll forward')}>
                        ›
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="scroller" id="db-sv-row">
                {library.map((s, i) => {
                  const p = thumb(s, i)
                  return (
                    <a className="sv" href={watch(s)} key={s.id}>
                      <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                      <b>{s.title}</b>
                      <small>{[s.preacher, fmt(lang, s.date).long].filter(Boolean).join(' · ')}</small>
                    </a>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {ministries.length > 0 && (
          <section className="gray" id="ministries">
            <div className="wrap">
              <div className="mosaic">
                <div className="say">
                  <p className="eyebrow">{t('Ministries')}</p>
                  <h2>{t('There’s a place for you in every season.')}</h2>
                  <a className="btn" href={to('new')}>
                    {t('Find your people')}
                  </a>
                </div>
                {first && ministryTile(first, 0)}
                {pair.map((m, i) => ministryTile(m, i + 1))}
                {rest.length > 0 && <div className="three">{rest.map((m, i) => ministryTile(m, i + 3))}</div>}
              </div>
            </div>
          </section>
        )}

        <section className="cream" id="steps">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('Next steps')}</p>
                <h2>{t('Take a Next Step')}</h2>
              </div>
              <p className="headp">{t('Each takes about two minutes, and a real person reads every one.')}</p>
            </div>
            <div className="nx">
              {steps.map(([kind, href, title, text, p]) => (
                <a key={href} href={href} data-pop={kind || undefined}>
                  <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <span className="up">{t('Start')}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="banner">
          {bannerPic && <img src={bannerPic.url} alt="" loading="lazy" style={at(bannerPic)} />}
          <div className="wrap">
            <p className="eyebrow">{t('New here?')}</p>
            <h2>{sunday?.day === 'Sunday' ? t('Sunday is a new day.') : t('There’s a seat for you this week.')}</h2>
            <div className="btns">
              <a className="btn btn--line" href={to('new')}>
                {t('Plan your visit')}
              </a>
            </div>
          </div>
        </section>

        {x.stories.length > 0 && (
          <section id="stories">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Stories')}</p>
                  <h2>{t('Stories From the Family')}</h2>
                </div>
              </div>
              <div className="quotes">
                {x.stories.map((s) => (
                  <blockquote key={s.id}>
                    “{s.quote}”<cite>{[s.name, s.detail].filter(Boolean).join(' · ')}</cite>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        )}

        {leaders.length > 0 && (
          <section className="gray" id="pastors">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Our pastors')}</p>
                  <h2>{t('Say Hi After Service')}</h2>
                </div>
                <p className="headp">{t('They’ll probably remember your name by week two.')}</p>
              </div>
              <div className="team">
                {leaders.map((l, i) => {
                  const pos = sample ? church.pastors[i]?.photo?.at : undefined
                  return (
                    <article key={l.id}>
                      <div className="ph">{l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={pos ? { objectPosition: pos } : undefined} /> : <span aria-hidden="true">{initials(l.name)}</span>}</div>
                      <h3>{l.name}</h3>
                      <small>{t(l.title)}</small>
                      <p>{t(l.bio)}</p>
                    </article>
                  )
                })}
              </div>
              {beliefsButton(church, leaders) && (
                <p className="bf-more" style={{ margin: 0, paddingTop: 44, textAlign: 'center' }}>
                  <a className="btn btn--line" href="/beliefs">
                    {t(beliefsButton(church, leaders)!)}
                  </a>
                </p>
              )}
            </div>
          </section>
        )}

        {x.articles.length > 0 && (
          <section id="journal">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Journal')}</p>
                  <h2>{t('From the Journal')}</h2>
                </div>
              </div>
              <div className="pair">
                {x.articles.slice(0, 2).map((a) => (
                  <a href={`/articles/${a.id}`} key={a.id}>
                    <div className="ph">
                      <img src={a.image.url} alt={a.image.alt} loading="lazy" />
                    </div>
                    <small>{[`${a.minutes} ${t('min read')}`, a.author].filter(Boolean).join(' · ')}</small>
                    <h3>{a.title}</h3>
                    <p>{a.summary}</p>
                    <span className="up">{t('Read')}</span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="find" id="find">
          {findPic && <img src={findPic.url} alt="" loading="lazy" style={at(findPic)} />}
          <div className="wrap">
            <div className="tx">
              <p className="eyebrow">{t('Find us')}</p>
              <h2>
                {t('A church near you in')} {city}.
              </h2>
              {x.areas.length > 0 ? (
                <>
                  <p className="sub">{t('People drive in from all over the area. If you are looking for a church near any of these neighborhoods, we are 15 minutes or less away.')}</p>
                  <ul>
                    {x.areas.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="sub">
                  {info.street}, {info.cityLine}
                </p>
              )}
              <div className="btns">
                <a className="btn btn--white" href={to('new')}>
                  {t('Plan your visit')}
                </a>
                <a className="btn btn--line" href={info.mapLink} target="_blank" rel="noopener">
                  {t('Get directions')}
                </a>
              </div>
            </div>
          </div>
        </section>
        {newsletter}
        </Sections>
      </main>
    )
  }

  const logo = church.logo.white ?? church.logo.onDark
  const tiles: Array<[string, Pic | null, string, string]> = [
    [to('new'), heroes[0] ?? rowPic(0), t('Plan a Visit'), t('Service times, directions and what to expect on your first Sunday.')],
    [to('give'), rowPic(6), t('Give'), t('Every gift helps us serve {town}.')],
    [info.email ? `mailto:${info.email}` : to('new'), rowPic(3), t('Contact Us'), t('Questions? Our team would love to help.')],
  ]

  return (
    <div className="db">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.daybreak} precedence="default" />

      <header className="nav">
        <div className="nav__in">
          <a className="nav__logo" href={base} aria-label={`${church.name} ${t('home')}`}>
            {logo ? <img src={logo} alt={church.name} /> : <span>{church.short}</span>}
          </a>
          <nav aria-label={t('Primary')}>
            {nav.map(([p, l]) => (
              <a key={p} href={to(p)} aria-current={p === page ? 'page' : undefined}>
                {t(l)}
              </a>
            ))}
            {/* Packages with Spanish show the language switch in the bar, and at the top of the phone menu. */}
            {data.pages.slice(0, 3).map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                {p.title}
              </a>
            ))}
            {langLink}
          </nav>
          <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false" aria-controls="db-mega">
            {t('Menu')}
            <svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M0 1h20M0 7h20M0 13h20" />
            </svg>
          </button>
        </div>
        <div className="mega" id="db-mega" role="dialog" aria-label={t('Site menu')}>
          <div className="mega__top">
            {on.library && (
              <form role="search" action={to('sermons')} method="get">
                <input name="q" type="search" placeholder={t('Search sermons')} aria-label={t('Search sermons')} />
                <button type="submit">{t('Search')}</button>
              </form>
            )}
            <a className="mega__b" href={to('new')}>
              {t('Plan a Visit')}
            </a>
            <a className="mega__b" href={to('give')}>
              {t('Give')}
            </a>
            <button className="mega__x js-mega-x" type="button" aria-label={t('Close menu')}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M2 2l12 12M14 2L2 14" />
              </svg>
            </button>
          </div>
          <div className="mega__sc">
            <div className="mega__main">
              {nav.map(([p, l]) => (
                <a key={p} href={to(p)}>
                  {t(l)} <Arrow />
                </a>
              ))}
              {/* Pages the church added and chose to list in the menu. */}
              {data.pages.map((p) => (
                <a key={p.slug} href={`/${p.slug}`}>
                  {p.title} <Arrow />
                </a>
              ))}
              {on.spanish && (
                <a href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
                  {lang === 'es' ? 'English' : 'Español'} <Arrow />
                </a>
              )}
            </div>
            <nav className="mega__cols" aria-label={t('All pages')}>
              <div>
                <h2>{t('Church')}</h2>
                <h3>{sunday?.day ? t(`${sunday.day}s`) : t('Services')}</h3>
                <ul>
                  <li>
                    <a href={to('new')}>{t('Plan a Visit')}</a>
                  </li>
                  <li>
                    <a href={to('sermons')}>{t('Watch')}</a>
                  </li>
                  <li>
                    <a href={home('week')}>{t('This Week')}</a>
                  </li>
                  <li>
                    <a href={home('find')}>{t('Find Us')}</a>
                  </li>
                </ul>
                <h3>{t('About')}</h3>
                <ul>
                  <li>
                    <a href={home('about')}>{t('About {short}')}</a>
                  </li>
                  {leaders.length > 0 && (
                    <li>
                      <a href={home('pastors')}>{t('Pastors')}</a>
                    </li>
                  )}
                  {x.stories.length > 0 && (
                    <li>
                      <a href={home('stories')}>{t('Stories')}</a>
                    </li>
                  )}
                  {x.articles.length > 0 && (
                    <li>
                      <a href={home('journal')}>{t('Journal')}</a>
                    </li>
                  )}
                </ul>
              </div>
              <div>
                <h2>{t('Connect')}</h2>
                <h3>{t('Explore')}</h3>
                <ul>
                  {ministries.length > 0 && (
                    <li>
                      <a href={home('ministries')}>{t('Ministries')}</a>
                    </li>
                  )}
                  <li>
                    <a href={home('steps')}>{t('Next Steps')}</a>
                  </li>
                </ul>
                {kidsMinistries.length > 0 && (
                  <>
                    <h3>{t('Every Age')}</h3>
                    <ul>
                      {kidsMinistries.slice(0, 5).map((m) => (
                        <li key={m.id}>
                          <a href={home('ministries')} data-pop="kids" data-what={m.name}>
                            {t(m.name)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div>
                <h2>{t('Get Involved')}</h2>
                <ul>
                  {otherMinistries.slice(0, 6).map((m) => (
                    <li key={m.id}>
                      <a href={home('ministries')} data-pop="ministry" data-what={m.name}>
                        {t(m.name)}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a href="/member" data-pop="member">
                      {t('Membership')}
                    </a>
                  </li>
                  {on.sundays && (
                    <li>
                      <a href="/serve">{t('Serve on a team')}</a>
                    </li>
                  )}
                </ul>
              </div>
              <div>
                <h2>{t('Events')}</h2>
                <ul>
                  <li>
                    <a href={to('events')}>{t('Calendar')}</a>
                  </li>
                  {spots.map((s) => (
                    <li key={s.slug}>
                      <a href={spotLink(s)}>{t(s.title)}</a>
                    </li>
                  ))}
                  {events.slice(0, spots.length ? 2 : 3).map((e) => (
                    <li key={e.id}>
                      <a href={`/events/${e.id}`} data-pop={e.signUp ? 'event' : undefined} data-what={e.signUp ? e.title : undefined} data-id={e.signUp ? e.id : undefined}>
                        {e.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2>{t('Next Steps')}</h2>
                <ul>
                  <li>
                    <a href="/salvation" data-pop="salvation">
                      {t('Say Yes to Jesus')}
                    </a>
                  </li>
                  <li>
                    <a href="/prayer" data-pop="prayer">
                      {t('Ask for Prayer')}
                    </a>
                  </li>
                  {latest && (
                    <li>
                      <a href={watch(latest)}>{t('Latest Message')}</a>
                    </li>
                  )}
                  <li>
                    <a href={to('give')}>{t('Give')}</a>
                  </li>
                </ul>
                <h3>{t('Stay in Touch')}</h3>
                <ul>
                  {on.emailList && (
                    <li>
                      <a href={home('newsletter')}>{t('Newsletter')}</a>
                    </li>
                  )}
                  {on.guestCare && (
                    <li>
                      <a href="/connect">{t('Connect card')}</a>
                    </li>
                  )}
                  <li>
                    <a href={info.email ? `mailto:${info.email}` : to('new')}>{t('Contact Us')}</a>
                  </li>
                  {langLink && <li>{langLink}</li>}
                </ul>
              </div>
            </nav>
          </div>
        </div>
      </header>

      {body}

      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              {logo ? <img className="logo" src={logo} alt={church.name} loading="lazy" /> : <h2>{church.name}</h2>}
              <p>{t(church.lede)}</p>
              {x.socials.length > 0 && (
                <div className="soc">
                  {x.socials.map(([name, url]) => (
                    <a key={name} href={url} target="_blank" rel="noopener" aria-label={`${church.short} ${t('on')} ${name}`}>
                      <SocialIcon name={name} />
                    </a>
                  ))}
                </div>
              )}
            </div>
            <nav className="ftiles" aria-label={t('Next steps')}>
              {tiles.map(([href, p, title, text]) => (
                <a href={href} key={title}>
                  {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                  <b>{title}</b>
                  <span>{text}</span>
                  <Chevron />
                </a>
              ))}
            </nav>
          </div>
          <div className="fbot">
            <span>
              {demo ? t('Demo site for Kingdom Kit. {church} and everyone named here are fictional.') : `© ${new Date().getFullYear()} ${church.name}`}{' '}
              {demo && <a href="/admin">{t('Try the staff dashboard')}</a>}
            </span>
            <span>
              <a href={to('sermons')}>{t('Sermons')}</a>
              <a href={to('events')}>{t('Events')}</a>
              <a href="/member">{t('Become a member')}</a>
              <a href="/prayer">{t('Prayer request')}</a>
              {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
              <a href="/admin">{t('Staff sign-in')}</a>
            </span>
          </div>
        </div>
      <FooterSocial />
</footer>

      {/* The bar does not promote a page to someone already on it. */}
      {(barSpot ? spot?.slug !== barSpot.slug : Boolean(announcement)) && (
        <div className="annc js-annc" role="region" aria-label={t('Announcement')}>
          {barSpot ? (
            <a href={spotLink(barSpot)}>{t(barSpot.promo)} →</a>
          ) : announcement?.linkUrl ? (
            <a href={announcement.linkUrl}>{announcement.message} →</a>
          ) : (
            <span>{announcement?.message}</span>
          )}
          <button type="button" className="js-annc-x" aria-label={t('Dismiss announcement')}>
            ×
          </button>
        </div>
      )}

      <LanternBehaviors services={serviceOptions} fullSermons={false} root=".db" />
      <SummitBehaviors root=".db" />
      <DaybreakBehaviors />
    </div>
  )
}
