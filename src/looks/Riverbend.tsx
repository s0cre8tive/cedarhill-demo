import { beliefsButton } from '../churches/beliefs'
import React from 'react'
import type { HomeData, Photo } from '@/lib/site'
import type { Look as LookDef } from './looks'
import type { LookExtras } from './extras'
import type { LookOn } from './Look'
import type { Lang, T } from '@/lib/lang'
import type { ChurchPhoto } from '@/churches/churches'
import type { LibrarySermon } from './summitData'
import type { SummitMore, SummitPage } from './Summit'
import { LOOK_FONTS } from './css'
import { LanternBehaviors, LanternVisitForm } from './LanternClient'
import { SummitBehaviors } from './SummitClient'
import { RiverbendNewsletter } from './RiverbendClient'
import './riverbend.css'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { HeroVideo } from './HeroVideo'
import { OwnStyle } from './OwnStyle'
import { FooterSocial } from '@/looks/FooterSocial'

/**
 * The Riverbend design, with its own layout: rounded panels on a soft page. A photo header with the
 * headline in its corner, a scrolling band, three long slanted photos with loose edges that shift like
 * water, colored panels for the sermon and ministries, a moving row of photos and a centered dark footer.
 *
 * Riverbend is a Growth design, so it has the same pages of its own as Summit (Sermons, Events, New here;
 * see look/[slug]/[page]). Pop-up sign-ups come from LanternClient.tsx and the sermon search from
 * SummitClient.tsx. Content comes from the church's identity (src/churches) and the back office.
 */
type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const pics = (list: Array<ChurchPhoto | Photo | null | undefined>) => list.map(pic).filter((p): p is Pic => Boolean(p))
const at = (p: Pic | null) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { month: o({ month: 'long' }), day: o({ day: 'numeric' }), weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }) }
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
  if (/outreach|serve|pantry|mission|care|neighbor|meal/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}
const PlayIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
)
/** Riverbend's button: a pill with a round arrow beside it. */
const pill = (label: React.ReactNode) => (
  <>
    <b>{label}</b>
    <i aria-hidden="true">→</i>
  </>
)

export function Riverbend({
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
  const heroes = pics(saved?.heroes.length ? saved.heroes : photos.heroes).slice(0, 4)
  const trio = pics(saved?.trio ?? photos.gallery.slice(0, 3)).slice(0, 3)
  const row = pics(saved?.row ?? [...photos.gallery, ...ministries.map((m) => m.photo)])
  const sermonPic = pic(saved?.sermon) ?? pic(photos.sermon)
  const findPic = pic(saved?.exterior) ?? pic(x.areaPhoto)
  const standIns = pics(saved?.library ?? [])
  const headPic: Record<Exclude<SummitPage, 'home'>, Pic | undefined> = { sermons: heroes[1] ?? heroes[0], events: heroes[2] ?? heroes[0], new: trio[0] ?? heroes[0] }

  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const when = sunday ? `${sunday.day ? t(`${sunday.day}s`) : t(sunday.name)} ${sunday.time}` : ''
  const lines = church.headline.map((l) => t(l))
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  // The scrolling band repeats the headline, one line solid and the next outlined.
  const bandWords = lines.map((l) => l.replace(/[.!]+$/, ''))
  // The About title ends in italics: its last three words, when it is long enough to split.
  const titleWords = t(church.about.title).split(' ')
  const titleSplit = titleWords.length >= 5 ? titleWords.length - 3 : titleWords.length

  const short = (x.library.length ? x.library : sermons).map((s) => ({ series: '', summary: '', ...s }))
  // The full library belongs to packages that include it. Without it, the Sermons page shows the latest few.
  const library: LibrarySermon[] = page === 'sermons' && on.library && more.sermons?.length ? more.sermons : short.slice(0, on.library ? 12 : 3)
  const latest = library[0]
  const watch = (s: { id: string }) => `${to('sermons')}?s=${s.id}#player`
  const thumb = (s: { video: string }, i: number): Pic | null => {
    const yt = ytId(s.video)
    return yt ? { url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '' } : (standIns[i % Math.max(standIns.length, 1)] ?? sermonPic)
  }

  const nav: Array<[SummitPage, string]> = [
    ['home', 'Home'],
    ['new', 'New here'],
    ['sermons', 'Sermons'],
    ['events', 'Events'],
  ]
  const steps: Array<[string, string, string, string]> = [
    ['', to('new'), t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['member', '/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const initials = (n: string) => n.replace(/^(Pastors?|Rev\.|Dr\.)\s+/, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')

  const eventCard = (e: { id: string; title: string; date: string; time: string; location: string; details: string; signUp: boolean }) => {
    const d = fmt(lang, e.date)
    return (
      <article className="card" key={e.id}>
        <div className="tile" aria-hidden="true">
          <b>{d.day}</b>
          <span>{d.month}</span>
        </div>
        <small>{[[d.weekday, e.time].filter(Boolean).join(', '), e.location].filter(Boolean).join(' · ')}</small>
        <h3>{e.title}</h3>
        <p>{e.details}</p>
        {e.signUp ? (
          <a className="btn btn--sm" href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
            {pill(t('Sign up'))}
          </a>
        ) : (
          <a className="btn btn--sm" href={`/events/${e.id}`}>
            {pill(t('Details'))}
          </a>
        )}
      </article>
    )
  }
  const newsletter = on.emailList && (
    <section className="panel white pad">
      <div className="in news">
        <div>
          <h2>
            {t('Sign up for')} <em>{t('our newsletter')}</em>
          </h2>
          <p className="lead">{t('One email a week: Sunday’s passage and what’s coming up.')}</p>
        </div>
        <RiverbendNewsletter />
      </div>
    </section>
  )
  const PageHead = ({ p, title, label, children }: { p: Exclude<SummitPage, 'home'>; title: string; label: string; children: React.ReactNode }) => (
    <div className="phead">
      {headPic[p] && <img src={headPic[p]!.url} alt="" style={at(headPic[p]!)} />}
      <h1>{title}</h1>
      <div>
        <b>{label}</b>
        {children}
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
        <PageHead p="sermons" title={t('Sermons')} label={t('Sermon library')}>
          <p>{on.library ? t('Every message, newest first. Search by title, speaker or passage.') : t('Watch the latest messages from {short}.')}</p>
          <a className="btn btn--light btn--sm" href={to('new')}>
            {pill(t('Plan a visit'))}
          </a>
        </PageHead>
        {playing ? (
          <>
            <section className="panel teal pad msg" id="player">
              <div className="in msg__g">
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
            <section className="panel white pad">
              <div className="in">
                <div className="head">
                  <h2>{full ? t('Previous sermons') : t('Latest sermons')}</h2>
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
                <div className="cards js-lib">
                  {library.map((s, i) => {
                    const p = thumb(s, i)
                    return (
                      <article className="card" key={s.id} data-series={s.series} data-q={`${s.title} ${s.series} ${s.preacher} ${s.scripture}`.toLowerCase()}>
                        <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                        <small>{[s.series, fmt(lang, s.date).long].filter(Boolean).join(' · ')}</small>
                        <h3>{s.title}</h3>
                        <p>
                          {s.scripture && <i>{s.scripture}</i>}
                          {s.scripture && s.preacher ? ' · ' : ''}
                          {s.preacher}
                        </p>
                        <a className="txt" href={watch(s)} aria-label={`${t('Watch')}: ${s.title}`} aria-current={s.id === playing.id ? 'true' : undefined}>
                          {s.id === playing.id ? t('Now playing') : t('Watch')} →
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
          <section className="open center">
            <p className="lead">{t('The first message will be posted here soon.')}</p>
          </section>
        )}
        {newsletter}
      </main>
    )
  } else if (page === 'events') {
    const all = more.events ?? events
    body = (
      <main>
        <PageHead p="events" title={t('Events')} label={t('Upcoming events')}>
          <p>{t('Come to one thing and meet a few people.')}</p>
          <a className="btn btn--light btn--sm" href={to('new')}>
            {pill(t('Plan a visit'))}
          </a>
        </PageHead>
        <section className="panel white pad">
          <div className="in">{all.length ? <div className="cards">{all.map(eventCard)}</div> : <p className="lead">{t('Nothing on the calendar this week. Check back soon.')}</p>}</div>
        </section>
      </main>
    )
  } else if (page === 'new') {
    body = (
      <main>
        <PageHead p="new" title={t('Plan your visit')} label={t('Your first Sunday')}>
          <p>
            {when}
            <br />
            {info.street}, {city}
          </p>
          <a className="btn btn--light btn--sm" href={info.mapLink} target="_blank" rel="noopener">
            {pill(t('Get directions'))}
          </a>
        </PageHead>
        <section className="open center">
          <p className="eyebrow">{t('New here?')}</p>
          <h2>{x.faqs.length ? t('Questions people ask before a first visit') : t('Your first Sunday')}</h2>
          <p className="lead">{t('Park anywhere in the front lot and look for the welcome team. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat.')}</p>
          {x.faqs.length > 0 && (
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
          )}
        </section>
        <section className="panel white pad" id="visit">
          <div className="in visit">
            <div>
              <h2>{t('We’ll save you a seat.')}</h2>
              <p className="lead">{t('Tell us you’re coming and someone will meet you at the door.')}</p>
              <p className="lead">
                <b>
                  {info.street}, {city}
                </b>
                <br />
                <a href={info.phoneHref}>{info.phone}</a>
              </p>
            </div>
            <LanternVisitForm services={serviceOptions} />
          </div>
        </section>
      </main>
    )
  } else {
    const shown = events.slice(0, 3)
    body = (
      <main>
        <Sections plan={data.plan}>
        <div className="first">
          <section className="hero" aria-label={t('Welcome')}>
            <div className="hero__bg js-slides" aria-hidden="true">
              {heroes.map((p, i) => (
                <img key={p.url} className={i === 0 ? 'on' : undefined} src={p.url} alt="" style={at(p)} />
              ))}
              {photos.heroVideo && <HeroVideo src={photos.heroVideo} />}
            </div>
            <div className="hero__tx">
              <h1>
                {lines.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </h1>
              {sunday && (
                <p>
                  {t('Join us this')} {sunday.day ? t(sunday.day) : t(sunday.name)} {t('at')} {sunday.time}
                </p>
              )}
              <a className="btn btn--peach" href={to('new')}>
                {pill(t('Plan your visit'))}
              </a>
            </div>
          </section>
          {church.band !== false && (
            <div className="band" aria-hidden="true">
              <span>{Array.from({ length: 8 }, (_, k) => bandWords.map((w, i) => (i % 2 ? <i key={`${k}-${i}`}>{w}</i> : <b key={`${k}-${i}`}>{w}</b>)))}</span>
            </div>
          )}
        </div>

        <section className="open" id="about">
          <div className="meet">
            <div>
              <h2>{sunday?.day ? t(`We’d love to meet you this ${sunday.day}.`) : t('We’d love to meet you.')}</h2>
              <dl>
                <dt>{t('Time & location')}</dt>
                <dd>
                  {when}
                  <br />
                  {info.street}, {city}
                </dd>
              </dl>
              <div className="btns">
                <a className="btn btn--sm" href={info.mapLink} target="_blank" rel="noopener">
                  {pill(t('Get directions'))}
                </a>
                <a className="txt" href={to('new')}>
                  {t('What to expect')}
                </a>
              </div>
            </div>
            {trio.length === 3 && (
              <div className="caps">
                {trio.map((p) => (
                  <div className="cap" key={p.url}>
                    <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {latest && (
          <section className="panel teal pad msg" id="message">
            <div className="in msg__g">
              <a className="player" href={watch(latest)} aria-label={`${t('Watch the latest message')}: ${latest.title}`}>
                {sermonPic && <img src={sermonPic.url} alt="" loading="lazy" style={at(sermonPic)} />}
                <span aria-hidden="true">
                  <PlayIcon />
                </span>
              </a>
              <div>
                <p className="eyebrow">
                  {t('Watch the latest message')} · {fmt(lang, latest.date).long}
                </p>
                {latest.scripture && <p className="passage">{latest.scripture}</p>}
                <h2>{latest.title}</h2>
                <p className="by">{[latest.preacher, latest.series].filter(Boolean).join(' · ')}</p>
                <div className="btns">
                  <a className="btn btn--light" href={to('sermons')}>
                    {pill(t('Watch more messages'))}
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="open invite center">
          <p className="eyebrow">{t('You are invited')}</p>
          <h2>
            {titleWords.slice(0, titleSplit).join(' ')}
            {titleSplit < titleWords.length && (
              <>
                {' '}
                <em>{titleWords.slice(titleSplit).join(' ')}</em>
              </>
            )}
          </h2>
          <p className="note">{t(church.lede)}</p>
          {church.about.paragraphs.slice(-1).map((p) => (
            <p className="note" key={p}>
              {t(p)}
            </p>
          ))}
          {leaders.length > 0 && (
            <div className="btns">
              <a className="btn" href="#pastors">
                {pill(t('Meet our pastors'))}
              </a>
            </div>
          )}
          {row.length >= 4 && (
            <div className="row">
              <div>
                {row.map((p, i) => (
                  <div className="ph" key={`a${i}`}>
                    <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />
                  </div>
                ))}
                {row.map((p, i) => (
                  <div className="ph" key={`b${i}`} aria-hidden="true">
                    <img src={p.url} alt="" loading="lazy" style={at(p)} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="panel white pad" id="coming-up">
          <div className="in">
            <div className="head">
              <div>
                <h2>{t('Upcoming events')}</h2>
                <p className="lead">{t('Come to one thing and meet a few people. Sign-ups take less than a minute.')}</p>
              </div>
            </div>
            {shown.length ? <div className="cards">{shown.map(eventCard)}</div> : <p className="lead">{t('Nothing on the calendar this week. Check back soon.')}</p>}
            <div className="btns more">
              <a className="btn" href={to('events')}>
                {pill(t('See more events'))}
              </a>
            </div>
          </div>
        </section>

        {ministries.length > 0 && (
          <section className="panel teal pad" id="ministries">
            <div className="in">
              <div className="head">
                <div>
                  <h2>{t('Find your people')}</h2>
                  <p className="lead">{t('Every age and stage has a place to plug in. Pick one and a leader will reach out this week.')}</p>
                </div>
              </div>
              <div className="cards">
                {ministries.map((m) => {
                  const a = ministryAction(m.name)
                  return (
                    <article className="card" key={m.id}>
                      {m.photo && (
                        <div className="ph">
                          <img src={m.photo.url} alt={m.photo.alt} loading="lazy" />
                        </div>
                      )}
                      <h3>{t(m.name)}</h3>
                      {m.meets && <small>{m.meets}</small>}
                      <p>{m.tagline}</p>
                      <button className="btn btn--light btn--sm" type="button" data-pop={a.kind} data-what={m.name}>
                        {pill(t(a.label))}
                      </button>
                    </article>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        <section className="panel white pad" id="steps">
          <div className="in">
            <div className="head">
              <div>
                <h2>{t('Take a next step')}</h2>
                <p className="lead">{t('Each takes about two minutes, and a real person reads every one.')}</p>
              </div>
            </div>
            <div className="steps">
              {steps.map(([kind, href, title, text], i) => (
                <a key={href} href={href} data-pop={kind || undefined}>
                  <span className="n">{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <span className="txt">{t('Start')} →</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {leaders.length > 0 && (
          <section className="open center" id="pastors">
            <p className="eyebrow">{t('Our pastors')}</p>
            <h2>{t('Say hi after service')}</h2>
            <p className="lead">{t('They’ll probably remember your name by week two.')}</p>
            <div className="team" data-n={Math.min(leaders.length, 3)}>
              {leaders.map((l, i) => {
                const pos = sample ? church.pastors[i]?.photo?.at : undefined
                return (
                  <article key={l.id}>
                    <div className="ph">{l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={pos ? { objectPosition: pos } : undefined} /> : <span aria-hidden="true">{initials(l.name)}</span>}</div>
                    <h3>{l.name}</h3>
                    <em>{t(l.title)}</em>
                    <p>{t(l.bio)}</p>
                  </article>
                )
              })}
            </div>
            {beliefsButton(church, leaders) && (
              <p className="bf-more" style={{ margin: 0, paddingTop: 44, textAlign: 'center' }}>
                <a className="btn" href="/beliefs">
                  {t(beliefsButton(church, leaders)!)}
                </a>
              </p>
            )}
          </section>
        )}

        {x.stories.length > 0 && (
          <section className="panel peach pad">
            <div className="in">
              <div className="head">
                <h2>{t('Stories from the family')}</h2>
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

        {x.articles.length > 0 && (
          <section className="panel white pad" id="journal">
            <div className="in">
              <div className="head">
                <div>
                  <h2>{t('From the journal')}</h2>
                  <p className="lead">{t('Short reads from our pastors on the questions people ask most.')}</p>
                </div>
              </div>
              <div className="cards">
                {x.articles.map((a) => (
                  <article className="card" key={a.id}>
                    <div className="ph">
                      <img src={a.image.url} alt={a.image.alt} loading="lazy" />
                    </div>
                    <small>{[`${a.minutes} ${t('min read')}`, a.author].filter(Boolean).join(' · ')}</small>
                    <h3>{a.title}</h3>
                    <p>{a.summary}</p>
                    <a className="txt" href={`/articles/${a.id}`} aria-label={`${t('Read')}: ${a.title}`}>
                      {t('Read')} →
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="panel ink find" id="find">
          <div className="find__g">
            <div className="pad">
              <p className="eyebrow">{t('Find us')}</p>
              <h2>
                {t('A church near you in')} {city}
              </h2>
              {x.areas.length > 0 ? (
                <>
                  <p className="lead">{t('People drive in from all over the area. If you are looking for a church near any of these neighborhoods, we are 15 minutes or less away.')}</p>
                  <ul>
                    {x.areas.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="lead addr">
                  {info.street}, {info.cityLine}
                </p>
              )}
              <div className="btns">
                <a className="btn btn--peach" href={to('new')}>
                  {pill(t('Plan your visit'))}
                </a>
                <a className="txt" href={info.mapLink} target="_blank" rel="noopener">
                  {t('Get directions')}
                </a>
              </div>
            </div>
            <div className="ph">{findPic && <img src={findPic.url} alt={findPic.alt} loading="lazy" style={at(findPic)} />}</div>
          </div>
        </section>
        {newsletter}
        </Sections>
      </main>
    )
  }

  return (
    <div className="rb">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.riverbend} precedence="default" />

      {announcement && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}
      <header className="nav">
        <div className="nav__in">
          <a className="nav__logo" href={base} aria-label={`${church.name} ${t('home')}`}>
            {church.logo.onLight ? <img src={church.logo.onLight} alt={church.name} /> : <span>{church.short}</span>}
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
            {on.spanish && (
              <a href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
                {lang === 'es' ? 'English' : 'Español'}
              </a>
            )}
          </nav>
          <a className="pill" href={to('new')}>
            {t('Plan a visit')}
          </a>
          <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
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
          {on.spanish && (
            <a href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
              {lang === 'es' ? 'English' : 'Español'}
            </a>
          )}
        </nav>
      </header>

      {body}

      <footer className="panel ink">
        <a className="flogo" href={base}>
          {church.logo.onDark ? <img src={church.logo.onDark} alt={church.name} loading="lazy" /> : church.name}
        </a>
        <div className="contact">
          <div>
            <p>
              {info.street}, {city}
            </p>
            <a className="txt" href={info.mapLink} target="_blank" rel="noopener">
              {t('Find us')}
            </a>
          </div>
          <div>
            <p>{info.email}</p>
            {info.email && (
              <a className="txt" href={`mailto:${info.email}`}>
                {t('Say hello')}
              </a>
            )}
          </div>
          <div>
            <p>{info.phone}</p>
            <a className="txt" href={to('new')}>
              {t('Plan a visit')}
            </a>
          </div>
        </div>
        <nav className="links" aria-label={t('Footer')}>
          <a href={base}>{t('Home')}</a>
          <a href={to('sermons')}>{t('Sermons')}</a>
          <a href={to('events')}>{t('Events')}</a>
          <a href={to('new')}>{t('New here')}</a>
          <a href="/member">{t('Become a member')}</a>
          <a href="/prayer">{t('Prayer request')}</a>
          {on.guestCare && <a href="/connect">{t('Connect card')}</a>}
          {on.sundays && <a href="/serve">{t('Serve on a team')}</a>}
          {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
          {info.givingLink && <a href={info.givingLink}>{t('Give online')}</a>}
          <a href="/admin">{t('Staff sign-in')}</a>
        </nav>
        {demo && (
          <small>
            {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional.')} <a href="/admin">{t('Try the staff dashboard')}</a>
          </small>
        )}
      <FooterSocial />
</footer>

      <LanternBehaviors services={serviceOptions} fullSermons={false} root=".rb" />
      <SummitBehaviors root=".rb" />
    </div>
  )
}
