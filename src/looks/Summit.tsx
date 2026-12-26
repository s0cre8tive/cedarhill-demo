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
import './summit.css'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { HeroVideo } from './HeroVideo'
import { OwnStyle } from './OwnStyle'
import { FooterSocial } from '@/looks/FooterSocial'

/**
 * The Summit design, with its own layout: a climb. Slanted edges between sections, numbered sections, a
 * header that fills the window with full-room worship photos and big numbers on a blue strip.
 *
 * Summit is a Growth design, so Sermons, Events and New here are their own pages (see SUMMIT_PAGES and
 * look/[slug]/[page]). Quick sign-ups still open in a pop-up; those come from LanternClient.tsx, and every
 * pop-up button is also a normal link to the full page. Content comes from the church's identity
 * (src/churches) and the back office.
 */
export const SUMMIT_PAGES = ['sermons', 'events', 'new'] as const
export type SummitPage = 'home' | (typeof SUMMIT_PAGES)[number]
export type SummitMore = { sermons?: LibrarySermon[]; events?: ListedEvent[]; pick?: string }

type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const at = (p: Pic | null) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { month: o({ month: 'short' }), day: o({ day: 'numeric' }), weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }) }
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
  if (/outreach|serve|pantry|mission|care|neighbor/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}
const Arrow = () => (
  <span className="arrow" aria-hidden="true">
    →
  </span>
)
const PlayIcon = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
)

export function Summit({
  look,
  data,
  on,
  extras: x,
  t,
  lang,
  page = 'home',
  shared,
  more = {},
  custom,
}: {
  look: LookDef
  data: HomeData
  on: LookOn
  extras: LookExtras
  t: T
  lang: Lang
  page?: SummitPage
  /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */
  shared?: React.ReactNode
  more?: SummitMore
  /** A page the church added: drawn with this design's menu and footer. */
  custom?: OwnPageParts
}) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  const base = `/look/${look.slug}`
  const to = (p: SummitPage) => (p === 'home' ? base : `${base}/${p}`)
  // On the demo, a sample church shows the photos saved with it. A church's own site shows what staff uploaded.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const heroes = (saved?.heroes.length ? saved.heroes : photos.heroes).map(pic).filter((p): p is Pic => Boolean(p)).slice(0, 4)
  const aboutPic = pic(saved?.about) ?? pic(photos.gallery[0])
  const insetPic = pic(saved?.aboutInset) ?? pic(photos.gallery[1])
  const sermonPic = pic(saved?.sermon) ?? pic(photos.sermon)
  const findPic = pic(saved?.exterior) ?? pic(x.areaPhoto)
  const standIns = (saved?.library ?? []).map(pic).filter((p): p is Pic => Boolean(p))

  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const lines = church.headline.map((l) => t(l))
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const stats = (sample && church.stats?.length ? church.stats : [
    { n: info.services.length, label: 'Weekly gatherings' },
    { n: ministries.length, label: 'Ministries' },
    { n: events.length, label: 'Events coming up' },
  ]).slice(0, 3)

  const short = (x.library.length ? x.library : sermons).map((s) => ({ series: '', summary: '', ...s }))
  // The full library belongs to packages that include it. Without it, the Sermons page shows the latest few.
  const library: LibrarySermon[] = page === 'sermons' && on.library && more.sermons?.length ? more.sermons : short.slice(0, on.library ? 12 : 3)
  const latest = library[0]
  const by = (s: { preacher: string; scripture: string }) => [s.preacher, s.scripture].filter(Boolean).join(' · ')
  const watch = (s: { id: string }) => `${to('sermons')}?s=${s.id}#player`
  const thumb = (s: { video: string }, i: number): Pic | null => {
    const yt = ytId(s.video)
    return yt ? { url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '' } : (standIns[i % Math.max(standIns.length, 1)] ?? sermonPic)
  }

  const nav: Array<[SummitPage, string]> = [
    ['home', 'Home'],
    ['sermons', 'Sermons'],
    ['events', 'Events'],
    ['new', 'New here'],
  ]
  const steps: Array<[string, string, string, string]> = [
    ['', to('new'), t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['member', '/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const initials = (n: string) => n.replace(/^(Pastors?|Rev\.|Dr\.)\s+/, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')
  const band = [t('Find a seat'), t('Find your people'), t('Take your next step')]
  const bandText = `${Array.from({ length: 4 }, () => band.join(' ▲ ')).join(' ▲ ')} ▲ `

  // Sections number themselves in the order they appear on the page, so a hidden section never leaves a gap
  // and a church that rearranges its sections (Edit this page) still counts 01, 02, 03 from the top.
  // The number is handed out when a section is drawn, not when it is written here; `n` is only the section's name.
  const given = new Map<string, string>()
  const numFor = (id: string) => given.get(id) ?? given.set(id, String(given.size + 1).padStart(2, '0')).get(id)!
  const Num = ({ id }: { id: string }) => <>{numFor(id)}</>
  const Kick = ({ n, children }: { n?: string; children: React.ReactNode }) => (
    <p className="kick">
      {n && (
        <b>
          <Num id={n} />
        </b>
      )}
      {children}
    </p>
  )
  const eventAction = (e: { id: string; title: string; signUp: boolean }, small?: boolean) =>
    e.signUp ? (
      <a className={`btn${small ? ' btn--sm' : ''}`} href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
        {t('Sign up')}
      </a>
    ) : (
      <a className={`btn btn--ink${small ? ' btn--sm' : ''}`} href={`/events/${e.id}`}>
        {t('Details')}
      </a>
    )
  const eventWhen = (e: { date: string; time: string; location: string }) => [[fmt(lang, e.date).weekday, e.time].filter(Boolean).join(', '), e.location].filter(Boolean).join(' · ')

  const PageHead = ({ label, title, text }: { label: string; title: string; text: string }) => (
    <div className="phead">
      <div className="wrap">
        <Kick>{label}</Kick>
        <h1>{title}</h1>
        <p>{text}</p>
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
        <PageHead
          label={t('Sermons')}
          title={t('Sermon library')}
          text={on.library ? t('Every message, newest first. Search by title, speaker or passage.') : t('Watch the latest messages from {short}.')}
        />
        <section className="top">
          <div className="wrap">
            {playing ? (
              <>
                <div className="lib__top" id="player">
                  <div className="screen">
                    {src ? (
                      <iframe src={src} title={playing.title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                    ) : (
                      <>
                        {sermonPic && <img src={sermonPic.url} alt="" style={at(sermonPic)} />}
                        {playing.video && (
                          <a href={playing.video} target="_blank" rel="noopener" aria-label={`${t('Watch the message')}: ${playing.title}`}>
                            <PlayIcon size={32} />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                  <div>
                    <Kick>{[playing === latest ? t('Latest sermon') : t('Now playing'), playing.series, fmt(lang, playing.date).long].filter(Boolean).join(' · ')}</Kick>
                    <h2>{playing.title}</h2>
                    <p className="by">{by(playing)}</p>
                    {playing.summary && <p className="sum">{playing.summary}</p>}
                    <div className="btns">
                      <a className="btn" href={to('new')}>
                        {t('Plan a visit')}
                      </a>
                    </div>
                  </div>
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
                <div className="lib js-lib">
                  {library.map((s, i) => {
                    const p = thumb(s, i)
                    return (
                      <article key={s.id} data-series={s.series} data-q={`${s.title} ${s.series} ${s.preacher} ${s.scripture}`.toLowerCase()}>
                        <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                        <div className="tx">
                          <small>{[s.series, fmt(lang, s.date).long].filter(Boolean).join(' · ')}</small>
                          <h3>{s.title}</h3>
                          <p>{by(s)}</p>
                          <a className="go" href={watch(s)} aria-label={`${t('Watch')}: ${s.title}`} aria-current={s.id === playing.id ? 'true' : undefined}>
                            {s.id === playing.id ? t('Now playing') : t('Watch')} <Arrow />
                          </a>
                        </div>
                      </article>
                    )
                  })}
                </div>
                <p className="lib__none js-lib-none" hidden>
                  {t('No sermons match that search.')}
                </p>
              </>
            ) : (
              <p className="none">{t('The first message will be posted here soon.')}</p>
            )}
          </div>
        </section>
      </main>
    )
  } else if (page === 'events') {
    const all = more.events ?? events
    body = (
      <main>
        <PageHead label={t('Events')} title={t('On the calendar')} text={t('Come to one thing and meet a few people. Sign-ups take less than a minute.')} />
        <section className="top">
          <div className="wrap evl">
            {all.length ? (
              <ul>
                {all.map((e) => {
                  const d = fmt(lang, e.date)
                  return (
                    <li key={e.id}>
                      <div className="date">
                        {d.day}
                        <small>{d.month}</small>
                      </div>
                      <div>
                        <em>{eventWhen(e)}</em>
                        <h3>{e.title}</h3>
                        <p>{e.details}</p>
                      </div>
                      {eventAction(e)}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="none">{t('Nothing on the calendar this week. Check back soon.')}</p>
            )}
          </div>
        </section>
      </main>
    )
  } else if (page === 'new') {
    body = (
      <main>
        <PageHead
          label={t('New here')}
          title={t('Your first Sunday')}
          text={t('Park anywhere in the front lot and look for the welcome team. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat. Services last about 75 minutes.')}
        />
        <section className="top">
          <div className="wrap new__g">
            <div className="faq">
              {x.faqs.length > 0 ? (
                <>
                  <Kick>{t('Questions people ask before a first visit')}</Kick>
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
                <Kick>{t('When and where')}</Kick>
              )}
              <ul className="when">
                {info.services.map((s) => (
                  <li key={s.name + s.time}>
                    <b>{s.day ? t(`${s.day}s`) : t(s.name)}</b>
                    <span>
                      {s.time}
                      {s.day ? ` · ${t(s.name)}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="where">
                <b>
                  {info.street}, {city}
                </b>
                <br />
                <a href={info.phoneHref}>{info.phone}</a>
                {info.email && (
                  <>
                    {' · '}
                    <a href={`mailto:${info.email}`}>{info.email}</a>
                  </>
                )}
                <br />
                <a href={info.mapLink} target="_blank" rel="noopener">
                  {t('Get directions')}
                </a>
              </p>
            </div>
            <div className="seat" id="visit">
              <h2>{t('We’ll save you a seat.')}</h2>
              <p>
                {[`${info.street}, ${city}`, info.phone].filter(Boolean).join(' · ')}
              </p>
              <LanternVisitForm services={serviceOptions} />
            </div>
          </div>
        </section>
      </main>
    )
  } else {
    const aboutN = { hero: 'hero', about: 'about' }
    const shown = events.slice(0, 3)
    const older = library.slice(1, 3)
    body = (
      <main>
        <Sections plan={data.plan}>
        <section className="hero" id="top" aria-label={t('Welcome')}>
          <div className="hero__bg js-slides" aria-hidden="true">
            {heroes.map((p, i) => (
              <img key={p.url} className={i === 0 ? 'on' : undefined} src={p.url} alt="" style={at(p)} />
            ))}
            {photos.heroVideo && <HeroVideo src={photos.heroVideo} />}
          </div>
          <div className="hero__in">
            <Kick n={aboutN.hero}>
              {sample && church.kicker ? t(church.kicker) : sunday ? `${sunday.day ? t(`${sunday.day}s`) : t(sunday.name)} ${t('at')} ${sunday.time}` : t('Welcome')} · {city}
            </Kick>
            <h1>
              {lines.map((l) => (
                // A long line (a church's name standing in for a headline) is allowed to wrap; short lines stay whole.
                <span key={l} style={l.length > 16 ? { whiteSpace: 'normal' } : undefined}>
                  {l}
                </span>
              ))}
            </h1>
            <p className="lede">{t(church.lede)}</p>
            <div className="btns">
              <a className="btn" href={to('new')}>
                {t('Plan your visit')} <Arrow />
              </a>
              <a className="btn btn--ghost" href={latest ? watch(latest) : to('sermons')}>
                {t('Watch the message')}
              </a>
            </div>
          </div>
          <div className="stats">
            {stats.map((s) => (
              <div key={s.label}>
                <b data-count={s.n}>{s.n}</b>
                <span>{t(s.label)}</span>
              </div>
            ))}
            <div className="when">
              <span>
                {sunday?.day ? t(`${sunday.day}s`) : t('Sundays')} · {info.street}
              </span>
              <b>{sunday?.time}</b>
            </div>
          </div>
        </section>

        <section id="about">
          <div className="wrap about__g">
            <div className="about__tx">
              <Kick n={aboutN.about}>{t('About {short}')}</Kick>
              <h2>{t(church.about.title)}</h2>
              {church.about.paragraphs.map((p) => (
                <p key={p}>{t(p)}</p>
              ))}
              <div className="btns">
                {leaders.length > 0 && (
                  <a className="btn btn--ink" href="#pastors">
                    {t('Meet our pastors')}
                  </a>
                )}
                <a className="btn btn--ghost" href={to('new')}>
                  {t('New here?')}
                </a>
              </div>
            </div>
            <div className="about__ph">
              <div className="ph a">{aboutPic && <img src={aboutPic.url} alt={aboutPic.alt} loading="lazy" style={at(aboutPic)} />}</div>
              <div className="ph b">{insetPic && <img src={insetPic.url} alt={insetPic.alt} loading="lazy" style={at(insetPic)} />}</div>
              <i aria-hidden="true">
                <Num id={aboutN.about} />
              </i>
            </div>
          </div>
        </section>
        {/* With the band switched off, the slanted edge into the next section stays, so the page keeps its angle. */}
        <div className={church.band === false ? 'tickwrap tickwrap--still' : 'tickwrap'}>
          {church.band !== false && (
            <div className="ticker" aria-hidden="true">
              <span>{bandText}</span>
            </div>
          )}
        </div>

        {latest && (
          <section className="dark msg" id="message">
            <div className="wrap msg__g">
              <a className="player" href={watch(latest)} aria-label={`${t('Watch the latest message')}: ${latest.title}`}>
                {sermonPic && <img src={sermonPic.url} alt="" loading="lazy" style={at(sermonPic)} />}
                <span aria-hidden="true">
                  <PlayIcon />
                </span>
              </a>
              <div>
                <Kick n="s1">
                  {t('Latest sermon')} · {fmt(lang, latest.date).long}
                </Kick>
                <h2>{latest.title}</h2>
                <p className="by">{by(latest)}</p>
                {older.length > 0 && (
                  <ul>
                    {older.map((s) => (
                      <li key={s.id}>
                        <a href={watch(s)}>{s.title}</a>
                        <span>{fmt(lang, s.date).long}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="btns">
                  <a className="btn" href={watch(latest)}>
                    {t('Watch the message')}
                  </a>
                  <a className="btn btn--ghost" href={to('sermons')}>
                    {t('Sermon library')} <Arrow />
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        {ministries.length > 0 && (
          <section className="min" id="ministries">
            <div className="wrap">
              <div className="head">
                <div>
                  <Kick n="s2">{t('Ministries')}</Kick>
                  <h2>{t('Find your people')}</h2>
                </div>
                <p>{t('Every age and stage has a place to plug in. Pick one and a leader will reach out this week.')}</p>
              </div>
              <div className="min__g">
                <ul className="js-min">
                  {ministries.map((m, i) => {
                    const a = ministryAction(m.name)
                    return (
                      <li key={m.id} className={i === 0 ? 'on' : undefined}>
                        <button className="row" type="button" data-pop={a.kind} data-what={m.name}>
                          <span className="n">{String(i + 1).padStart(2, '0')}</span>
                          <span>
                            <strong className="h3">{t(m.name)}</strong>
                            <small>{[m.tagline, m.meets].filter(Boolean).join(' · ')}</small>
                          </span>
                          <span className="go">
                            {t(a.label)} <Arrow />
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
                <div className="ph min__ph js-min-ph" aria-hidden="true">
                  {ministries.map((m, i) => (m.photo ? <img key={m.id} className={i === 0 ? 'on' : undefined} src={m.photo.url} alt="" loading={i === 0 ? undefined : 'lazy'} /> : <span key={m.id} />))}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="tint ev" id="coming-up">
          <div className="wrap">
            <div className="head">
              <div>
                <Kick n="s3">{t('Coming up')}</Kick>
                <h2>{t('On the calendar')}</h2>
              </div>
              <a className="btn btn--ink" href={to('events')}>
                {t('All events')} <Arrow />
              </a>
            </div>
            {shown.length ? (
              <div className="ev__g" data-n={shown.length}>
                {shown.map((e) => {
                  const d = fmt(lang, e.date)
                  return (
                    <article key={e.id}>
                      <div className="date">
                        {d.day}
                        <small>{d.month}</small>
                      </div>
                      <em>{eventWhen(e)}</em>
                      <h3>{e.title}</h3>
                      <p>{e.details}</p>
                      {eventAction(e, true)}
                    </article>
                  )
                })}
              </div>
            ) : (
              <p className="none">{t('Nothing on the calendar this week. Check back soon.')}</p>
            )}
          </div>
        </section>

        <section className="steps" id="steps">
          <div className="wrap">
            <div className="head">
              <div>
                <Kick n="s4">{t('Next steps')}</Kick>
                <h2>{t('Take a next step')}</h2>
              </div>
              <p>{t('Each takes about two minutes, and a real person reads every one.')}</p>
            </div>
            <div className="steps__g">
              {steps.map(([kind, href, title, text], i) => (
                <a key={href} href={href} data-pop={kind || undefined}>
                  <span className="n">{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <span className="go">
                    {t('Start')} <Arrow />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {x.stories.length > 0 && (
          <section className="dark stories">
            <div className="wrap">
              <div className="head">
                <div>
                  <Kick n="s5">{t('Stories')}</Kick>
                  <h2>{t('Stories from the family')}</h2>
                </div>
              </div>
              <div className="stories__g">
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
          <section className="pastors" id="pastors">
            <div className="wrap">
              <div className="head">
                <div>
                  <Kick n="s6">{t('Our pastors')}</Kick>
                  <h2>{t('Say hi after service')}</h2>
                </div>
                <p>{t('They’ll probably remember your name by week two.')}</p>
              </div>
              <div className="pastors__g" data-n={Math.min(leaders.length, 3)}>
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
                <p className="bf-more" style={{ margin: 0, paddingTop: 44, textAlign: 'left' }}>
                  <a className="btn btn--ink" href="/beliefs">
                    {t(beliefsButton(church, leaders)!)}
                  </a>
                </p>
              )}
            </div>
          </section>
        )}

        {x.articles.length > 0 && (
          <section className="tint journal">
            <div className="wrap">
              <div className="head">
                <div>
                  <Kick n="s7">{t('Journal')}</Kick>
                  <h2>{t('From the journal')}</h2>
                </div>
                <p>{t('Short reads from our pastors on the questions people ask most.')}</p>
              </div>
              <div className="journal__g">
                {x.articles.map((a) => (
                  <article key={a.id}>
                    <div className="ph">
                      <img src={a.image.url} alt={a.image.alt} loading="lazy" />
                    </div>
                    <small>{[`${a.minutes} ${t('min read')}`, a.author].filter(Boolean).join(' · ')}</small>
                    <h3>{a.title}</h3>
                    <p>{a.summary}</p>
                    <a href={`/articles/${a.id}`} aria-label={`${t('Read')}: ${a.title}`}>
                      {t('Read')} <Arrow />
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="dark find" id="find">
          <div className="find__g">
            <div className="find__tx">
              <Kick n="s8">{t('Find us')}</Kick>
              <h2>
                {t('A church near you in')} {city}
              </h2>
              {x.areas.length > 0 ? (
                <>
                  <p>{t('People drive in from all over the area. If you are looking for a church near any of these neighborhoods, we are 15 minutes or less away.')}</p>
                  <ul>
                    {x.areas.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="addr">
                  {info.street}, {info.cityLine}
                </p>
              )}
              <div className="btns">
                <a className="btn" href={to('new')}>
                  {t('Plan your visit')} <Arrow />
                </a>
                <a className="btn btn--ghost" href={info.mapLink} target="_blank" rel="noopener">
                  {t('Get directions')}
                </a>
              </div>
            </div>
            <div className="ph">{findPic && <img src={findPic.url} alt={findPic.alt} loading="lazy" style={at(findPic)} />}</div>
          </div>
        </section>
        </Sections>
      </main>
    )
  }

  return (
    <div className="sm">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.summit} precedence="default" />

      {announcement && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}
      <header className="nav">
        <div className="nav__in">
          <a className="nav__logo" href={base} aria-label={`${church.name} ${t('home')}`}>
            {church.logo.onDark ? <img src={church.logo.onDark} alt={church.name} /> : <span>{church.short}</span>}
          </a>
          <nav aria-label={t('Primary')}>
            {nav.map(([p, l]) => (
              <a key={p} href={to(p)} aria-current={!custom && p === page ? 'page' : undefined}>
                {t(l)}
              </a>
            ))}
            {data.pages.map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                {p.title}
              </a>
            ))}
          </nav>
          {on.spanish && (
            <a className="langsw" href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
              {lang === 'es' ? 'English' : 'Español'}
            </a>
          )}
          <a className="btn btn--sm give" href={to('new')}>
            {t('Plan a visit')}
          </a>
          <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
        <nav className="mobile" aria-label={t('Mobile')}>
          {nav.map(([p, l]) => (
            <a key={p} href={to(p)} aria-current={!custom && p === page ? 'page' : undefined}>
              {t(l)}
            </a>
          ))}
          {data.pages.map((p) => (
            <a key={p.slug} href={`/${p.slug}`}>
              {p.title}
            </a>
          ))}
          <a href={to('new')}>{t('Plan a visit')}</a>
        </nav>
      </header>

      {body}

      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              <a className="flogo" href={base}>
                {church.logo.onDark ? <img src={church.logo.onDark} alt={church.name} loading="lazy" /> : church.name}
              </a>
              <p>
                {info.street} · {info.cityLine}
                <br />
                {[info.phone, info.email].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div>
              <h4>{t('Church')}</h4>
              <a href={base}>{t('Home')}</a>
              <a href={to('sermons')}>{t('Sermons')}</a>
              <a href={to('events')}>{t('Events')}</a>
              {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
              <a href="/admin">{t('Staff sign-in')}</a>
            </div>
            <div>
              <h4>{t('Get involved')}</h4>
              <a href={to('new')}>{t('New here')}</a>
              <a href={`${base}#ministries`}>{t('Ministries')}</a>
              <a href={`${base}#steps`}>{t('Next steps')}</a>
              {on.sundays && <a href="/serve">{t('Serve on a team')}</a>}
              <a href="/member">{t('Become a member')}</a>
            </div>
            <div>
              <h4>{t('Connect')}</h4>
              <a href={to('new')}>{t('Plan a visit')}</a>
              {on.guestCare && <a href="/connect">{t('Connect card')}</a>}
              <a href="/prayer">{t('Prayer request')}</a>
              {info.givingLink && <a href={info.givingLink}>{t('Give online')}</a>}
            </div>
          </div>
          {demo && (
            <small>
              {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional.')} <a href="/admin">{t('Try the staff dashboard')}</a>
            </small>
          )}
        </div>
      <FooterSocial />
</footer>

      <LanternBehaviors services={serviceOptions} fullSermons={false} root=".sm" />
      <SummitBehaviors />
    </div>
  )
}
