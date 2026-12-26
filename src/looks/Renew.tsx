import { beliefsButton } from '../churches/beliefs'
import React from 'react'
import type { HomeData, Photo } from '@/lib/site'
import type { Look as LookDef } from './looks'
import type { LookExtras } from './extras'
import type { LookOn } from './Look'
import type { Lang, T } from '@/lib/lang'
import type { ChurchPhoto } from '@/churches/churches'
import type { LibrarySermon, ListedEvent } from './summitData'
import { LOOK_FONTS } from './css'
import { LanternBehaviors, LanternVisitForm } from './LanternClient'
import { SummitBehaviors } from './SummitClient'
import { DaybreakNewsletter } from './DaybreakClient'
import { RenewBehaviors } from './RenewClient'
import { OwnStyle } from './OwnStyle'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { FooterSocial } from '@/looks/FooterSocial'
import './renew.css'

/**
 * The Renew design, with its own layout: white, black and royal blue, heavy capitals, two promo tiles over
 * an inset photo header, and a card for every location.
 *
 * Renew is a Growth design built for a church with more than one location, so most things are pages of
 * their own (see RENEW_PAGES and look/[slug]/[page]): About, Locations, Ministries, Events, Sermons, New
 * here, Plan a visit and Give, plus a page for every ministry (/ministry-<id>, from the back office) and a
 * page for every campus (/campus-<slug>). The back office has no campuses yet (stage 2), so campuses, the
 * promo tiles and the outreach tiles are saved with the sample church in src/churches. A church without
 * them gets one location card, its next two events as the promo tiles, and no outreach tiles.
 * Quick sign-ups open in a pop-up (LanternClient.tsx); every pop-up button is also a normal link.
 */
export const RENEW_PAGES = ['about', 'locations', 'ministries', 'events', 'sermons', 'new', 'visit', 'give'] as const
export type RenewPage = 'home' | (typeof RENEW_PAGES)[number] | 'campus' | 'ministry'
export type RenewMore = { sermons?: LibrarySermon[]; events?: ListedEvent[]; pick?: string }

type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const pics = (list: Array<ChurchPhoto | Photo | null | undefined>) => list.map(pic).filter((p): p is Pic => Boolean(p))
const at = (p: Pic | null | undefined) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }), full: o({ month: 'long', day: 'numeric', year: 'numeric' }) }
}
const ytId = (url: string) => url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)?.[1] ?? ''
/** A YouTube or Vimeo address as a player address, so the sermon can play in a pop-up. */
const embed = (url: string) => {
  const yt = ytId(url)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  return vm ? `https://player.vimeo.com/video/${vm[1]}?autoplay=1` : ''
}
const ministryAction = (name: string): { kind: 'kids' | 'ministry'; label: string } => {
  if (/kid|child|youth|student|nursery|little|teen/i.test(name)) return { kind: 'kids', label: 'Sign up' }
  if (/team/i.test(name)) return { kind: 'ministry', label: 'Join the team' }
  if (/outreach|serve|pantry|mission|care|neighbor/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}
const short = (s: string, n = 150) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s)
const PlayIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
)
const Pin = () => (
  <svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
    <path d="M12 21s-6.500-5.600-6.500-10.500a6.500 6.500 0 0 1 13 0C18.500 15.400 12 21 12 21z" />
    <circle cx="12" cy="10.500" r="2.400" />
  </svg>
)
const Globe = () => (
  <svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3.200 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18M5 7h14M5 17h14" />
  </svg>
)
const SOCIAL: Record<string, string> = { Facebook: 'f', Instagram: '◎', TikTok: '♪', YouTube: '▶' }

export function Renew({
  look,
  data,
  on,
  extras: x,
  t,
  lang,
  page = 'home',
  shared,
  item,
  more = {},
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
  page?: RenewPage
  /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */
  shared?: React.ReactNode
  /** Which campus (its slug) or ministry (its id) a campus or ministry page shows. */
  item?: string
  more?: RenewMore
}) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  const base = `/look/${look.slug}`
  const to = (p: string) => (p === 'home' ? base : `${base}/${p}`)
  // On the demo, a sample church shows what is saved with it. A church's own site shows what staff entered.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const campuses = sample ? (church.campuses ?? []) : []
  const tiles = sample ? (church.tiles ?? []) : []
  const beliefs = sample ? (church.reasons ?? []) : []
  const online = sample ? church.online : undefined

  const heroes = pics(saved?.heroes.length ? saved.heroes : photos.heroes)
  const everything = pics([...photos.heroes, ...photos.gallery, ...ministries.map((m) => m.photo)])
  const savedRow = pics(saved?.row ?? [])
  const rowPic = (i: number): Pic | null => savedRow[i] ?? (everything.length ? everything[i % everything.length] : null)
  const sermonPic = pic(saved?.sermon) ?? pic(photos.sermon) ?? rowPic(13)
  const buildingPic = pic(saved?.exterior) ?? pic(photos.visit) ?? heroes[0] ?? null
  const eventPics = pics(saved?.events ?? [])
  const standIns = pics(saved?.library ?? [])
  // Until each sample church has its own ministries (stage 2), the sample's saved photos stand in. Each
  // ministry gets the photo that fits its name, and no photo is used twice.
  const MINISTRY_ROW: Array<[RegExp, number]> = [
    [/kid|child|nursery|little/i, 5],
    [/youth|student|teen/i, 6],
    [/worship|music|choir|arts|band/i, 8],
    [/prayer/i, 9],
    [/outreach|pantry|neighbor|mission|meal|food/i, 10],
    [/senior|55|golden|men\b/i, 11],
    [/women|ladies|sister|her\b/i, 1],
    [/group|study|adult|bible|college/i, 7],
  ]
  const ministryRow = (() => {
    const used = new Set<number>()
    const spare = [7, 1, 11, 14, 13, 0, 2, 3, 12]
    return ministries.map((m) => {
      const hit = MINISTRY_ROW.find(([re, k]) => re.test(m.name) && !used.has(k))?.[1]
      const k = hit ?? spare.find((n) => !used.has(n)) ?? -1
      used.add(k)
      return k
    })
  })()
  const ministryPic = (i: number): Pic | null => (sample ? (savedRow[ministryRow[i]] ?? null) : null) ?? pic(ministries[i]?.photo) ?? rowPic(i)

  const lines = church.headline.map((l) => t(l))
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const visitOptions = campuses.length ? campuses.map((c) => `${c.name} · ${t('Sunday')} ${c.times}`) : serviceOptions
  const regions = Array.from(new Set(campuses.map((c) => c.region)))

  // Sermons
  const library = (more.sermons ?? (x.library.length ? x.library : sermons)).map((s) => ({ series: '', ...s }))
  const latest = library[0]
  const second = library[1]
  const by = (s: { preacher: string; scripture: string }) => [s.preacher, s.scripture].filter(Boolean).join(' · ')
  // A sermon link plays in the pop-up when it can; otherwise it goes to the sermon page or the video itself.
  const sermonLink = (s: { id: string; title: string; video: string; preacher: string; scripture: string; date: string }) => {
    const src = s.video ? embed(s.video) : ''
    const href = on.library ? `/watch?s=${s.id}` : s.video
    if (!href) return null
    return { href, ...(src ? { 'data-video': src, 'data-title': s.title, 'data-by': [by(s), fmt(lang, s.date).long].filter(Boolean).join(' · ') } : on.library ? {} : { target: '_blank', rel: 'noopener' }) }
  }
  const thumb = (s: { video: string }, i: number): Pic | null => {
    if (standIns.length) return standIns[i % standIns.length]
    const yt = ytId(s.video)
    return yt ? { url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '' } : sermonPic
  }

  // Events. The back office has no campuses yet, so on the sample church the campus an event belongs to
  // is a stand-in, dealt out in turn, to show how the campus buttons work.
  const listed = (more.events ?? events).map((e) => ({ image: null as Photo | null, ...e }))
  const DEAL = campuses.length ? [campuses[0]?.name, '', campuses[1]?.name ?? '', campuses[2]?.name ?? '', '', 'Online'] : []
  const campusOf = (i: number) => (DEAL.length ? (DEAL[i % DEAL.length] ?? '') : '')
  const eventPic = (e: { image?: Photo | null }, i: number): Pic | null =>
    eventPics.length ? eventPics[i % eventPics.length] : (pic(e.image) ?? (everything.length ? everything[i % everything.length] : null))
  const when = (e: { date: string; time: string }) => {
    const d = fmt(lang, e.date)
    return [`${d.weekday}, ${d.long}`, e.time].filter(Boolean).join(' · ')
  }
  const promos =
    sample && church.promos?.length
      ? church.promos.slice(0, 2).map((p) => ({ ...p, href: to(p.go ?? 'events') }))
      : events.slice(0, 2).map((e) => ({ small: church.name, top: fmt(lang, e.date).long, big: e.title, foot: [e.time, e.location].filter(Boolean).join(' · '), href: `/events/${e.id}` }))

  const kidsIndex = ministries.findIndex((m) => /kid|child/i.test(m.name))
  const nav: Array<[string, string, RenewPage]> = [
    [to('about'), 'About', 'about'],
    [to('locations'), campuses.length ? 'Locations' : 'Location', 'locations'],
    ...(ministries.length ? ([[to('ministries'), 'Ministries', 'ministries']] as Array<[string, string, RenewPage]>) : []),
    [to('events'), 'Events', 'events'],
    ...(latest ? ([[to('sermons'), 'Sermons', 'sermons']] as Array<[string, string, RenewPage]>) : []),
    [to('new'), 'New here', 'new'],
  ]
  const current: RenewPage = page === 'campus' ? 'locations' : page === 'ministry' ? 'ministries' : page
  const steps: Array<[string, string, string, string]> = [
    ['visit', to('visit'), t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['member', '/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const logo = church.logo.onLight
  const give = info.givingLink
  const liveLink = info.liveLink || (online && latest ? to('sermons') : '')

  // ---------- Pieces shared by several pages ----------
  const PageHead = ({ p, eyebrow, title, children, btns }: { p: Pic | null; eyebrow: string; title: string; children?: React.ReactNode; btns?: React.ReactNode }) => (
    <section className="pg" aria-label={title}>
      {p && <img src={p.url} alt="" style={at(p)} />}
      <div className="in">
        <p className="wel">{eyebrow}</p>
        <h1>{title}</h1>
        {children && <p className="sub">{children}</p>}
        {btns && <div className="quad">{btns}</div>}
      </div>
    </section>
  )
  const Split = ({ h2, eyebrow, p, flip, alt, id, btns, children }: { h2: string; eyebrow?: string; p: Pic | null; flip?: boolean; alt?: boolean; id?: string; btns?: React.ReactNode; children: React.ReactNode }) => (
    <section className={alt ? 'split alt' : 'split'} id={id}>
      <div className={flip ? 'wrap split__in flip' : 'wrap split__in'}>
        <div className="tx">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2>{h2}</h2>
          {children}
          {btns && <div className="btns">{btns}</div>}
        </div>
        <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
      </div>
    </section>
  )
  const Facts = ({ h2, lede, items, alt, id, mark }: { h2: string; lede?: string; items: Array<{ key: string; title: string; text: React.ReactNode; action?: React.ReactNode }>; alt?: boolean; id?: string; mark?: string }) => (
    <section className={alt ? 'alt' : undefined} id={id}>
      <div className="wrap">
        <div className="head">
          <h2>{h2}</h2>
          {lede && <p>{lede}</p>}
        </div>
        <div className="facts" data-n={Math.min(items.length, 4)}>
          {items.map((f, i) => (
            <article key={f.key}>
              <span className="n">{mark ?? i + 1}</span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              {f.action}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
  const VisitBand = () => (
    <section className="newband dark">
      <div className="wrap">
        <div>
          <p className="eyebrow">{t('Your first Sunday')}</p>
          <h2>{t('We’ll save you a seat.')}</h2>
          <p>{t('Tell us you’re coming and someone will meet you at the door.')}</p>
        </div>
        <div className="btns">
          <a className="btn btn--acc" href={to('visit')}>
            {t('Plan your visit')}
          </a>
          <a className="btn btn--line" href={to('locations')}>
            {campuses.length ? t('Find a campus') : t('Times and location')}
          </a>
        </div>
      </div>
    </section>
  )
  const Promos = ({ inner }: { inner?: boolean }) =>
    promos.length > 0 ? (
      <div className={inner ? 'promo promo--pg' : 'promo'} data-n={promos.length}>
        {promos.map((p, i) => (
          <a key={p.big} className={`${i === 0 ? 'p1' : 'p2'}${p.big.length > 12 ? ' long' : ''}`} href={p.href}>
            <div>
              {p.small && i === 0 && <small>{p.small}</small>}
              <i>{p.top}</i>
              <b className="p-b">
                {/^(at|of|in|for)\s/i.test(p.big) ? (
                  <>
                    <span>{p.big.split(' ')[0]}</span> {p.big.split(' ').slice(1).join(' ')}
                  </>
                ) : (
                  p.big
                )}
              </b>
              {p.foot && <small>{p.foot}</small>}
            </div>
          </a>
        ))}
      </div>
    ) : null
  const Campuses = ({ title }: { title: string }) => (
    <section id="campuses" className="camp" aria-label={title}>
      <h2>{title}</h2>
      {campuses.length ? (
        <div className="camp__g">
          {regions.map((r) => {
            const list = campuses.filter((c) => c.region === r)
            const p = pic(list[0]?.photo)
            return (
              <div className="camp__r" key={r}>
                {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                <Pin />
                <h3>{r}</h3>
                {list.map((c) => (
                  <React.Fragment key={c.slug}>
                    <a className="cn" href={to(`campus-${c.slug}`)}>
                      {c.name}
                      <i aria-hidden="true">›</i>
                    </a>
                    <p>{c.street}</p>
                    <p>
                      {t('Sundays at')}
                      <br />
                      {c.times}
                    </p>
                  </React.Fragment>
                ))}
              </div>
            )
          })}
          <div className="camp__r globe">
            <Globe />
            <h3>{t('Online')}</h3>
            {online && <p>{online}</p>}
            <p>{t('On demand all week')}</p>
            <a className="btn btn--acc btn--sm" href={to('sermons')}>
              {t('Watch now')}
            </a>
          </div>
        </div>
      ) : (
        <div className="camp__g" data-n={latest ? 3 : 2}>
          <div className="camp__r">
            {buildingPic && <img src={buildingPic.url} alt="" loading="lazy" style={at(buildingPic)} />}
            <Pin />
            <h3>{info.cityLine.split(',')[0]}</h3>
            <a className="cn" href={info.mapLink} target="_blank" rel="noopener">
              {t('Get directions')}
              <i aria-hidden="true">›</i>
            </a>
            <p>{info.street}</p>
            <p>{info.cityLine}</p>
          </div>
          <div className="camp__r">
            {rowPic(0) && <img src={rowPic(0)!.url} alt="" loading="lazy" style={at(rowPic(0))} />}
            <Pin />
            <h3>{t('Service times')}</h3>
            {info.services.slice(0, 4).map((s) => (
              <p key={s.name}>
                <b>{t(s.name)}</b>
                <br />
                {[s.day ? t(`${s.day}s`) : '', s.time].filter(Boolean).join(' · ')}
              </p>
            ))}
            <a className="btn btn--acc btn--sm" href={to('visit')}>
              {t('Plan your visit')}
            </a>
          </div>
          {latest && (
            <div className="camp__r globe">
              <Globe />
              <h3>{t('Online')}</h3>
              <p>{t('On demand all week')}</p>
              <a className="btn btn--acc btn--sm" href={to('sermons')}>
                {t('Watch now')}
              </a>
            </div>
          )}
        </div>
      )}
    </section>
  )
  const EventCards = ({ list, start = 0 }: { list: typeof listed; start?: number }) => (
    <div className="ev-cards js-evs">
      {list.map((e, k) => {
        const i = listed.indexOf(e) >= 0 ? listed.indexOf(e) : start + k
        const p = eventPic(e, i)
        return (
          <article key={e.id} data-c={campusOf(i)}>
            <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
            <div className="tx">
              <span className="by">{[when(e), campusOf(i) || e.location].filter(Boolean).join(' · ')}</span>
              <h3>{e.title}</h3>
              {e.details && <p>{short(e.details)}</p>}
              {e.signUp ? (
                <a className="btn btn--out btn--sm" href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
                  {t('Sign up')}
                </a>
              ) : (
                <a className="btn btn--out btn--sm" href={`/events/${e.id}`}>
                  {t('More information')}
                </a>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
  const Tiles = ({ title, lede, id }: { title: string; lede?: string; id?: string }) =>
    tiles.length > 0 ? (
      <section className="r-out" id={id}>
        <div className="wrap">
          <h2>{title}</h2>
          {lede && <p className="lede">{lede}</p>}
          <div className="tiles2">
            {tiles.map((tile) => {
              const p = pic(tile.photo)
              return (
                <span key={tile.title} className={`tile ${tile.tone === 'gray' ? 'g' : (tile.tone ?? '')}`}>
                  {p && <img src={p.url} alt="" loading="lazy" />}
                  <div>
                    <b>{tile.title}</b>
                    <small>{tile.sub}</small>
                  </div>
                </span>
              )
            })}
          </div>
        </div>
      </section>
    ) : null
  const Panels = ({ list }: { list: typeof ministries }) => (
    <section id="ministries" className="r-pan" aria-label={t('Ministries')}>
      <div className="panels" data-n={Math.min(list.length, 4)}>
        {list.map((m) => {
          const p = ministryPic(ministries.indexOf(m))
          return (
            <div key={m.id}>
              {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
              <div className="in">
                <h3>{t(m.name)}</h3>
                {(m.tagline || m.meets) && <p>{[m.tagline, m.meets].filter(Boolean).join('. ')}</p>}
                <a className="btn btn--acc btn--sm" href={to(`ministry-${m.id}`)}>
                  {t('Learn more')}
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
  const Player = ({ s, i, title }: { s: (typeof library)[number]; i: number; title: string }) => {
    const link = sermonLink(s)
    const p = thumb(s, i)
    const inner = (
      <>
        {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
        <em>
          {s.title}
          <small>{by(s)}</small>
        </em>
        {link && (
          <span className="play">
            <PlayIcon />
          </span>
        )}
      </>
    )
    return (
      <div>
        <h2>{title}</h2>
        {link ? (
          <a className="player" {...link} aria-label={`${t('Watch the message')}: ${s.title}`}>
            {inner}
          </a>
        ) : (
          <div className="player">{inner}</div>
        )}
      </div>
    )
  }
  const Watch = () =>
    latest ? (
      <section id="watch" className="r-two">
        <div className="wrap">
          <Player s={latest} i={0} title={t('Latest sermon')} />
          {second && <Player s={second} i={1} title={t('Last week')} />}
        </div>
      </section>
    ) : null
  const Steps = ({ alt }: { alt?: boolean }) => (
    <section id="steps" className={alt ? 'alt' : undefined}>
      <div className="wrap">
        <div className="head">
          <h2>{t('Take a next step')}</h2>
          <p>{t('Each takes about two minutes, and a real person reads every one.')}</p>
        </div>
        <div className="steps">
          {steps.map(([kind, href, title, text], i) => (
            <a key={kind} href={href} {...(kind === 'visit' ? {} : { 'data-pop': kind })}>
              <span className="n">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="go">
                {t('Start')} <span aria-hidden="true">→</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
  const Subscribe = () =>
    on.emailList ? (
      <section className="subs" id="subscribe" aria-label={t('Subscribe to updates')}>
        <div className="wrap">
          <div>
            <h2>{t('Subscribe to updates')}</h2>
            <p>{t('One email a week with what is happening at {short}.')}</p>
          </div>
          <DaybreakNewsletter />
        </div>
      </section>
    ) : null
  const Pastors = () =>
    leaders.length > 0 ? (
      <section id="pastors" className="alt">
        <div className="wrap">
          <div className="head">
            <h2>{t('Our pastors')}</h2>
            <p>{t('Say hi after service. They’ll probably remember your name by week two.')}</p>
          </div>
          <div className="pastors">
            {leaders.map((l, i) => {
              const pos = sample ? church.pastors[i]?.photo?.at : undefined
              return (
                <article key={l.id}>
                  {l.photo ? (
                    <div className="ph">
                      <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={pos ? { objectPosition: pos } : undefined} />
                    </div>
                  ) : (
                    <div className="noph" aria-hidden="true" />
                  )}
                  <h3>{l.name}</h3>
                  <small>{t(l.title)}</small>
                  <p>{t(l.bio)}</p>
                </article>
              )
            })}
          </div>
          {beliefsButton(church, leaders) && (
            <p className="bf-more" style={{ margin: 0, paddingTop: 44, textAlign: 'left' }}>
              <a className="btn btn--out" href="/beliefs">
                {t(beliefsButton(church, leaders)!)}
              </a>
            </p>
          )}
        </div>
      </section>
    ) : null

  // ---------- Pages ----------
  const campus = page === 'campus' ? campuses.find((c) => c.slug === item) : undefined
  const mIndex = page === 'ministry' ? ministries.findIndex((m) => m.id === item) : -1
  const ministry = mIndex >= 0 ? ministries[mIndex] : undefined
  const mapOf = (street: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(street)}`

  let body: React.ReactNode
  if (shared) {
    body = shared
  } else if (custom) {
    body = (
      <>
        <OwnHead title={custom.title} intro={custom.intro} />
        {custom.body}
      </>
    )
  } else if (page === 'home') {
    body = (
      <Sections plan={data.plan}>
        <Promos />
        <section className="hero" aria-label={t('Welcome')}>
          {heroes[0] && <img src={heroes[0].url} alt={heroes[0].alt} style={at(heroes[0])} />}
          <div className="shade" />
          <div className="in">
            <p className="wel">
              {t('Welcome to')} <b>{church.name}</b>
            </p>
            <h1>
              {lines.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </h1>
            <div className="quad">
              {liveLink ? (
                <a className="btn btn--acc" href={liveLink} {...(info.liveLink ? { target: '_blank', rel: 'noopener' } : {})}>
                  {t('Watch live')}
                </a>
              ) : (
                latest && (
                  <a className="btn btn--acc" href={to('sermons')}>
                    {t('Watch')}
                  </a>
                )
              )}
              <a className="btn btn--acc" href={to('visit')}>
                {t('Plan your visit')}
              </a>
              {ministries.length > 0 && (
                <a className="btn btn--acc" href={to('ministries')}>
                  {t('Get connected')}
                </a>
              )}
              <a className="btn btn--acc" href="#campuses">
                {campuses.length ? t('Find a campus') : t('Times and location')}
              </a>
            </div>
          </div>
        </section>
        <Campuses title={campuses.length ? t('Times & locations') : t('Times & location')} />
        <section id="upcoming" className="r-ev">
          <div className="wrap">
            <div className="top">
              <h2>{t('Upcoming events')}</h2>
            </div>
            <div className="g g1">
              <div>{events.length ? <EventCards list={listed.slice(0, 3)} /> : <p className="mute">{t('Nothing on the calendar this week. Check back soon.')}</p>}</div>
            </div>
            <p className="more">
              <a className="btn btn--out" href={to('events')}>
                {t('See all events')}
              </a>
            </p>
          </div>
        </section>
        <section id="vision" className="r-out">
          <div className="wrap">
            <h2>{t(church.about.title)}</h2>
            <p className="lede">{t(church.about.paragraphs[0] ?? '')}</p>
            {tiles.length > 0 && (
              <div className="tiles2">
                {tiles.map((tile) => {
                  const p = pic(tile.photo)
                  return (
                    <a key={tile.title} className={tile.tone === 'gray' ? 'g' : (tile.tone ?? '')} href={`${to('about')}#outreach`}>
                      {p && <img src={p.url} alt="" loading="lazy" />}
                      <div>
                        <b>{tile.title}</b>
                        <small>{tile.sub}</small>
                      </div>
                    </a>
                  )
                })}
              </div>
            )}
            <p className="more">
              <a className="btn btn--out" href={to('about')}>
                {t('More about us')}
              </a>
            </p>
          </div>
        </section>
        {ministries.length > 0 && <Panels list={ministries.slice(0, 4)} />}
        <Watch />
        <section className="newband dark">
          <div className="wrap">
            <div>
              <p className="eyebrow">{t('New here?')}</p>
              <h2>{t('Your first Sunday, made easy.')}</h2>
              <p>{t('Where to park, what to wear, what happens with your kids, and a seat saved for you.')}</p>
            </div>
            <div className="btns">
              <a className="btn btn--acc" href={to('new')}>
                {t('What to expect')}
              </a>
              <a className="btn btn--line" href={to('visit')}>
                {t('Plan your visit')}
              </a>
            </div>
          </div>
        </section>
        <Steps />
        <Subscribe />
        <section id="giveband" className="give">
          <div className="wrap">
            <div>
              <h2>{t('Give')}</h2>
              <p>{t('Every gift goes to work in {town}: families fed, kids taught, neighbors known by name.')}</p>
            </div>
            <a className="btn btn--light" href={to('give')}>
              {t('Ways to give')} <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>
      </Sections>
    )
  } else if (page === 'about') {
    body = (
      <>
        <PageHead p={rowPic(2)} eyebrow={church.name} title={t('About')}>
          {lines.join(' ')}
        </PageHead>
        <Split h2={t('Our story')} p={buildingPic} id="about">
          {church.about.paragraphs.map((p) => (
            <p key={p}>{t(p)}</p>
          ))}
        </Split>
        {beliefs.length > 0 && (
          <Facts alt h2={t('What we believe')} lede={t('The short version. Ask a pastor for the long one.')} items={beliefs.map((b) => ({ key: b.title, title: t(b.title), text: t(b.text) }))} />
        )}
        <Tiles id="outreach" title={t('Outreach')} lede={t('How the church shows up for {town} every week.')} />
        <Pastors />
        {x.stories.length > 0 && (
          <section id="stories" className="dark">
            <div className="wrap">
              <div className="head">
                <h2>{t('Stories from the family')}</h2>
              </div>
              <div className="stories">
                {x.stories.map((s) => (
                  <blockquote key={s.id}>
                    <p>“{s.quote}”</p>
                    <footer>{[s.name, s.detail].filter(Boolean).join(' · ')}<FooterSocial />
</footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        )}
        {x.articles.length > 0 && (
          <section id="articles">
            <div className="wrap">
              <div className="head">
                <h2>{t('From the journal')}</h2>
                <p>{t('Short reads from our pastors on the questions people ask most.')}</p>
              </div>
              <div className="arts">
                {x.articles.map((a) => (
                  <article key={a.id}>
                    <div className="ph">
                      <img src={a.image.url} alt={a.image.alt} loading="lazy" />
                    </div>
                    <small>{[`${a.minutes} ${t('min read')}`, a.author].filter(Boolean).join(' · ')}</small>
                    <h3>{a.title}</h3>
                    <p>{a.summary}</p>
                    <a className="link" href={`/articles/${a.id}`} aria-label={`${t('Read')}: ${a.title}`}>
                      {t('Read')} <span aria-hidden="true">→</span>
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
        <VisitBand />
      </>
    )
  } else if (page === 'locations') {
    body = (
      <>
        <PageHead p={buildingPic} eyebrow={campuses.length ? t('One church') : church.name} title={campuses.length ? t('Locations') : t('Location')}>
          {campuses.length ? t('Same teaching, same heart, close to home.') : `${info.street}, ${info.cityLine}`}
        </PageHead>
        <Campuses title={campuses.length ? t('Find your campus') : t('Times & location')} />
        {x.areas.length > 0 && (
          <section id="areas" className="areas alt">
            <div className="wrap areas__in">
              <div>
                <p className="eyebrow">{t('Find us')}</p>
                <h2>
                  {t('A church near you in')} {info.cityLine.split(',')[0]}
                </h2>
                <p className="mute" style={{ marginTop: 14 }}>
                  {t('People drive in from all over the area. If you are looking for a church near any of these neighborhoods, we are 15 minutes or less away.')}
                </p>
                <ul>
                  {x.areas.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
              <div className="ph">{buildingPic && <img src={buildingPic.url} alt={buildingPic.alt} loading="lazy" style={at(buildingPic)} />}</div>
            </div>
          </section>
        )}
        <VisitBand />
      </>
    )
  } else if (page === 'campus' && campus) {
    const p = pic(campus.photo)
    const pastor = campus.pastor !== undefined ? leaders[campus.pastor] : undefined
    const mine = listed.filter((_, i) => campusOf(i) === campus.name || campusOf(i) === '').slice(0, 3)
    const kids = ministries[kidsIndex]
    body = (
      <>
        <PageHead
          p={p}
          eyebrow={`${church.name} · ${campus.region}`}
          title={campus.name}
          btns={
            <>
              <a className="btn btn--acc" href={to('visit')}>
                {t('Plan your visit')}
              </a>
              <a className="btn btn--acc" href={mapOf(campus.street)} target="_blank" rel="noopener">
                {t('Get directions')}
              </a>
            </>
          }
        >
          {campus.street}
          <br />
          {t('Sundays at')} {campus.times}
        </PageHead>
        <Split
          h2={`${t('Sundays at')} ${campus.name}`}
          eyebrow={t('What to expect')}
          p={rowPic(1)}
          btns={
            <a className="btn btn--out" href={to('new')}>
              {t('First-visit questions')}
            </a>
          }
        >
          <p>{t(campus.blurb)}</p>
          <p>{t('Doors open 30 minutes early for coffee. Services last about 75 minutes: music, a short welcome, a message from the Bible and prayer.')}</p>
        </Split>
        <Facts
          alt
          h2={t('When you arrive')}
          items={[
            { key: 'park', title: t('Park up front'), text: t('The front lot is free and saved for first-time guests. Look for the welcome team in lanyards.') },
            {
              key: 'kids',
              title: t('Check in the kids'),
              text: t('Kids’ ministry runs during every service for birth through 5th grade.'),
              action: kids ? (
                <a className="btn btn--out btn--sm" href={to(`ministry-${kids.id}`)}>
                  {kids.name}
                </a>
              ) : undefined,
            },
            { key: 'seat', title: t('Find a seat'), text: t('Someone will walk you in, point you to coffee and sit with you if you like.') },
          ]}
        />
        {pastor && (
          <Split
            flip
            h2={pastor.name}
            eyebrow={t('Your campus pastor')}
            p={pastor.photo ? { url: pastor.photo.url, alt: pastor.photo.alt || pastor.name, at: church.pastors[campus.pastor ?? 0]?.photo?.at } : null}
            btns={
              <a className="btn btn--out" href={`${to('about')}#pastors`}>
                {t('Meet all our pastors')}
              </a>
            }
          >
            <p>{t(pastor.bio)}</p>
          </Split>
        )}
        {mine.length > 0 && (
          <section className="r-ev">
            <div className="wrap">
              <div className="top">
                <h2>
                  {t('At')} {campus.name}
                </h2>
              </div>
              <div className="g g1">
                <div>
                  <EventCards list={mine} />
                </div>
              </div>
              <p className="more">
                <a className="btn btn--out" href={to('events')}>
                  {t('See all events')}
                </a>
              </p>
            </div>
          </section>
        )}
        <Facts
          alt
          mark="›"
          h2={t('Other locations')}
          items={[
            ...campuses
              .filter((c) => c.slug !== campus.slug)
              .map((c) => ({
                key: c.slug,
                title: c.name,
                text: (
                  <>
                    {c.street}
                    <br />
                    {t('Sundays at')} {c.times}
                  </>
                ),
                action: (
                  <a className="btn btn--out btn--sm" href={to(`campus-${c.slug}`)}>
                    {t('View campus')}
                  </a>
                ),
              })),
            {
              key: 'online',
              title: t('Online'),
              text: online ?? t('On demand all week'),
              action: (
                <a className="btn btn--out btn--sm" href={to('sermons')}>
                  {t('Watch now')}
                </a>
              ),
            },
          ]}
        />
        <VisitBand />
      </>
    )
  } else if (page === 'ministries') {
    body = (
      <>
        <PageHead p={rowPic(7)} eyebrow={church.name} title={t('Ministries')}>
          {t('Every age and stage has somewhere to belong.')}
        </PageHead>
        <Panels list={ministries} />
        <Tiles id="serve" title={t('Outreach')} lede={t('How the church shows up for {town} every week.')} />
        <section className="newband dark">
          <div className="wrap">
            <div>
              <p className="eyebrow">{t('Get connected')}</p>
              <h2>{t('Not sure where you fit?')}</h2>
              <p>{t('Tell us a little about you. A real person reads every one and gets back to you within two days.')}</p>
            </div>
            <div className="btns">
              <button className="btn btn--acc" type="button" data-pop="ministry" data-what={t('Getting connected')}>
                {t('Help me find a place')}
              </button>
            </div>
          </div>
        </section>
      </>
    )
  } else if (page === 'ministry' && ministry) {
    const a = ministryAction(ministry.name)
    const p = ministryPic(mIndex)
    const facts = [
      ['who', t('Who'), ministry.tagline],
      ['when', t('When'), ministry.meets],
      ['leader', t('Leader'), ministry.leaderName],
    ].filter((f) => f[2])
    const others = ministries.filter((m) => m.id !== ministry.id).slice(0, 3)
    body = (
      <>
        <PageHead
          p={p}
          eyebrow={t('Ministries')}
          title={t(ministry.name)}
          btns={
            <>
              <button className="btn btn--acc" type="button" data-pop={a.kind} data-what={ministry.name}>
                {t(a.label)}
              </button>
              <a className="btn btn--acc" href={to('ministries')}>
                {t('All ministries')}
              </a>
            </>
          }
        >
          {ministry.tagline}
        </PageHead>
        {facts.length > 0 && (
          <section className="when">
            <div className="wrap">
              <dl>
                {facts.map(([k, label, value]) => (
                  <div key={k}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}
        {ministry.about && (
          <Split h2={`${t('About')} ${t(ministry.name)}`} p={p}>
            {ministry.about
              .split(/\n+/)
              .filter(Boolean)
              .map((para) => (
                <p key={para}>{para}</p>
              ))}
          </Split>
        )}
        <Facts
          alt={Boolean(ministry.about)}
          h2={t('What to expect')}
          items={[
            { key: 'a', title: t('Just show up'), text: t('You don’t need to know anyone or bring anything. Come as you are.') },
            { key: 'b', title: t('Someone will meet you'), text: t('Tell us you’re coming and a leader will look for you and introduce you around.') },
            { key: 'c', title: t('No pressure'), text: t('Try it once. If it isn’t the right fit, we’ll help you find one that is.') },
          ]}
        />
        <section className="newband dark" id="signup">
          <div className="wrap">
            <div>
              <p className="eyebrow">{t(ministry.name)}</p>
              <h2>{t('Save a spot.')}</h2>
              <p>{t('Tell us who is coming and a leader will reach out before your first week.')}</p>
            </div>
            <div className="btns">
              <button className="btn btn--acc" type="button" data-pop={a.kind} data-what={ministry.name}>
                {t(a.label)}
              </button>
            </div>
          </div>
        </section>
        {others.length > 0 && (
          <Facts
            alt
            mark="›"
            h2={t('Other ministries')}
            items={others.map((m) => ({
              key: m.id,
              title: t(m.name),
              text: m.tagline || m.meets,
              action: (
                <a className="btn btn--out btn--sm" href={to(`ministry-${m.id}`)}>
                  {t('Learn more')}
                </a>
              ),
            }))}
          />
        )}
      </>
    )
  } else if (page === 'events') {
    const names = campuses.map((c) => c.name)
    body = (
      <>
        <PageHead p={rowPic(7)} eyebrow={church.name} title={t('Events')}>
          {campuses.length ? t('What is coming up at every campus and online. Pick your campus to see what is near you.') : t('What is coming up at {short}.')}
        </PageHead>
        <Promos inner />
        <section id="events" className="r-ev">
          <div className="wrap">
            <div className="top">
              <h2>{t('On the calendar')}</h2>
            </div>
            <div className={names.length ? 'g' : 'g g1'}>
              {names.length > 0 && (
                <div className="ev-tabs" role="group" aria-label={t('Filter events by campus')}>
                  <button className="chip js-ev-chip" type="button" aria-pressed="true" data-c="">
                    {t('All')}
                  </button>
                  {[...names, 'Online'].map((n) => (
                    <button key={n} className="chip js-ev-chip" type="button" aria-pressed="false" data-c={n}>
                      {n === 'Online' ? t('Online events') : t('{place} events').replace('{place}', n)}
                    </button>
                  ))}
                </div>
              )}
              <div>
                {listed.length ? <EventCards list={listed} /> : <p className="mute">{t('Nothing on the calendar this week. Check back soon.')}</p>}
                <p className="ev-none js-ev-none" hidden>
                  {t('Nothing on the calendar there yet.')}
                </p>
              </div>
            </div>
          </div>
        </section>
        <Subscribe />
      </>
    )
  } else if (page === 'sermons') {
    const series = Array.from(new Set(library.map((s) => s.series).filter(Boolean)))
    const resources: Array<{ key: string; href: string; title: string; sub: string; p: Pic | null; cls: string }> = [
      ...(on.sundays ? [{ key: 'recap', href: '/recap', title: t('Sunday Recap'), sub: t('Notes every week'), p: rowPic(3), cls: 'g' }] : []),
      ...(x.articles[0] ? [{ key: 'art', href: `/articles/${x.articles[0].id}`, title: x.articles[0].title, sub: `${x.articles[0].minutes} ${t('min read')}`, p: rowPic(13), cls: 'g' }] : []),
      { key: 'prayer', href: '/prayer', title: t('Ask for prayer'), sub: t('We read every request'), p: null, cls: 'blue' },
      { key: 'groups', href: to('ministries'), title: t('Talk it over'), sub: t('Find a group'), p: rowPic(7), cls: '' },
    ]
    const shownRes = resources.slice(0, resources.length >= 4 ? 4 : 2)
    body = (
      <>
        <PageHead p={sermonPic} eyebrow={church.name} title={t('Sermons')}>
          {on.library ? t('Watch the latest message and search the library.') : t('Watch the latest messages.')}
        </PageHead>
        <Watch />
        <section id="library" className="alt">
          <div className="wrap">
            <div className="head">
              <h2>{t('Sermon library')}</h2>
            </div>
            {on.library && (
              <div className="lib__tools">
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
                <input className="js-lib-q" type="search" placeholder={t('Search by title, speaker or passage')} aria-label={t('Search sermons')} defaultValue={more.pick ?? ''} />
              </div>
            )}
            <div className="lib js-lib">
              {(on.library ? library : library.slice(0, 3)).map((s, i) => {
                const link = sermonLink(s)
                const p = thumb(s, i)
                const inner = (
                  <>
                    <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                    <div className="tx">
                      <small>{[s.series, fmt(lang, s.date).long].filter(Boolean).join(' · ')}</small>
                      <h3>{s.title}</h3>
                      <p>{by(s)}</p>
                    </div>
                  </>
                )
                return (
                  <article key={s.id} data-series={s.series} data-q={`${s.title} ${s.series} ${s.preacher} ${s.scripture}`.toLowerCase()}>
                    {link ? (
                      <a className="cover" {...link}>
                        {inner}
                      </a>
                    ) : (
                      inner
                    )}
                  </article>
                )
              })}
            </div>
            <p className="lib__none js-lib-none" hidden>
              {t('No sermons match that search.')}
            </p>
          </div>
        </section>
        <section id="resources" className="r-res">
          <div className="wrap">
            <h2>{t('Resources')}</h2>
            <div className="tiles2">
              {shownRes.map((r) => (
                <a key={r.key} className={r.cls} href={r.href}>
                  {r.p && <img src={r.p.url} alt="" loading="lazy" />}
                  <div>
                    <b>{r.title}</b>
                    <small>{r.sub}</small>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
        <Subscribe />
      </>
    )
  } else if (page === 'new') {
    const kids = ministries[kidsIndex]
    body = (
      <>
        <PageHead
          p={rowPic(0)}
          eyebrow={`${t('Welcome to')} ${church.name}`}
          title={t('New here?')}
          btns={
            <>
              <a className="btn btn--acc" href={to('visit')}>
                {t('Plan your visit')}
              </a>
              <a className="btn btn--acc" href={to('locations')}>
                {campuses.length ? t('Find a campus') : t('Times and location')}
              </a>
            </>
          }
        >
          {t('Here is what a first Sunday looks like, and we will save you a seat.')}
        </PageHead>
        <Facts
          h2={t('Your first Sunday')}
          items={[
            {
              key: 'before',
              title: t('Before you come'),
              text: t('Tell us you’re coming and we’ll have someone waiting at the door.'),
              action: (
                <a className="btn btn--out btn--sm" href={to('visit')}>
                  {t('Plan your visit')}
                </a>
              ),
            },
            { key: 'arrive', title: t('When you arrive'), text: t('Look for the welcome team. They’ll walk you to kids’ check-in and coffee.') },
            { key: 'after', title: t('After the service'), text: t('Stop by to meet a pastor. No pressure, no forms.') },
          ]}
        />
        {x.faqs.length > 0 && (
          <section id="faq" className="alt">
            <div className="wrap faq__in">
              <div>
                <p className="eyebrow">{t('New here?')}</p>
                <h2>{t('Questions people ask before a first visit')}</h2>
              </div>
              <div className="faq">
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
              </div>
            </div>
          </section>
        )}
        {kids && (
          <Split
            h2={t('Bringing kids?')}
            p={ministryPic(kidsIndex)}
            btns={
              <a className="btn btn--out" href={to(`ministry-${kids.id}`)}>
                {t('About')} {kids.name}
              </a>
            }
          >
            <p>{[kids.tagline, kids.meets].filter(Boolean).join('. ') || t('Kids’ ministry runs during every service for birth through 5th grade.')}</p>
          </Split>
        )}
        <Steps alt />
        <section id="coming" className="dark visit">
          <div className="wrap visit__in">
            <div className="visit__tx">
              <p className="eyebrow">{t('Your first Sunday')}</p>
              <h2>{t('We’ll save you a seat.')}</h2>
            </div>
            <LanternVisitForm services={visitOptions} />
          </div>
        </section>
      </>
    )
  } else if (page === 'visit') {
    body = (
      <>
        <PageHead p={rowPic(1)} eyebrow={t('Your first Sunday')} title={t('Plan a visit')}>
          {campuses.length ? t('Pick a campus and a service. We will take it from there.') : t('Pick a service. We will take it from there.')}
        </PageHead>
        <section id="visit" className="dark visit">
          <div className="wrap visit__in">
            <div className="visit__tx">
              <p className="eyebrow">{t('Your first Sunday')}</p>
              <h2>{t('We’ll save you a seat.')}</h2>
              <p>{t('Look for the welcome team at the door. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat.')}</p>
              <dl>
                <div>
                  <dt>{t('Where')}</dt>
                  <dd>
                    {info.street}
                    <br />
                    {info.cityLine}
                  </dd>
                </div>
                <div>
                  <dt>{t('Questions')}</dt>
                  <dd>
                    <a href={info.phoneHref}>{info.phone}</a>
                    {info.email && (
                      <>
                        <br />
                        <a href={`mailto:${info.email}`}>{info.email}</a>
                      </>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
            <LanternVisitForm services={visitOptions} />
          </div>
        </section>
        <Facts
          h2={t('What happens next')}
          items={[
            { key: 'a', title: t('We write back'), text: t('A real person emails you with where to park and who to look for.') },
            { key: 'b', title: t('We meet you'), text: t('Someone from the welcome team is at the door, expecting you.') },
            { key: 'c', title: t('You decide'), text: t('Sit where you like, stay as long as you like. No one will single you out.') },
          ]}
        />
        <Campuses title={campuses.length ? t('Times & locations') : t('Times & location')} />
      </>
    )
  } else {
    // A sample church gives through the demo's own sample page, so its button is a small form that stays on
    // the site. A real church's button opens its giving provider in a new window.
    const giveBtn = (cls: string, label: string) =>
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
    const qs: Array<[string, React.ReactNode]> = [
      ...(give ? ([[t('Is online giving secure?'), t('Yes. Online gifts go through the church’s giving provider on its own secure page. This site never sees or stores your card or bank details.')]] as Array<[string, React.ReactNode]>) : []),
      [t('How do I get a giving statement?'), <>{t('Statements go out every January. Need one sooner? Ask the church office.')} {info.phone}</>],
      ...(give ? ([[t('How do I change or stop a recurring gift?'), t('Sign in on the giving page and choose your recurring gift, or ask the church office and we’ll help.')]] as Array<[string, React.ReactNode]>) : []),
      [t('I’m new. Am I expected to give?'), t('No. If you are visiting, please don’t feel any pressure. You are our guest.')],
    ]
    body = (
      <>
        <PageHead p={rowPic(10)} eyebrow={church.name} title={t('Give')} btns={give ? giveBtn('btn btn--acc', t('Give now')) : undefined}>
          {t('Every gift goes to work in {town}.')}
        </PageHead>
        <Facts
          id="ways"
          h2={t('Ways to give')}
          items={[
            ...(give ? [{ key: 'online', title: t('Give online'), text: t('A one-time gift by card or bank transfer. It takes about a minute.'), action: giveBtn('btn btn--acc btn--sm', t('Give now')) }] : []),
            { key: 'person', title: t('In person'), text: t('Giving boxes are by the doors at every service.') },
            {
              key: 'mail',
              title: t('By mail'),
              text: (
                <>
                  {t('Checks to')} {church.name}, {info.street}, {info.cityLine}.
                </>
              ),
            },
          ]}
        />
        <Split
          alt
          h2={t('Where it goes')}
          p={rowPic(10)}
          btns={
            <a className="btn btn--out" href={to('about')}>
              {t('More about us')}
            </a>
          }
        >
          <p>{t('Kids and students: safe rooms, trained leaders, and snacks that disappear fast.')}</p>
          <p>{t('Groceries, meals and care for people in {town}, no questions asked.')}</p>
          <p>{t('Worship, teaching, small groups, and keeping the doors open and the lights on.')}</p>
        </Split>
        <section id="gfaq">
          <div className="wrap faq__in">
            <div>
              <p className="eyebrow">{t('Give')}</p>
              <h2>{t('Questions about giving')}</h2>
            </div>
            <div className="faq">
              {qs.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        {give && (
          <section className="give">
            <div className="wrap">
              <div>
                <h2>{t('Give online')}</h2>
                <p>{t('A one-time gift by card or bank transfer. It takes about a minute.')}</p>
              </div>
              {giveBtn('btn btn--light', t('Give now'))}
            </div>
          </section>
        )}
      </>
    )
  }

  const links = (
    <>
      {nav.map(([href, label, p]) => (
        <a key={href} href={href} aria-current={current === p ? 'page' : undefined}>
          {t(label)}
        </a>
      ))}
      {/* Pages the church added and chose to list in the menu. */}
      {data.pages.map((p) => (
        <a key={p.slug} href={`/${p.slug}`}>
          {p.title}
        </a>
      ))}
      {on.spanish && (
        <a className="lang" href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
          {lang === 'es' ? 'English' : 'Español'}
        </a>
      )}
    </>
  )
  return (
    <div className="rn">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.renew} precedence="default" />

      {announcement && page === 'home' && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}
      <div className="hero-shell" id="top">
        <header className="nav">
          <div className="nav__in">
            <a className="brand brand--logo brand--wide" href={base} aria-label={`${church.name} ${t('home')}`}>
              {logo ? <img src={logo} alt={church.name} /> : <b>{church.name}</b>}
            </a>
            <nav className="nav__links" aria-label={t('Primary')}>
              {links}
            </nav>
            <div className="nav__cta">
              <a className="btn btn--sm btn--out nv" href={to('visit')}>
                {t('Plan a visit')}
              </a>
              <a className="btn btn--sm btn--acc" href={to('give')}>
                {t('Give')}
              </a>
              <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h14" />
                </svg>
              </button>
            </div>
          </div>
          <nav className="mobile" aria-label={t('Mobile')}>
            {links}
            <a href={to('visit')}>{t('Plan a visit')}</a>
            <a href={to('give')}>{t('Give')}</a>
          </nav>
        </header>
        {body}
      </div>

      <footer className="r-foot">
        <div className="wrap">
          <div className="g">
            <div>
              <a className="brand" href={base}>
                {logo ? <img className="flogo" src={logo} alt={church.name} loading="lazy" /> : <b>{church.name}</b>}
              </a>
              <div className="soc">
                {x.socials.map(([name, url]) => (
                  <a key={name} href={url} target="_blank" rel="noopener" aria-label={name}>
                    {SOCIAL[name] ?? name[0]}
                  </a>
                ))}
              </div>
              <a className="btn btn--acc btn--sm" href={to('give')}>
                {t('Giving')}
              </a>
            </div>
            <div>
              <h4>{campuses.length ? t('Locations') : t('Location')}</h4>
              <ul>
                {campuses.length ? (
                  campuses.map((c) => (
                    <li key={c.slug}>
                      <a href={to(`campus-${c.slug}`)}>{c.name}</a>
                    </li>
                  ))
                ) : (
                  <li>
                    <a href={to('locations')}>
                      {info.street}, {info.cityLine}
                    </a>
                  </li>
                )}
                {latest && (
                  <li>
                    <a href={to('sermons')}>{t('Online')}</a>
                  </li>
                )}
              </ul>
            </div>
            <div>
              <h4>{church.short}</h4>
              <ul>
                <li>
                  <a href={to('about')}>{t('About')}</a>
                </li>
                <li>
                  <a href={`${to('about')}#pastors`}>{t('Our pastors')}</a>
                </li>
                {latest && (
                  <li>
                    <a href={to('sermons')}>{t('Sermons')}</a>
                  </li>
                )}
                <li>
                  <a href="/admin">{t('Staff sign-in')}</a>
                </li>
              </ul>
            </div>
            <div>
              <h4>{t('Get involved')}</h4>
              <ul>
                <li>
                  <a href={to('events')}>{t('Events')}</a>
                </li>
                {on.sundays && (
                  <li>
                    <a href="/serve">{t('Serve on a team')}</a>
                  </li>
                )}
                <li>
                  <a href="/member">{t('Membership')}</a>
                </li>
                <li>
                  <a href={to('new')}>{t('New here?')}</a>
                </li>
              </ul>
            </div>
            {ministries.length > 0 && (
              <div>
                <h4>{t('Ministries')}</h4>
                <ul>
                  {ministries.slice(0, 5).map((m) => (
                    <li key={m.id}>
                      <a href={to(`ministry-${m.id}`)}>{t(m.name)}</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h4>{t('Giving')}</h4>
              <ul>
                <li>
                  <a href={to('give')}>{t('Ways to give')}</a>
                </li>
              </ul>
            </div>
            <div>
              <h4>{t('Contact')}</h4>
              <ul>
                <li>
                  <a href={to('visit')}>{t('Plan a visit')}</a>
                </li>
                <li>
                  <a href="/prayer" data-pop="prayer">
                    {t('Prayer request')}
                  </a>
                </li>
                <li>
                  <a href={info.phoneHref}>{info.phone}</a>
                </li>
              </ul>
            </div>
          </div>
          <p className="copy">
            {demo ? (
              <>
                {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional. Photos are AI-generated.')} <a href="/admin">{t('Try the staff dashboard')}</a>
              </>
            ) : (
              <>
                © {new Date().getFullYear()} {church.name} · {info.street}, {info.cityLine}
              </>
            )}
          </p>
        </div>
      <FooterSocial />
</footer>

      <LanternBehaviors services={visitOptions} fullSermons={on.library} root=".rn" />
      <SummitBehaviors root=".rn" />
      <RenewBehaviors />
    </div>
  )
}
