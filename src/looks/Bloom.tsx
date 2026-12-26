import { beliefsButton } from '../churches/beliefs'
import React from 'react'
import type { HeaderMedia, HomeData, Photo } from '@/lib/site'
import type { Look as LookDef } from './looks'
import type { LookExtras } from './extras'
import type { LookOn } from './Look'
import type { Lang, T } from '@/lib/lang'
import type { ChurchPhoto } from '@/churches/churches'
import type { LibrarySermon } from './summitData'
import type { SummitMore } from './Summit'
import { LOOK_FONTS } from './css'
import { LanternBehaviors, LanternVisitForm } from './LanternClient'
import { SummitBehaviors } from './SummitClient'
import { DaybreakNewsletter } from './DaybreakClient'
import { BloomBehaviors, BloomPrayerForm } from './BloomClient'
import { OwnStyle } from './OwnStyle'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { FooterSocial } from '@/looks/FooterSocial'
import { srcSet } from '@/lib/srcset'
import './bloom.css'

/**
 * The Bloom design, with its own layout: cobalt, pink and yellow on cream, with the heavy rounded
 * lettering of the Bloom logo. A full-window header that plays the church's photos or short video
 * clips one after another (staff upload them to "Homepage header" in Photos), a countdown to the next
 * service, numbered cards for the week, a sideways row of events, sermon clips, a social feed, and
 * photo tiles in the footer.
 *
 * Bloom is an Embark (Social) design, so it is multi-page: Sermons, Events, New here, Ministries,
 * Next steps, Prayer request and Give; see look/[slug]/[page]. The Give page takes no card details:
 * its buttons open the giving link the church saved in the dashboard. Pop-up sign-ups come from
 * LanternClient.tsx and the sermon search from SummitClient.tsx.
 */
export const BLOOM_PAGES = ['sermons', 'events', 'new', 'ministries', 'steps', 'prayer', 'give'] as const
export type BloomPage = 'home' | (typeof BLOOM_PAGES)[number]

type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const pics = (list: Array<ChurchPhoto | Photo | null | undefined>) => list.map(pic).filter((p): p is Pic => Boolean(p))
const at = (p: Pic | null | undefined) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { long: o({ month: 'long', day: 'numeric' }), day: o({ day: 'numeric' }), mon: o({ month: 'short' }), week: o({ weekday: 'long' }) }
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
  if (/kid|child|youth|student|nursery|little|teen|seedling|wildflower/i.test(name)) return { kind: 'kids', label: 'Sign up' }
  if (/team/i.test(name)) return { kind: 'ministry', label: 'Join the team' }
  if (/outreach|serve|pantry|mission|care|neighbor|meal|breakfast|gives/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** "9:30 & 11:30 AM" → "9:30" on a 24-hour clock, for the countdown. */
const firstTime = (time: string) => {
  const m = time.match(/(\d{1,2})(?::(\d{2}))?/)
  if (!m) return ''
  const pm = /pm/i.test(time) && !/am/i.test(time)
  const h = (Number(m[1]) % 12) + (pm ? 12 : 0)
  return `${h}:${m[2] ?? '00'}`
}
const PlayIcon = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
)
const SocialIcon = ({ name }: { name: string }) =>
  name === 'Instagram' ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  ) : name === 'YouTube' ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" />
    </svg>
  ) : name === 'TikTok' ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2 4.2 4.5 4.5" />
    </svg>
  ) : null

export function Bloom({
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
  /** A page the church added: drawn with this design's menu and footer. */
  custom?: OwnPageParts
  look: LookDef
  data: HomeData
  on: LookOn
  extras: LookExtras
  t: T
  lang: Lang
  page?: BloomPage
  /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */
  shared?: React.ReactNode
  more?: SummitMore
}) {
  const { church, demo, info, events, sermons, leaders, ministries, photos } = data
  const base = `/look/${look.slug}`
  const to = (p: BloomPage) => (p === 'home' ? base : `${base}/${p}`)
  /** A section of the home page, from any page. */
  const home = (id: string) => (page === 'home' ? `#${id}` : `${base}#${id}`)
  // On the demo, a sample church shows the photos saved with it. A church's own site shows what staff uploaded.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const heroes = pics(saved?.heroes.length ? saved.heroes : photos.heroes).slice(0, 4)
  // The header reel: photos and short clips that play one after another. A sample church shows what is
  // saved with it. A church's own site plays what staff uploaded to "Homepage header" in Photos (photos
  // or clips), and falls back to its header photos.
  const reel: Array<HeaderMedia & { at?: string }> = saved?.clips?.length
    ? saved.clips.map((url) => ({ kind: 'video', url, alt: '' }))
    : !sample && photos.heroMedia.length
      ? photos.heroMedia
      : heroes.map((p) => ({ kind: 'image', url: p.url, alt: '', at: p.at }))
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
  const postPics = pics(saved?.social ?? [])
  const coverPics = pics(saved?.covers ?? [])
  const aboutPic = pic(saved?.about) ?? rowPic(0)
  const insetPic = pic(saved?.aboutInset) ?? rowPic(1)
  // Until each sample church has its own ministries (stage 2), the sample's saved photos stand in. Each
  // ministry gets the photo that fits its name, and no photo is used twice.
  const MINISTRY_ROW: Array<[RegExp, number]> = [
    [/kid|child|nursery|seedling|little/i, 5],
    [/youth|student|teen|wildflower/i, 6],
    [/worship|music|choir|arts|band/i, 8],
    [/prayer/i, 9],
    [/outreach|pantry|gives|neighbor|mission|meal|food/i, 10],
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
  const ministryPic = (m: (typeof ministries)[number], i: number): Pic | null => (sample ? (savedRow[ministryRow[i]] ?? null) : null) ?? pic(m.photo) ?? rowPic(i)
  const headPic: Record<Exclude<BloomPage, 'home'>, Pic | null> = {
    sermons: rowPic(2) ?? heroes[0] ?? null,
    events: rowPic(11) ?? heroes[2] ?? heroes[0] ?? null,
    new: heroes[1] ?? heroes[0] ?? null,
    ministries: rowPic(7) ?? heroes[0] ?? null,
    steps: rowPic(0) ?? heroes[0] ?? null,
    prayer: rowPic(9) ?? heroes[0] ?? null,
    give: rowPic(10) ?? heroes[0] ?? null,
  }

  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const lines = church.headline.map((l) => t(l))
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const whenOf = (s: { day?: string | null; time: string }) => [s.day ? t(`${s.day}s`) : '', s.time].filter(Boolean).join(' ')
  const countDay = sunday?.day ? DAYS.indexOf(sunday.day) : -1
  const countTime = sunday ? firstTime(sunday.time) : ''

  const short = (x.library.length ? x.library : sermons).map((s) => ({ series: '', summary: '', ...s }))
  // The full library belongs to packages that include it. Without it, the Sermons page shows the latest few.
  const library: LibrarySermon[] = page === 'sermons' && on.library && more.sermons?.length ? more.sermons : short.slice(0, on.library ? 12 : 3)
  const latest = library[0]
  const watch = (s: { id: string }) => `${to('sermons')}?s=${s.id}#player`
  const thumb = (s: { video: string }, i: number): Pic | null => {
    // A sample church shows the pictures saved with it. A church's own site shows each video's own picture.
    if (standIns.length) return standIns[i % standIns.length]
    const yt = ytId(s.video)
    return yt ? { url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '' } : sermonPic
  }
  const eventPic = (e: { image?: Photo | null }, i: number): Pic | null =>
    eventPics.length ? eventPics[i % eventPics.length] : (pic(e.image) ?? (everything.length ? everything[i % everything.length] : null))

  const nav: Array<[BloomPage, string]> = [
    ['home', 'Home'],
    ['new', 'New here'],
    ['ministries', 'Ministries'],
    ['sermons', 'Sermons'],
    ['events', 'Events'],
    ['give', 'Give'],
  ]
  const give = info.givingLink
  const langLink = on.spanish && (
    <a href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
      {lang === 'es' ? 'English' : 'Español'}
    </a>
  )
  const socials = x.socials.length > 0 && (
    <div className="socials">
      {x.socials.map(([name, url]) => (
        <a key={name} href={url} target="_blank" rel="noopener">
          <SocialIcon name={name} />
          {name}
        </a>
      ))}
    </div>
  )

  type CardEvent = { id: string; title: string; date: string; time: string; location?: string; details: string; signUp: boolean; image?: Photo | null }
  const eventCard = (e: CardEvent, i: number, feat = false) => {
    const p = eventPic(e, i)
    const d = fmt(lang, e.date)
    return (
      <article className={feat ? 'ev ev--feat' : 'ev'} key={e.id}>
        <div className="ph">
          {p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}
          <div className="date">
            {d.day}
            <small>{d.mon}</small>
          </div>
        </div>
        <em>{[d.week, e.time].filter(Boolean).join(', ')}</em>
        <h3>{e.title}</h3>
        <p>{e.details}</p>
        {e.signUp ? (
          <a className="btn btn--sm" href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
            {t('Sign up')}
          </a>
        ) : (
          <a className="btn btn--sm" href={`/events/${e.id}`}>
            {t('Details')}
          </a>
        )}
      </article>
    )
  }
  const newsletter = on.emailList && (
    <section className="tint news" id="newsletter">
      <div className="wrap">
        <h2>{t('Start your week with us')}</h2>
        <p className="lead">{t('One short email every Monday morning: a verse, Sunday’s message and what’s coming up.')}</p>
        <DaybreakNewsletter />
      </div>
    </section>
  )
  const PageHead = ({ p, title, children }: { p: Exclude<BloomPage, 'home'>; title: string; children: React.ReactNode }) => (
    <div className="phead">
      {headPic[p] && <img src={headPic[p]!.url} alt="" style={at(headPic[p])} />}
      <div className="wrap">
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </div>
  )

  // Pages the church added and chose to list in the menu.
  const ownLinks = data.pages.map((p) => (
    <a key={p.slug} href={`/${p.slug}`}>
      {p.title}
    </a>
  ))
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
        <PageHead p="sermons" title={t('Sermons')}>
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
                  <h2>{full ? t('Sermon library') : t('Latest sermons')}</h2>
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
                        <a className="more" href={watch(s)} aria-label={`${t('Watch')}: ${s.title}`} aria-current={s.id === playing.id ? 'true' : undefined}>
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
              <p className="lead">{t('The first message will be posted here soon.')}</p>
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
        <PageHead p="events" title={t('Events')}>
          {t('Come to one thing and meet a few people. Sign-ups take less than a minute.')}
        </PageHead>
        <section>
          <div className="wrap">{all.length ? <div className="evgrid">{all.map((e, i) => eventCard(e, i))}</div> : <p className="lead">{t('Nothing on the calendar this week. Check back soon.')}</p>}</div>
        </section>
        {newsletter}
      </main>
    )
  } else if (page === 'new') {
    body = (
      <main>
        <PageHead p="new" title={t('Your first Sunday')}>
          {t('Park anywhere in the front lot and look for the welcome team. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat.')}
        </PageHead>
        <section>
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
            <div className="formcard" id="visit">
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
  } else if (page === 'ministries') {
    body = (
      <main>
        <PageHead p="ministries" title={t('Ministries')}>
          {t('Every age and stage has a place to plug in. Pick one and a leader will reach out this week.')}
        </PageHead>
        <section>
          <div className="wrap mrows">
            {ministries.map((m, i) => {
              const a = ministryAction(m.name)
              const p = ministryPic(m, i)
              return (
                <article className={i % 2 ? 'mrow flip' : 'mrow'} key={m.id}>
                  <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
                  <div>
                    {m.tagline && <small>{m.tagline}</small>}
                    <h2>{t(m.name)}</h2>
                    {m.meets && <p className="when2">{m.meets}</p>}
                    {m.about && <p>{m.about}</p>}
                    <button className="btn btn--sm" type="button" data-pop={a.kind} data-what={m.name}>
                      {t(a.label)}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
        <section className="dark">
          <div className="wrap center">
            <p className="eyebrow">{t('Not sure where to start?')}</p>
            <h2>{t('Tell us a little about you.')}</h2>
            <p className="lead">{t('We’ll point you to a group or team that fits your week and your season.')}</p>
            <div className="btns">
              <button className="btn" type="button" data-pop="ministry" data-what={t('Help me find a place')}>
                {t('Help me find a place')}
              </button>
              <a className="btn btn--line" href={to('steps')}>
                {t('See all next steps')}
              </a>
            </div>
          </div>
        </section>
        {newsletter}
      </main>
    )
  } else if (page === 'steps') {
    const baptism = events.find((e) => /bapti/i.test(e.title))
    const cards: Array<{ key: string; p: Pic | null; title: string; text: string; action: React.ReactNode }> = [
      { key: 'visit', p: rowPic(0), title: t('Plan your first visit'), text: t('Tell us you’re coming. Someone will save you a seat, meet you at the door and walk you to kids’ check-in.'), action: <a className="btn btn--sm" href={to('new')}>{t('Plan my visit')}</a> },
      { key: 'member', p: rowPic(1), title: t('Make {short} home'), text: t('Ready to belong? Start membership and we’ll connect you with a ministry and a few new friends.'), action: <a className="btn btn--sm" href="/member" data-pop="member">{t('Start membership')}</a> },
      { key: 'yes', p: rowPic(2), title: t('I said yes to Jesus'), text: t('Tell us about your decision so we can celebrate with you and help with what comes next.'), action: <a className="btn btn--sm" href="/salvation" data-pop="salvation">{t('Tell us')}</a> },
      {
        key: 'baptism',
        p: rowPic(12),
        title: t('Get baptized'),
        text: t('Baptism Sundays happen through the year. Tell us you’re ready and a pastor will walk you through it.'),
        action: baptism?.signUp ? (
          <a className="btn btn--sm" href={`/events/${baptism.id}`} data-pop="event" data-what={baptism.title} data-id={baptism.id}>{t('I’m ready')}</a>
        ) : (
          <button className="btn btn--sm" type="button" data-pop="ministry" data-what={t('Baptism')}>{t('I’m ready')}</button>
        ),
      },
      { key: 'group', p: rowPic(7), title: t('Join a group'), text: t('Church gets smaller and better in a living room. Find a small group near you.'), action: <a className="btn btn--sm" href={to('ministries')}>{t('Find a group')}</a> },
      { key: 'serve', p: rowPic(11), title: t('Serve on a team'), text: t('Greet, teach, play, cook or run sound. There’s a team that needs exactly what you’ve got.'), action: <button className="btn btn--sm" type="button" data-pop="ministry" data-what={t('Serve on a team')}>{t('I’ll serve')}</button> },
      { key: 'prayer', p: rowPic(3), title: t('Ask for prayer'), text: t('Share what’s on your heart. Our prayer team reads every request.'), action: <a className="btn btn--sm" href={to('prayer')}>{t('Ask for prayer')}</a> },
      { key: 'give', p: rowPic(10), title: t('Give'), text: t('Every gift plants something in {town}.'), action: <a className="btn btn--sm" href={to('give')}>{t('Ways to give')}</a> },
    ]
    body = (
      <main>
        <PageHead p="steps" title={t('Next steps')}>
          {t('Wherever you are, there is one next step. Each takes about two minutes, and a real person reads every one.')}
        </PageHead>
        <section>
          <div className="wrap">
            <div className="stepgrid">
              {cards.map((c, i) => (
                <article className="stepc" key={c.key}>
                  <div className="ph">
                    {c.p && <img src={c.p.url} alt="" loading="lazy" style={at(c.p)} />}
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <div className="tx">
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                    {c.action}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        {newsletter}
      </main>
    )
  } else if (page === 'prayer') {
    body = (
      <main>
        <PageHead p="prayer" title={t('Prayer request')}>
          {t('You don’t have to carry it alone. Tell us what’s going on and we’ll pray with you this week.')}
        </PageHead>
        <section>
          <div className="wrap new__g">
            <div className="pray">
              <p className="eyebrow">{t('What happens next')}</p>
              <ol className="nextl">
                <li>
                  <b>{t('A real person reads it.')}</b>
                  <span>{t('Every request goes to our prayer team the same day.')}</span>
                </li>
                <li>
                  <b>{t('We pray by name.')}</b>
                  <span>{t('The team prays through every request before the weekend service.')}</span>
                </li>
                <li>
                  <b>{t('We follow up if you want.')}</b>
                  <span>{t('Leave an email or phone number and tell us how to reach you, and a pastor will be in touch.')}</span>
                </li>
              </ol>
              <div className="private">
                <h3>{t('Your request stays private')}</h3>
                <p>{t('Choose “pastors only” and no one else will see it. Nothing is ever shared on Sunday or online without your say-so.')}</p>
              </div>
              <p className="gnote">{t('If you or someone else is in danger right now, call 911. In the U.S. you can call or text 988 any time to reach the Suicide & Crisis Lifeline.')}</p>
              <a className="more" href={to('ministries')}>
                {t('Join the prayer team')}
              </a>
            </div>
            <div className="formcard">
              <h2>{t('How can we pray?')}</h2>
              <BloomPrayerForm />
            </div>
          </div>
        </section>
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
    const ways: Array<{ key: string; title: string; text: React.ReactNode; action?: React.ReactNode }> = [
      ...(give
        ? [
            { key: 'online', title: t('Give online'), text: t('A one-time gift by card or bank transfer. It takes about a minute.'), action: giveLink('btn btn--sm', t('Give now')) },
            { key: 'recurring', title: t('Make it recurring'), text: t('Set a weekly or monthly gift once and change or pause it anytime.'), action: giveLink('btn btn--sm', t('Set it up')) },
          ]
        : []),
      {
        key: 'sunday',
        title: sunday?.day ? t(`On ${sunday.day}`) : t('In person'),
        text: t('Giving boxes are by the doors at every service.'),
        action: (
          <a className="more" href={to('new')}>
            {t('Plan your visit')}
          </a>
        ),
      },
      {
        key: 'mail',
        title: t('By mail'),
        text: (
          <>
            {t('Checks to')} {church.name}, {info.street}, {info.cityLine}.
          </>
        ),
        action: info.email ? (
          <a className="more" href={`mailto:${info.email}`}>
            {t('Ask a question')}
          </a>
        ) : undefined,
      },
    ]
    const goes: Array<[Pic | null, string, string]> = [
      [rowPic(5), t('The next generation'), t('Kids and students: safe rooms, trained leaders, and snacks that disappear fast.')],
      [rowPic(11), t('Our neighbors'), t('Groceries, meals and care for people in {town}, no questions asked.')],
      [rowPic(2), t('Sundays and groups'), t('Worship, teaching, small groups, and keeping the doors open and the lights on.')],
    ]
    const help: Array<[string, React.ReactNode]> = [
      ...(give ? ([[t('Is online giving secure?'), t('Yes. Online gifts go through the church’s giving provider on its own secure page. This site never sees or stores your card or bank details.')]] as Array<[string, React.ReactNode]>) : []),
      [t('How do I get a giving statement?'), <>{t('Statements go out every January. Need one sooner? Ask the church office.')} {info.phone}</>],
      ...(give ? ([[t('How do I change or stop a recurring gift?'), t('Sign in on the giving page and choose your recurring gift, or ask the church office and we’ll help.')]] as Array<[string, React.ReactNode]>) : []),
      [t('I’m new. Am I expected to give?'), t('No. If you are visiting, please don’t feel any pressure. You are our guest.')],
    ]
    body = (
      <main>
        <PageHead p="give" title={t('Give')}>
          {t('Every gift plants something in {town}. Thank you for growing this with us.')}
        </PageHead>
        <nav className="gnav" aria-label={t('Give sections')}>
          <div className="wrap">
            <a href="#ways">{t('Ways to give')}</a>
            <a href="#goes">{t('Where it goes')}</a>
            <a href="#ghelp">{t('Questions')}</a>
            {give && giveLink('btn btn--sm', t('Give now'))}
          </div>
        </nav>
        <section id="ways">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('Ways to give')}</p>
                <h2>{t('Pick what works for you')}</h2>
                <p className="lead">{t('Every way goes to the same place. Choose the one that fits your week.')}</p>
              </div>
            </div>
            <div className="ways" data-n={ways.length}>
              {ways.map((w, i) => (
                <article className="way" key={w.key}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{w.title}</h3>
                  <p>{w.text}</p>
                  {w.action}
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="dark" id="goes">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('Where it goes')}</p>
                <h2>{t('What your gift grows')}</h2>
              </div>
            </div>
            <div className="goes">
              {goes.map(([p, title, text]) => (
                <article key={title}>
                  <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="ghelp">
          <div className="wrap ghelp">
            <p className="eyebrow">{t('Questions about giving')}</p>
            <h2>{t('Good to know')}</h2>
            <div className="faq">
              {help.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        {newsletter}
      </main>
    )
  } else {
    const steps: Array<[string, string, string, string, Pic | null]> = [
      ['', to('new'), t('Plan your first visit'), t('Someone will save you a seat and meet you at the door.'), rowPic(0)],
      ['member', '/member', t('Make {short} home'), t('Start membership and we’ll connect you with a ministry.'), rowPic(1)],
      ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us so we can celebrate and help with what comes next.'), rowPic(2)],
      ['prayer', to('prayer'), t('Ask for prayer'), t('Our prayer team reads every request.'), rowPic(3)],
    ]
    const bannerPic = rowPic(4)
    const weekLink = (i: number, s: (typeof info.services)[number]) =>
      i === 0 ? (
        <a className="more" href={info.mapLink} target="_blank" rel="noopener">
          {t('Directions')}
        </a>
      ) : /group|prayer|study|midweek/i.test(s.name) ? (
        <a className="more" href={to('ministries')}>
          {t('Find a group')}
        </a>
      ) : (
        <button className="more" type="button" data-pop="ministry" data-what={s.name}>
          {t('Volunteer')}
        </button>
      )
    body = (
      <main>
        <Sections plan={data.plan}>
        <section className="hero" aria-label={t('Welcome')}>
          <div className="hero__bg js-reel" aria-hidden="true">
            {poster && <img className="poster" src={poster} srcSet={srcSet(poster)} sizes="100vw" fetchPriority="high" alt="" />}
            {reel.map((m, i) =>
              m.kind === 'video' ? (
                <video key={m.url} className="reel" muted playsInline loop={reel.length === 1} preload={i === 0 ? 'auto' : 'metadata'} src={m.url} />
              ) : (
                <img key={m.url} className={i === 0 && !poster ? 'reel on' : 'reel'} src={m.url} srcSet={srcSet(m.url)} sizes="100vw" fetchPriority={i === 0 && !poster ? 'high' : undefined} alt="" style={m.at ? { objectPosition: m.at } : undefined} />
              ),
            )}
          </div>
          <div className="hero__in">
            {church.kicker && <p className="eyebrow">{t(church.kicker)}</p>}
            <h1>
              {lines.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </h1>
            <p className="lede">{t(church.lede)}</p>
            <div className="btns">
              <a className="btn" href={to('new')}>
                {t('Join us in person')}
              </a>
              <a className="btn btn--line" href={to('sermons')}>
                {t('Watch the latest message')}
              </a>
            </div>
          </div>
          <p className="when">
            {info.services.slice(0, 3).map((s) => (
              <span key={s.name}>
                <b>{s.day ? t(`${s.day}s`) : t(s.name)}</b> {s.time}
              </span>
            ))}
          </p>
        </section>

        {sunday && countDay >= 0 && countTime && (
          <section className="count" aria-label={t('Next live service')}>
            <div className="wrap">
              <p>
                {t('Next live service')}
                <small>
                  {t(sunday.day!)}, {sunday.time.split('&')[0].trim()}
                  {/am|pm/i.test(sunday.time.split('&')[0]) ? '' : ` ${sunday.time.match(/am|pm/i)?.[0] ?? ''}`}
                </small>
              </p>
              <ol className="js-count" data-day={countDay} data-time={countTime} aria-hidden="true">
                <li>
                  <span>0</span>
                  <small>{t('days')}</small>
                </li>
                <li>
                  <span>00</span>
                  <small>{t('hours')}</small>
                </li>
                <li>
                  <span>00</span>
                  <small>{t('min')}</small>
                </li>
                <li>
                  <span>00</span>
                  <small>{t('sec')}</small>
                </li>
              </ol>
              <a className="btn btn--sm" href={to('new')} data-pop="visit">
                {t('Plan a visit')}
              </a>
            </div>
          </section>
        )}

        <section className="week" id="week">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">
                  {info.street}, {city}
                </p>
                <h2>{t('Join us this week')}</h2>
              </div>
              <a className="more" href={to('new')}>
                {t('Plan your visit')}
              </a>
            </div>
            <div className="week__g">
              {info.services.slice(0, 3).map((s, i) => {
                const p = weekPics[i] ?? rowPic(i + 2)
                return (
                  <article key={s.name}>
                    <div className="ph">
                      {p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}
                      <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    </div>
                    <div className="tx">
                      <h3>{t(s.name)}</h3>
                      <b>{whenOf(s)}</b>
                      {s.note && <p>{t(s.note)}</p>}
                      {weekLink(i, s)}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section className="dark about" id="about">
          <div className="wrap about__g">
            <div>
              <p className="eyebrow">{t('About {short}')}</p>
              <h2>{t(church.about.title)}</h2>
              {church.about.paragraphs.map((p) => (
                <p key={p}>{t(p)}</p>
              ))}
              <div className="btns">
                {leaders.length > 0 && (
                  <a className="btn" href="#pastors">
                    {t('Meet our pastors')}
                  </a>
                )}
                <a className="btn btn--line" href={to('new')}>
                  {t('New here?')}
                </a>
              </div>
            </div>
            <div className="about__ph">
              <div className="ph a">{aboutPic && <img src={aboutPic.url} alt={aboutPic.alt} loading="lazy" style={at(aboutPic)} />}</div>
              <div className="ph b">{insetPic && <img src={insetPic.url} alt={insetPic.alt} loading="lazy" style={at(insetPic)} />}</div>
            </div>
          </div>
        </section>

        {events.length > 0 && (
          <section className="tint" id="coming-up">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Events')}</p>
                  <h2>{t('What’s coming up')}</h2>
                </div>
                <a className="more" href={to('events')}>
                  {t('Full calendar')}
                </a>
              </div>
              <div className="evrow">{events.slice(0, 5).map((e, i) => eventCard(e, i, i === 0))}</div>
            </div>
          </section>
        )}

        {latest && (
          <section className="msg" id="message">
            <div className="wrap">
              <div className="head">
                <div>
                  {latest.series && <p className="eyebrow">{latest.series}</p>}
                  <h2>{t('Watch sermons')}</h2>
                </div>
                <a className="more" href={to('sermons')}>
                  {on.library ? t('Sermon library') : t('More sermons')}
                </a>
              </div>
              <div className="msg__g">
                <div>
                  <a className="player" href={watch(latest)} aria-label={`${t('Watch the latest message')}: ${latest.title}`}>
                    {(() => {
                      const p = thumb(latest, 0)
                      return p && <img src={p.url} alt="" loading="lazy" style={at(p)} />
                    })()}
                    <span aria-hidden="true">
                      <PlayIcon />
                    </span>
                  </a>
                  <div className="now">
                    <p className="eyebrow">
                      {t('Latest sermon')} · {fmt(lang, latest.date).long}
                    </p>
                    <h3>{latest.title}</h3>
                    <p>{[latest.preacher, latest.scripture].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                {library.length > 1 && (
                  <div>
                    <div className="slist">
                      {library.slice(1, 6).map((s, i) => {
                        const p = thumb(s, i + 1)
                        return (
                          <a href={watch(s)} key={s.id}>
                            <div className="ph">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                            <span>
                              <b>{s.title}</b>
                              <small>{[s.preacher, s.scripture].filter(Boolean).join(' · ')}</small>
                            </span>
                            <time>{fmt(lang, s.date).long}</time>
                          </a>
                        )
                      })}
                    </div>
                    <a className="more" href={to('sermons')}>
                      {t('More sermons')}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {x.clips.length > 0 && (
          <section className="tint" id="clips">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Sermon clips')}</p>
                  <h2>{t('Sixty seconds of Sunday')}</h2>
                  <p className="lead">{t('Short clips from each message, made for sharing.')}</p>
                </div>
                <a className="more" href={to('sermons')}>
                  {t('Full messages')}
                </a>
              </div>
              <div className="clips">
                {x.clips.slice(0, 5).map((c, i) => {
                  const p = coverPics[i % Math.max(coverPics.length, 1)] ?? pic(c.image)
                  const src = c.video ? embed(c.video) : ''
                  return (
                    <a
                      className="clip"
                      key={c.id}
                      href={c.video || to('sermons')}
                      target={c.video ? '_blank' : undefined}
                      rel={c.video ? 'noopener' : undefined}
                      data-video={src ? `${src}${src.includes('?') ? '&' : '?'}autoplay=1` : undefined}
                      data-title={c.title}
                      data-by={c.detail}
                      aria-label={`${t('Play clip')}: ${c.title}`}
                    >
                      {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                      {c.length && <time>{c.length}</time>}
                      <span className="go" aria-hidden="true">
                        <PlayIcon size={22} />
                      </span>
                      <span className="tx">
                        <b>{c.title}</b>
                        {c.detail && <small>{c.detail}</small>}
                      </span>
                    </a>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {ministries.length > 0 && (
          <section id="ministries">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Ministries')}</p>
                  <h2>{t('Find your people')}</h2>
                  <p className="lead">{t('Every age and stage has a place to plug in. Pick one and a leader will reach out this week.')}</p>
                </div>
                <a className="more" href={to('ministries')}>
                  {t('All ministries')}
                </a>
              </div>
              <div className="cards">
                {ministries.slice(0, 6).map((m, i) => {
                  const a = ministryAction(m.name)
                  const p = ministryPic(m, i)
                  return (
                    <article className="card" key={m.id}>
                      <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
                      {m.tagline && <small>{m.tagline}</small>}
                      <h3>{t(m.name)}</h3>
                      {m.meets && <p>{m.meets}</p>}
                      <button className="more" type="button" data-pop={a.kind} data-what={m.name}>
                        {t(a.label)}
                      </button>
                    </article>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        <section id="steps">
          <div className="wrap">
            <div className="head">
              <div>
                <p className="eyebrow">{t('Next steps')}</p>
                <h2>{t('Take a next step')}</h2>
                <p className="lead">{t('Each takes about two minutes, and a real person reads every one.')}</p>
              </div>
              <a className="more" href={to('steps')}>
                {t('All next steps')}
              </a>
            </div>
            <div className="tiles">
              {steps.map(([kind, href, title, text, p], i) => (
                <a key={title} href={href} data-pop={kind || undefined}>
                  {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <span className="more">{t('Start')}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="banner">
          {bannerPic && <img src={bannerPic.url} alt="" loading="lazy" style={at(bannerPic)} />}
          <div className="wrap">
            <p className="eyebrow">{t('New here?')}</p>
            <h2>{t('There’s a seat with your name on it.')}</h2>
            <p>{sunday ? `${whenOf(sunday)} · ${info.street}` : info.street}</p>
            <div className="btns">
              <a className="btn" href={to('new')}>
                {t('Plan your visit')}
              </a>
            </div>
          </div>
        </section>

        {x.stories.length > 0 && (
          <section className="dark stories" id="stories">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Stories')}</p>
                  <h2>{t('Stories from the family')}</h2>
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

        {x.posts.length > 0 && (
          <section id="social">
            <div className="wrap">
              <div className="head">
                <div>
                  {(church.slug === 'cedar' ? x.handle : church.handle) && <p className="eyebrow">{church.slug === 'cedar' ? x.handle : church.handle}</p>}
                  <h2>{t('This week on social')}</h2>
                  <p className="lead">{t('The latest from our feeds. Follow along between Sundays.')}</p>
                </div>
                {socials}
              </div>
              <div className="feed">
                {x.posts.slice(0, 4).map((p, i) => {
                  const img = postPics[i % Math.max(postPics.length, 1)] ?? pic(p.image)
                  const inner = (
                    <>
                      <div className="ph">
                        {img && <img src={img.url} alt={img.alt} loading="lazy" style={at(img)} />}
                        <span className="tag">{p.label}</span>
                      </div>
                      <div className="tx">
                        <p>{p.caption}</p>
                      </div>
                    </>
                  )
                  return p.link ? (
                    <a className="post" key={p.label + i} href={p.link} target="_blank" rel="noopener">
                      {inner}
                    </a>
                  ) : (
                    <div className="post" key={p.label + i}>
                      {inner}
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {leaders.length > 0 && (
          <section className="tint" id="pastors">
            <div className="wrap">
              <div className="head">
                <div>
                  <p className="eyebrow">{t('Our pastors')}</p>
                  <h2>{t('Say hi after service')}</h2>
                  <p className="lead">{t('They’ll probably remember your name by week two.')}</p>
                </div>
              </div>
              <div className="team">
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
                  <h2>{t('From the journal')}</h2>
                </div>
              </div>
              <div className="two-up">
                {x.articles.slice(0, 2).map((a, i) => {
                  const p = (sample ? savedRow[[13, 3][i] ?? -1] : null) ?? pic(a.image)
                  return (
                    <a href={`/articles/${a.id}`} key={a.id}>
                      <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}</div>
                      <span>
                        <small>{[`${a.minutes} ${t('min read')}`, a.author].filter(Boolean).join(' · ')}</small>
                        <h3>{a.title}</h3>
                        <p>{a.summary}</p>
                        <span className="more">{t('Read')}</span>
                      </span>
                    </a>
                  )
                })}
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
                <p className="lead">
                  {info.street}, {info.cityLine}
                </p>
              )}
              <div className="btns">
                <a className="btn" href={to('new')}>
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

  const logo = church.logo.onDark ?? church.logo.onLight
  const brand = logo ? <img src={logo} alt={church.name} /> : <b className="wordmark">{church.name}</b>
  const tiles: Array<[string, Pic | null, string]> = [
    [to('new'), rowPic(0), t('Plan a visit')],
    [to('give'), rowPic(10), t('Give')],
    [info.email ? `mailto:${info.email}` : to('new'), rowPic(1), t('Contact us')],
  ]
  return (
    <div className="bl">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.bloom} precedence="default" />
      <header className="nav">
        <div className="nav__in">
          <a href={base} aria-label={`${church.name} ${t('home')}`}>
            {brand}
          </a>
          <nav aria-label={t('Primary')}>
            {nav.map(([p, label]) => (
              <a key={p} href={to(p)} aria-current={p === page ? 'page' : undefined}>
                {t(label)}
              </a>
            ))}
            {ownLinks}
            {langLink}
          </nav>
          <a className="btn btn--sm" href={to('new')}>
            {t('Plan a visit')}
          </a>
          <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
        <nav className="mobile" aria-label={t('Mobile')}>
          {nav.map(([p, label]) => (
            <a key={p} href={to(p)}>
              {t(label)}
            </a>
          ))}
          <a href={to('steps')}>{t('Next steps')}</a>
          <a href={to('prayer')}>{t('Prayer request')}</a>
          <a href={to('new')}>{t('Plan a visit')}</a>
          {ownLinks}
            {langLink}
        </nav>
      </header>

      {body}

      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              {brand}
              <p>
                {info.street}, {info.cityLine} · <a href={info.phoneHref}>{info.phone}</a>
                {info.email && (
                  <>
                    {' · '}
                    <a href={`mailto:${info.email}`}>{info.email}</a>
                  </>
                )}
              </p>
              {socials}
            </div>
            <div>
              <h4>{t('Church')}</h4>
              <a href={base}>{t('Home')}</a>
              <a href={to('sermons')}>{t('Sermons')}</a>
              <a href={to('events')}>{t('Events')}</a>
              <a href={to('give')}>{t('Give')}</a>
              <a href="/admin">{t('Staff sign-in')}</a>
            </div>
            <div>
              <h4>{t('Get involved')}</h4>
              <a href={to('new')}>{t('New here')}</a>
              <a href={to('ministries')}>{t('Ministries')}</a>
              <a href={to('steps')}>{t('Next steps')}</a>
              <a href={to('prayer')}>{t('Prayer request')}</a>
              {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
            </div>
          </div>
          <div className="ftiles">
            {tiles.map(([href, p, label]) => (
              <a key={label} href={href}>
                {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                <span>{label}</span>
              </a>
            ))}
          </div>
          <small>
            {demo ? (
              <>
                {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional.')} <a href="/admin">{t('Try the staff dashboard')}</a>
              </>
            ) : (
              `© ${new Date().getFullYear()} ${church.name}`
            )}
          </small>
        </div>
      <FooterSocial />
</footer>

      <LanternBehaviors services={serviceOptions} fullSermons={false} root=".bl" />
      <SummitBehaviors root=".bl" />
      <BloomBehaviors />
    </div>
  )
}
