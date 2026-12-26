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
import { BloomBehaviors } from './BloomClient'
import { OwnStyle } from './OwnStyle'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { FooterSocial } from '@/looks/FooterSocial'
import './mosaic.css'

/**
 * The Mosaic design, with its own layout: cream, berry magenta, saffron and dark plum, built from rounded
 * tiles like pieces of a mosaic. The header is a headline beside a grid of photo and color tiles.
 *
 * Mosaic is an Embark design, so it is multi-page (see MOSAIC_PAGES and look/[slug]/[page]): About,
 * Ministries, Events, Sermons, New here, Plan a visit and Give, plus a page for every ministry in the back
 * office (/ministry-<id>). It also carries the social extras: a countdown to the next service, the social
 * feed, sermon clips, the verse of the week and the link-in-bio card. Quick sign-ups open in a pop-up
 * (LanternClient.tsx); the countdown and the caption-copy button come from BloomClient.tsx.
 */
export const MOSAIC_PAGES = ['about', 'ministries', 'events', 'sermons', 'new', 'visit', 'give'] as const
export type MosaicPage = 'home' | (typeof MOSAIC_PAGES)[number] | 'ministry'
export type MosaicMore = { sermons?: LibrarySermon[]; events?: ListedEvent[]; pick?: string }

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
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** "9:30 & 11:30 AM" → "9:30" on a 24-hour clock, for the countdown. */
const firstTime = (time: string) => {
  const m = time.match(/(\d{1,2})(?::(\d{2}))?/)
  if (!m) return ''
  const pm = /pm/i.test(time) && !/am/i.test(time)
  const h = (Number(m[1]) % 12) + (pm ? 12 : 0)
  return `${h}:${m[2] ?? '00'}`
}
const Arrow = () => <span aria-hidden="true">→</span>

export function Mosaic({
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
  page?: MosaicPage
  /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */
  shared?: React.ReactNode
  /** Which ministry (its id) a ministry page shows. */
  item?: string
  more?: MosaicMore
}) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  const base = `/look/${look.slug}`
  const to = (p: string) => (p === 'home' ? base : `${base}/${p}`)
  // On the demo, a sample church shows what is saved with it. A church's own site shows what staff entered.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const beliefs = sample ? (church.reasons ?? []) : []

  const heroes = pics(saved?.heroes.length ? saved.heroes : photos.heroes)
  const everything = pics([...photos.heroes, ...photos.gallery, ...ministries.map((m) => m.photo)])
  const savedRow = pics(saved?.row ?? [])
  const rowPic = (i: number): Pic | null => savedRow[i] ?? (everything.length ? everything[i % everything.length] : null)
  const tile = (i: number): Pic | null => heroes[i] ?? rowPic(i + 4)
  const sermonPic = pic(saved?.sermon) ?? pic(photos.sermon) ?? rowPic(4)
  const buildingPic = pic(saved?.exterior) ?? pic(photos.visit) ?? pic(x.areaPhoto) ?? heroes[0] ?? null
  const eventPics = pics(saved?.events ?? [])
  const standIns = pics(saved?.library ?? [])
  const postPics = pics(saved?.social ?? [])
  const coverPics = pics(saved?.covers ?? [])
  // Until each sample church has its own ministries (stage 2), the sample's saved photos stand in. Each
  // ministry gets the photo that fits its name, and no photo is used twice.
  const MINISTRY_ROW: Array<[RegExp, number]> = [
    [/kid|child|nursery|little/i, 5],
    [/youth|student|teen/i, 6],
    [/worship|music|choir|arts|band/i, 8],
    [/prayer/i, 9],
    [/outreach|pantry|neighbor|mission|meal|food/i, 10],
    [/senior|55|golden/i, 14],
    [/women|ladies|sister/i, 1],
    [/serve|volunteer|team|men\b/i, 11],
    [/group|study|adult|bible/i, 7],
  ]
  const ministryRow = (() => {
    const used = new Set<number>()
    const spare = [7, 11, 1, 14, 12, 13, 0, 2, 3]
    return ministries.map((m) => {
      const hit = MINISTRY_ROW.find(([re, k]) => re.test(m.name) && !used.has(k))?.[1]
      const k = hit ?? spare.find((n) => !used.has(n)) ?? -1
      used.add(k)
      return k
    })
  })()
  const ministryPic = (i: number): Pic | null => (sample ? (savedRow[ministryRow[i]] ?? null) : null) ?? pic(ministries[i]?.photo) ?? rowPic(i)

  const sunday = info.services[0]
  const lines = church.headline.map((l) => t(l))
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const countDay = sunday?.day ? DAYS.indexOf(sunday.day) : -1
  const countTime = sunday ? firstTime(sunday.time) : ''
  const handle = church.slug === 'cedar' ? x.handle : church.handle
  const city = info.cityLine.split(',')[0]
  const stats = (sample && church.stats?.length ? church.stats : [{ n: ministries.length, label: 'ministries to belong to' }, { n: info.services.length, label: 'gatherings every week' }]).slice(0, 2)

  // Sermons
  const library = (more.sermons ?? (x.library.length ? x.library : sermons)).map((s) => ({ series: '', ...s }))
  const latest = library[0]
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
  const listed = (more.events ?? events).map((e) => ({ image: null as Photo | null, ...e }))
  const eventPic = (e: { image?: Photo | null }, i: number): Pic | null =>
    eventPics.length ? eventPics[i % eventPics.length] : (pic(e.image) ?? (everything.length ? everything[i % everything.length] : null))
  const stub = (iso: string) => {
    const d = new Date(iso)
    const o = (o2: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...o2, timeZone: 'UTC' })
    return { day: o({ day: 'numeric' }), month: o({ month: 'short' }), weekday: o({ weekday: 'long' }) }
  }

  const kidsIndex = ministries.findIndex((m) => /kid|child/i.test(m.name))
  const nav: Array<[string, string, MosaicPage]> = [
    [to('about'), 'About', 'about'],
    ...(ministries.length ? ([[to('ministries'), 'Ministries', 'ministries']] as Array<[string, string, MosaicPage]>) : []),
    [to('events'), 'Events', 'events'],
    ...(latest ? ([[to('sermons'), 'Sermons', 'sermons']] as Array<[string, string, MosaicPage]>) : []),
    [to('new'), 'New here', 'new'],
  ]
  const current: MosaicPage = page === 'ministry' ? 'ministries' : page
  const steps: Array<[string, string, string, string]> = [
    ['visit', to('visit'), t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['member', '/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const logo = church.logo.onLight
  const logoDark = church.logo.onDark ?? church.logo.onLight
  const give = info.givingLink

  // ---------- Pieces shared by several pages ----------
  const Follow = () =>
    x.socials.length > 0 ? (
      <div className="follow" aria-label={t('Follow us')}>
        {x.socials.slice(0, 3).map(([name, url]) => (
          <a key={name} href={url} target="_blank" rel="noopener">
            {name} {handle && <span>{handle}</span>}
          </a>
        ))}
      </div>
    ) : null
  const PageHead = ({ p, eyebrow, title, children, btns, tone = 'acc' }: { p: Pic | null; eyebrow: string; title: string; children?: React.ReactNode; btns?: React.ReactNode; tone?: 'acc' | 'dark' | 'teal' }) => (
    <section className={`pg pg--${tone}`} aria-label={title}>
      <div className="wrap">
        <div className="tx">
          <span className="pill">{eyebrow}</span>
          <h1>{title}</h1>
          {children && <p className="sub">{children}</p>}
          {btns && <div className="ctas">{btns}</div>}
        </div>
        <div className="ph">{p && <img src={p.url} alt="" style={at(p)} />}</div>
      </div>
    </section>
  )
  const Split = ({ h2, eyebrow, p, alt, btns, children }: { h2: string; eyebrow?: string; p: Pic | null; alt?: boolean; btns?: React.ReactNode; children: React.ReactNode }) => (
    <section className={alt ? 'split alt' : 'split'}>
      <div className="wrap split__in">
        <div className="tx">
          {eyebrow && <span className="pill">{eyebrow}</span>}
          <h2>{h2}</h2>
          {children}
          {btns && <div className="ctas">{btns}</div>}
        </div>
        <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
      </div>
    </section>
  )
  const Facts = ({ h2, lede, items, alt, id }: { h2: string; lede?: string; items: Array<{ key: string; title: string; text: React.ReactNode; action?: React.ReactNode }>; alt?: boolean; id?: string }) => (
    <section className={alt ? 'alt' : undefined} id={id}>
      <div className="wrap">
        <div className="head">
          <h2>{h2}</h2>
          {lede && <p>{lede}</p>}
        </div>
        <div className="facts" data-n={items.length}>
          {items.map((f, i) => (
            <article key={f.key}>
              <i>{i + 1}</i>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              {f.action}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
  const Band = ({ eyebrow, h2, text, children }: { eyebrow: string; h2: string; text: string; children: React.ReactNode }) => (
    <section className="newband">
      <div className="wrap">
        <div className="in">
          <div>
            <span className="pill">{eyebrow}</span>
            <h2>{h2}</h2>
            <p>{text}</p>
          </div>
          <div className="ctas">{children}</div>
        </div>
      </div>
    </section>
  )
  const VisitBand = () => (
    <Band eyebrow={t('Your first Sunday')} h2={t('We’ll save you a seat.')} text={t('Tell us you’re coming and someone will meet you at the door.')}>
      <a className="btn btn--hi" href={to('visit')}>
        {t('Plan your visit')}
      </a>
      <a className="btn btn--line" href={to('new')}>
        {t('What to expect')}
      </a>
    </Band>
  )
  const Times = () =>
    info.services.length > 0 ? (
      <section id="times" className="m-times" aria-label={t('Service times')}>
        <div className="wrap">
          <div className="m-b4" data-n={Math.min(info.services.length, 3) + 1}>
            {info.services.slice(0, 3).map((s) => (
              <div key={s.name}>
                {s.day && <small>{t(`${s.day}s`)}</small>}
                <b>{s.time}</b>
                <span>{t(s.name)}</span>
              </div>
            ))}
            <a href={to('visit')}>
              <small>{t('Find us')}</small>
              <b>{info.street}</b>
              <span>
                {info.cityLine} · {t('Plan your visit')} <Arrow />
              </span>
            </a>
          </div>
        </div>
      </section>
    ) : null
  const AboutGrid = ({ more: withMore }: { more?: boolean }) => (
    <section id={withMore ? 'who' : 'about'} className="m-about">
      <div className="wrap">
        <div className="grid">
          <div className="tx">
            <span className="pill">{t('Who we are')}</span>
            <h2>{t(church.about.title)}</h2>
            {church.about.paragraphs.map((p, i) => (
              <p key={p} className={i ? 'mute' : undefined}>
                {t(p)}
              </p>
            ))}
            {withMore ? (
              <a className="btn btn--acc" href={to('about')}>
                {t('More about us')}
              </a>
            ) : (
              leaders.length > 0 && (
                <a className="link" href="#pastors">
                  {t('Meet our pastors')} <Arrow />
                </a>
              )
            )}
          </div>
          <div className="ph p1">{rowPic(2) && <img src={rowPic(2)!.url} alt={rowPic(2)!.alt} loading="lazy" style={at(rowPic(2))} />}</div>
          <div className="stat s1">
            <b>{stats[0]?.n}</b>
            {t(stats[0]?.label ?? '')}
          </div>
          <div className="ph p2">{rowPic(1) && <img src={rowPic(1)!.url} alt={rowPic(1)!.alt} loading="lazy" style={at(rowPic(1))} />}</div>
          <div className="ph p3">{rowPic(7) && <img src={rowPic(7)!.url} alt={rowPic(7)!.alt} loading="lazy" style={at(rowPic(7))} />}</div>
          <div className="stat s2">
            <b>{stats[1]?.n}</b>
            {t(stats[1]?.label ?? '')}
          </div>
        </div>
      </div>
    </section>
  )
  const Events = ({ list, id, title, all }: { list: typeof listed; id: string; title: string; all?: boolean }) => (
    <section id={id} className="m-ev">
      <div className="wrap">
        <div className="head">
          <h2>{title}</h2>
        </div>
        {list.length ? (
          <div className="tix">
            {list.map((e, i) => {
              const d = stub(e.date)
              const p = eventPic(e, i)
              return (
                <article key={e.id}>
                  <div className="stub">
                    <b>{d.day}</b>
                    {d.month}
                  </div>
                  <div className="body">
                    <small>{[d.weekday, e.time, e.location].filter(Boolean).join(' · ')}</small>
                    <h3>{e.title}</h3>
                    {e.details && <p>{short(e.details, 110)}</p>}
                    {e.signUp ? (
                      <a className="link" href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
                        {t('Sign up')} <Arrow />
                      </a>
                    ) : (
                      <a className="link" href={`/events/${e.id}`}>
                        {t('Details')} <Arrow />
                      </a>
                    )}
                  </div>
                  <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                </article>
              )
            })}
          </div>
        ) : (
          <p className="mute center">{t('Nothing on the calendar this week. Check back soon.')}</p>
        )}
        {all && (
          <p className="more">
            <a className="btn btn--line" href={to('events')}>
              {t('See all events')}
            </a>
          </p>
        )}
      </div>
    </section>
  )
  const MinTiles = ({ list, id, title, lede, all, alt }: { list: typeof ministries; id?: string; title: string; lede?: string; all?: boolean; alt?: boolean }) => (
    <section id={id} className={alt ? 'alt m-min' : 'm-min'}>
      <div className="wrap">
        <div className="head">
          <h2>{title}</h2>
          {lede && <p>{lede}</p>}
        </div>
        <div className="tiles">
          {list.map((m) => {
            const p = ministryPic(ministries.indexOf(m))
            return (
              <a key={m.id} href={to(`ministry-${m.id}`)}>
                <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                <h3>{t(m.name)}</h3>
                {m.tagline && <p>{m.tagline}</p>}
                {m.meets && <small>{m.meets}</small>}
              </a>
            )
          })}
        </div>
        {all && (
          <p className="more">
            <a className="btn btn--line" href={to('ministries')}>
              {t('All ministries')}
            </a>
          </p>
        )}
      </div>
    </section>
  )
  const Watch = () => {
    if (!latest) return null
    const link = sermonLink(latest)
    const p = sermonPic ?? thumb(latest, 0)
    const inner = (
      <>
        {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
        {link && (
          <span className="play">
            <PlayIcon />
          </span>
        )}
      </>
    )
    return (
      <section id="watch" className="m-watch">
        <div className="wrap g">
          {link ? (
            <a className="player" {...link} aria-label={`${t('Watch the message')}: ${latest.title}`}>
              {inner}
            </a>
          ) : (
            <div className="player">{inner}</div>
          )}
          <div className="tile">
            <span className="pill">
              {t('Latest message')} · {fmt(lang, latest.date).long}
            </span>
            <h2>{latest.title}</h2>
            <p>{[by(latest), latest.series].filter(Boolean).join(' · ')}</p>
            <ul className="prev">
              {library.slice(1, 3).map((s) => (
                <li key={s.id}>
                  <b>{s.title}</b>
                  <span>{fmt(lang, s.date).long}</span>
                </li>
              ))}
            </ul>
            {page !== 'sermons' && (
              <a className="btn btn--hi" href={to('sermons')}>
                {t('All messages')} <Arrow />
              </a>
            )}
          </div>
        </div>
      </section>
    )
  }
  const Clips = () =>
    x.clips.length > 0 ? (
      <section id="clips" className="dark">
        <div className="wrap">
          <div className="head">
            <h2>{t('Sermon clips')}</h2>
            <p>{t('Short clips from each message, made for sharing.')}</p>
          </div>
          <div className="clips" tabIndex={0} aria-label={t('Sermon clips')}>
            {x.clips.slice(0, 5).map((c, i) => {
              const p = coverPics[i % Math.max(coverPics.length, 1)] ?? pic(c.image)
              const src = c.video ? embed(c.video) : ''
              return (
                <a key={c.id} href={c.video || to('sermons')} target={c.video ? '_blank' : undefined} rel={c.video ? 'noopener' : undefined} data-video={src || undefined} data-title={c.title} data-by={c.detail} aria-label={`${t('Play clip')}: ${c.title}`}>
                  {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                  {c.length && <i>{c.length}</i>}
                  <div>
                    {c.title}
                    {c.detail && <span>{c.detail}</span>}
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      </section>
    ) : null
  const Steps = ({ alt }: { alt?: boolean }) => (
    <section id="steps" className={alt ? 'alt m-steps' : 'm-steps'}>
      <div className="wrap">
        <div className="head">
          <h2>{t('Take a next step')}</h2>
          <p>{t('Each takes about two minutes, and a real person reads every one.')}</p>
        </div>
        <div className="bars">
          {steps.map(([kind, href, title, text], i) => (
            <a key={kind} href={href} {...(kind === 'visit' ? {} : { 'data-pop': kind })}>
              <i>{i + 1}</i>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <span>
                {t('Start')} <Arrow />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
  const Areas = () =>
    x.areas.length > 0 ? (
      <section id="areas" className="areas alt">
        <div className="wrap areas__in">
          <div>
            <p className="eyebrow">{t('Find us')}</p>
            <h2>
              {t('A church near you in')} {city}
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
    ) : null

  // ---------- Pages ----------
  const mIndex = page === 'ministry' ? ministries.findIndex((m) => m.id === item) : -1
  const ministry = mIndex >= 0 ? ministries[mIndex] : undefined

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
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <div>
              {sunday && (
                <p className="tag">
                  {[sunday.day ? t(`${sunday.day}s`) : '', sunday.time].filter(Boolean).join(' ')} · {city}
                </p>
              )}
              <h1>
                {lines.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </h1>
              <p className="sub">{t(church.lede)}</p>
              <div className="ctas">
                <a className="btn btn--acc" href={to('visit')}>
                  {t('Plan your visit')} <Arrow />
                </a>
                <a className="btn btn--line" href={x.posts.length ? '#social' : to('events')}>
                  {t('See this week')}
                </a>
              </div>
              <Follow />
            </div>
            <div className="mos">
              {(['a', 'b', 'd', 'e'] as const).map((k, i) => {
                const p = tile(i)
                return (
                  <div className={k} key={k}>
                    {p && <img src={p.url} alt={p.alt} style={at(p)} />}
                  </div>
                )
              })}
              {sunday && (
                <div className="c t">
                  {sunday.time.replace(/\s*(AM|PM)/gi, '').replace('&', '&')}
                  <br />
                  {sunday.day ? t(`${sunday.day}s`) : ''}
                </div>
              )}
              <a className="f t" href={to('new')}>
                {t('New here?')}
                <small>{t('Start with coffee in the lobby. We’ll find you a seat.')}</small>
              </a>
              <div className="g t">
                {handle ? (
                  <>
                    {t('Follow')}
                    <br />
                    {handle}
                  </>
                ) : (
                  city
                )}
              </div>
            </div>
          </div>
        </section>
        {sunday && countDay >= 0 && countTime && (
          <section className="live" aria-label={t('Next service')}>
            <div className="wrap">
              <b className="dot">{info.liveLink ? t('Next live service') : t('Next service')}</b>
              <ol className="count js-count" data-day={countDay} data-time={countTime} aria-hidden="true">
                {[t('days'), t('hours'), t('min'), t('sec')].map((u, i) => (
                  <li key={u}>
                    <span>{i ? '00' : '0'}</span>
                    <small>{u}</small>
                  </li>
                ))}
              </ol>
              {info.liveLink ? (
                <a className="btn btn--acc btn--sm" href={info.liveLink} target="_blank" rel="noopener">
                  {t('Watch live')}
                </a>
              ) : (
                <a className="btn btn--acc btn--sm" href={to('visit')}>
                  {t('Save me a seat')}
                </a>
              )}
            </div>
          </section>
        )}
        <Times />
        <AboutGrid more />
        {x.posts.length > 0 && (
          <section id="social" className="alt">
            <div className="wrap">
              <div className="head">
                <h2>{t('This week on social')}</h2>
                <p>{t('The latest from our feeds. Follow along between Sundays.')}</p>
              </div>
              <div className="feed">
                {x.posts.slice(0, 4).map((p, i) => {
                  const img = postPics[i % Math.max(postPics.length, 1)] ?? pic(p.image)
                  const inner = (
                    <>
                      <div className="ph">
                        {img && <img src={img.url} alt={img.alt} loading="lazy" style={at(img)} />}
                        <b>{p.label}</b>
                      </div>
                      <div className="tx">
                        {handle && <b>{handle}</b>}
                        {p.caption}
                      </div>
                    </>
                  )
                  return p.link ? (
                    <a className="post" key={p.label + i} href={p.link} target="_blank" rel="noopener">
                      {inner}
                    </a>
                  ) : (
                    <article key={p.label + i}>{inner}</article>
                  )
                })}
              </div>
              <div style={{ marginTop: 26 }}>
                <Follow />
              </div>
            </div>
          </section>
        )}
        <Events list={listed.slice(0, 4)} id="upcoming" title={t('Save the date')} all />
        {ministries.length > 0 && <MinTiles alt list={ministries.slice(0, 6)} id="min" title={t('Find your piece')} lede={t('Every age and stage has a place to plug in.')} all />}
        <Watch />
        <Clips />
        {x.verse && (
          <section id="verse" className="alt">
            <div className="wrap verse__in">
              <div className="vcard">
                <q>{x.verse.text}</q>
                <small>{[x.verse.ref, x.verse.version, handle].filter(Boolean).join(' · ')}</small>
              </div>
              <div className="verse__tx">
                <p className="eyebrow">{t('Verse of the week')}</p>
                <h2>{t('Made to be shared.')}</h2>
                <p className="mute">{t('Copy the caption, post the verse, and tag a friend who needs it this week.')}</p>
                <button
                  className="btn btn--acc js-copy"
                  type="button"
                  data-done={t('Caption copied. Paste it under the graphic.')}
                  data-cap={`${x.verse.text} (${[x.verse.ref, x.verse.version].filter(Boolean).join(', ')}) ${[x.verse.hashtag, handle].filter(Boolean).join(' ')}`.trim()}
                >
                  {t('Copy the caption')}
                </button>
                <p className="copied js-copied" role="status" hidden />
              </div>
            </div>
          </section>
        )}
        <Band eyebrow={t('New here?')} h2={t('Your first Sunday, made easy.')} text={t('Where to park, what to wear, what happens with your kids, and a seat saved for you.')}>
          <a className="btn btn--hi" href={to('new')}>
            {t('What to expect')}
          </a>
          <a className="btn btn--line" href={to('visit')}>
            {t('Plan your visit')}
          </a>
        </Band>
        <Steps alt />
        <section id="links" className="bio">
          <div className="wrap bio__in">
            <div>
              <p className="eyebrow">{t('Link in bio')}</p>
              <h2>{t('One link for every profile.')}</h2>
              <p className="mute" style={{ margin: '14px 0 18px' }}>
                {t('Everything we share on social leads back here: this week’s message, what’s coming up, and how to visit.')}
              </p>
              <a className="btn btn--acc" href="/links">
                {t('Open the link page')}
              </a>
            </div>
            <div className="phone">
              <div className="av">{church.initials}</div>
              <b>{church.name}</b>
              <small>{[handle, city].filter(Boolean).join(' · ')}</small>
              <a href={to('visit')}>{t('Plan your visit')}</a>
              {latest && <a href={to('sermons')}>{t('Watch the message')}</a>}
              <a href={to('events')}>{t('This week’s events')}</a>
              <a href={to('give')}>{t('Give')}</a>
              <a href="/prayer" data-pop="prayer">
                {t('Ask for prayer')}
              </a>
            </div>
          </div>
        </section>
        <section id="giveband" className="give">
          <div className="wrap">
            <div>
              <h2>{t('Give')}</h2>
              <p>{t('Every gift sets another place at the table in {town}.')}</p>
            </div>
            <a className="btn btn--light" href={to('give')}>
              {t('Ways to give')} <Arrow />
            </a>
          </div>
        </section>
      </Sections>
    )
  } else if (page === 'about') {
    body = (
      <>
        <PageHead p={rowPic(11)} eyebrow={church.name} title={t('About')}>
          {t(church.lede)}
        </PageHead>
        <AboutGrid />
        {beliefs.length > 0 && <Facts alt h2={t('What we believe')} lede={t('The short version. Ask a pastor for the long one.')} items={beliefs.map((b) => ({ key: b.title, title: t(b.title), text: t(b.text) }))} />}
        {leaders.length > 0 && (
          <section id="pastors">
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
                      <div className="ph">{l.photo && <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={pos ? { objectPosition: pos } : undefined} />}</div>
                      <h3>{l.name}</h3>
                      <small>{t(l.title)}</small>
                      <p>{t(l.bio)}</p>
                    </article>
                  )
                })}
              </div>
              {beliefsButton(church, leaders) && (
                <p className="bf-more" style={{ margin: 0, paddingTop: 44, textAlign: 'left' }}>
                  <a className="btn btn--line" href="/beliefs">
                    {t(beliefsButton(church, leaders)!)}
                  </a>
                </p>
              )}
            </div>
          </section>
        )}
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
                      {t('Read')} <Arrow />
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
  } else if (page === 'ministries') {
    body = (
      <>
        <PageHead tone="dark" p={rowPic(7)} eyebrow={church.name} title={t('Ministries')}>
          {t('Every age and stage has a place to plug in.')}
        </PageHead>
        <MinTiles list={ministries} id="ministries" title={t('Find your piece')} />
        <Band eyebrow={t('Get connected')} h2={t('Not sure where you fit?')} text={t('Tell us a little about you. A real person reads every one and gets back to you within two days.')}>
          <button className="btn btn--hi" type="button" data-pop="ministry" data-what={t('Getting connected')}>
            {t('Help me find a place')}
          </button>
        </Band>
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
    const others = ministries.filter((m) => m.id !== ministry.id).slice(0, 5)
    body = (
      <>
        <PageHead
          tone={(['acc', 'teal', 'dark'] as const)[mIndex % 3]}
          p={p}
          eyebrow={t('Ministries')}
          title={t(ministry.name)}
          btns={
            <>
              <button className="btn btn--hi" type="button" data-pop={a.kind} data-what={ministry.name}>
                {t(a.label)}
              </button>
              <a className="btn btn--line" href={to('ministries')}>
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
              <div className="m-b4 m-b3" data-n={facts.length}>
                {facts.map(([k, label, value]) => (
                  <div key={k}>
                    <small>{label}</small>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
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
          h2={t('What to expect')}
          items={[
            { key: 'a', title: t('Just show up'), text: t('You don’t need to know anyone or bring anything. Come as you are.') },
            { key: 'b', title: t('Someone will meet you'), text: t('Tell us you’re coming and a leader will look for you and introduce you around.') },
            { key: 'c', title: t('No pressure'), text: t('Try it once. If it isn’t the right fit, we’ll help you find one that is.') },
          ]}
        />
        <Band eyebrow={t(ministry.name)} h2={t('Save a spot.')} text={t('Tell us who is coming and a leader will reach out before your first week.')}>
          <button className="btn btn--hi" type="button" data-pop={a.kind} data-what={ministry.name}>
            {t(a.label)}
          </button>
        </Band>
        {others.length > 0 && <MinTiles alt list={others} title={t('Other ministries')} />}
      </>
    )
  } else if (page === 'events') {
    body = (
      <>
        <PageHead tone="teal" p={rowPic(1)} eyebrow={church.name} title={t('Events')}>
          {t('What is coming up at {short}.')}
        </PageHead>
        <Events list={listed} id="events" title={t('On the calendar')} />
        <Steps alt />
        <VisitBand />
      </>
    )
  } else if (page === 'sermons') {
    const series = Array.from(new Set(library.map((s) => s.series).filter(Boolean)))
    body = (
      <>
        <PageHead tone="dark" p={sermonPic} eyebrow={church.name} title={t('Sermons')}>
          {on.library ? t('Watch the latest message and search the library.') : t('Watch the latest messages.')}
        </PageHead>
        <Watch />
        <Clips />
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
      </>
    )
  } else if (page === 'new') {
    const kids = ministries[kidsIndex]
    body = (
      <>
        <PageHead
          p={rowPic(1)}
          eyebrow={`${t('Welcome to')} ${church.short}`}
          title={t('New here?')}
          btns={
            <a className="btn btn--hi" href={to('visit')}>
              {t('Plan your visit')}
            </a>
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
                <a className="btn btn--line btn--sm" href={to('visit')}>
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
              <a className="btn btn--acc" href={to(`ministry-${kids.id}`)}>
                {t('About')} {kids.name}
              </a>
            }
          >
            <p>{[kids.tagline, kids.meets].filter(Boolean).join('. ') || t('Kids’ ministry runs during every service for birth through 5th grade.')}</p>
          </Split>
        )}
        <Steps alt />
        <Areas />
        <section id="coming" className="dark visit">
          <div className="wrap visit__in">
            <div className="visit__tx">
              <p className="eyebrow">{t('Your first Sunday')}</p>
              <h2>{t('We’ll save you a seat.')}</h2>
            </div>
            <LanternVisitForm services={serviceOptions} />
          </div>
        </section>
      </>
    )
  } else if (page === 'visit') {
    body = (
      <>
        <PageHead tone="teal" p={rowPic(1)} eyebrow={t('Your first Sunday')} title={t('Plan a visit')}>
          {t('Pick a service. We will take it from there.')}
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
            <LanternVisitForm services={serviceOptions} />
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
        <Times />
        <Areas />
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
        <PageHead p={rowPic(10)} eyebrow={church.name} title={t('Give')} btns={give ? giveBtn('btn btn--hi', t('Give now')) : undefined}>
          {t('Every gift sets another place at the table in {town}.')}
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
            <a className="btn btn--acc" href={to('about')}>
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
    <div className="mo">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.mosaic} precedence="default" />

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
              <a className="btn btn--sm btn--line nv" href={to('visit')}>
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

      <footer className="m-foot">
        <div className="wrap">
          <div className="foot">
            <div>
              <a className="brand" href={base}>
                {logoDark ? <img className="flogo" src={logoDark} alt={church.name} loading="lazy" /> : <b>{church.name}</b>}
              </a>
              <p style={{ marginTop: 14, opacity: 0.85 }}>
                {info.street}
                <br />
                {info.cityLine}
                <br />
                <a href={info.phoneHref}>{info.phone}</a>
              </p>
            </div>
            <div>
              <h4>{t('Church')}</h4>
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
                {ministries.length > 0 && (
                  <li>
                    <a href={to('ministries')}>{t('Ministries')}</a>
                  </li>
                )}
                <li>
                  <a href={to('events')}>{t('Events')}</a>
                </li>
                {on.sundays && (
                  <li>
                    <a href="/serve">{t('Serve on a team')}</a>
                  </li>
                )}
                <li>
                  <a href={to('new')}>{t('New here?')}</a>
                </li>
              </ul>
            </div>
            <div>
              <h4>{t('Connect')}</h4>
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
                  <a href={to('give')}>{t('Give')}</a>
                </li>
                {x.socials.slice(0, 2).map(([name, url]) => (
                  <li key={name}>
                    <a href={url} target="_blank" rel="noopener">
                      {name}
                      {handle ? ` · ${handle}` : ''}
                    </a>
                  </li>
                ))}
                <li>
                  <a href="/links">{t('Link in bio')}</a>
                </li>
              </ul>
            </div>
          </div>
          <p className="fine">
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

      <LanternBehaviors services={serviceOptions} fullSermons={on.library} root=".mo" />
      <SummitBehaviors root=".mo" />
      <BloomBehaviors root=".mo" />
    </div>
  )
}
