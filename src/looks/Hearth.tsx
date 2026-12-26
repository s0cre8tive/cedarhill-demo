import { beliefsButton } from '../churches/beliefs'
import React from 'react'
import type { HomeData, Photo } from '@/lib/site'
import type { Look as LookDef } from './looks'
import type { LookExtras } from './extras'
import type { LookOn } from './Look'
import type { Lang, T } from '@/lib/lang'
import type { ChurchPhoto } from '@/churches/churches'
import { LOOK_FONTS } from './css'
import { LanternBehaviors, LanternVisitForm } from './LanternClient'
import { OwnStyle } from './OwnStyle'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import './hearth.css'
import { FooterSocial } from '@/looks/FooterSocial'

/**
 * The Hearth design, with its own layout: clay, cream and dark brown with thin serif headlines. One
 * full-window photo header with the logo and menu over it, two welcome rows whose photos sit on a block of
 * color, service-time cards over a photo, an inset dark events panel, ministries, sermon rows that
 * alternate words and a rounded video, pastors, next steps, and the visit form over a photo.
 *
 * Hearth is a Care design, so it is one page. Buttons open short pop-up forms (LanternClient.tsx) so a
 * visitor can act without leaving the page; each is also a normal link to the full page.
 */
type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const pics = (list: Array<ChurchPhoto | Photo | null | undefined>) => list.map(pic).filter((p): p is Pic => Boolean(p))
const at = (p: Pic | null | undefined) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }) }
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
  if (/kid|child|youth|student|nursery|little|teen|ember/i.test(name)) return { kind: 'kids', label: 'Sign up' }
  if (/team/i.test(name)) return { kind: 'ministry', label: 'Join the team' }
  if (/outreach|table|pantry|mission|care|neighbor|meal/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}
const PlayIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
)
const SocialIcon = ({ name }: { name: string }) =>
  name === 'Instagram' ? (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  ) : name === 'YouTube' ? (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" />
    </svg>
  ) : name === 'Facebook' ? (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5H16l.5-3h-3V8.6c0-.9.3-1.6 1.6-1.6h1.5V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.900v2.400H8v3h2.500V21z" />
    </svg>
  ) : name === 'TikTok' ? (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2 4.2 4.5 4.5" />
    </svg>
  ) : null

/** A headline with one word in italics. `word` is the word to set in italics. */
const Em = ({ text, word }: { text: string; word: string }) => {
  const i = word ? text.lastIndexOf(word) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <em>{word}</em>
      {text.slice(i + word.length)}
    </>
  )
}
const lastWord = (s: string) => s.replace(/[.!?…]+$/, '').split(/\s+/).pop() ?? ''

export function Hearth({ data, on, extras: x, t, lang, custom, shared }: { look: LookDef; data: HomeData; on: LookOn; extras: LookExtras; t: T; lang: Lang; /** A page the church added: drawn with this design's menu and footer. */ custom?: OwnPageParts; /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */ shared?: React.ReactNode }) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  // On the demo, a sample church shows the photos saved with it. A church's own site shows what staff uploaded.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const heroes = pics(saved?.heroes.length ? saved.heroes : photos.heroes)
  const everything = pics([...photos.heroes, ...photos.gallery, ...ministries.map((m) => m.photo)])
  const savedRow = pics(saved?.row ?? [])
  const rowPic = (i: number): Pic | null => savedRow[i] ?? (everything.length ? everything[i % everything.length] : null)
  const aboutPic = pic(saved?.about) ?? pic(photos.gallery[0]) ?? rowPic(1)
  const prayerPic = pic(saved?.aboutInset) ?? pic(photos.gallery[1]) ?? rowPic(9)
  const timesPic = pic(saved?.sermon) ?? pic(photos.sermon) ?? rowPic(13)
  const visitPic = pic(saved?.exterior) ?? pic(photos.visit) ?? heroes[1] ?? heroes[0] ?? null
  const eventPics = pics(saved?.events ?? [])
  const standIns = pics(saved?.library ?? [])
  // Until each sample church has its own ministries (stage 2), the sample's saved photos stand in. Each
  // ministry gets the photo that fits its name, and no photo is used twice.
  const MINISTRY_ROW: Array<[RegExp, number]> = [
    [/kid|child|nursery|little/i, 5],
    [/youth|student|teen|ember/i, 6],
    [/worship|music|choir|arts|band/i, 8],
    [/prayer/i, 9],
    [/outreach|pantry|table|neighbor|mission|meal|food/i, 10],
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

  const sunday = info.services[0]
  const lines = church.headline.map((l) => t(l))
  // The longest word of the headline's last line is set in italics (the later one when two tie).
  const lastLine = lines[lines.length - 1] ?? ''
  const emWord = lastLine
    .split(/\s+/)
    .map((w) => w.replace(/[.,!?…]+$/, ''))
    .reduce((a, w) => (w.length >= a.length ? w : a), '')
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)

  const library = (x.library.length ? x.library : sermons).map((s) => ({ series: '', ...s })).slice(0, 3)
  const latest = library[0]
  const by = (s: { preacher: string; scripture: string }) => [s.preacher, s.scripture].filter(Boolean).join(' · ')
  // A sermon link plays in the pop-up when it can; otherwise it goes to the sermon page or the video itself.
  const sermonLink = (s: { id: string; title: string; video: string; preacher: string; scripture: string; date: string }) => {
    const src = s.video ? embed(s.video) : ''
    const href = on.library ? `/watch?s=${s.id}` : s.video
    if (!href) return null
    return { href, ...(src ? { 'data-video': src, 'data-title': s.title, 'data-by': [by(s), fmt(lang, s.date).long].filter(Boolean).join(' · ') } : on.library ? {} : { target: '_blank', rel: 'noopener' }) }
  }
  const latestLink = latest ? sermonLink(latest) : null
  const thumb = (s: { video: string }, i: number): Pic | null => {
    if (standIns.length) return standIns[i % standIns.length]
    const yt = ytId(s.video)
    return yt ? { url: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, alt: '' } : timesPic
  }
  const shown = events.slice(0, 4)
  const eventPic = (e: { image?: Photo | null }, i: number): Pic | null =>
    eventPics.length ? eventPics[i % eventPics.length] : (pic(e.image) ?? (everything.length ? everything[i % everything.length] : null))

  const nav: Array<[string, string]> = [
    ['#about', 'About'],
    ['#times', sunday?.day ? `${sunday.day}s` : 'Services'],
    ['#events', 'Events'],
    ...(ministries.length ? ([['#ministries', 'Ministries']] as Array<[string, string]>) : []),
    ...(latest ? ([['#watch', 'Watch']] as Array<[string, string]>) : []),
  ]
  const steps: Array<[string, string, string, string, string]> = [
    ['visit', '/visit', t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.'), t('Save my seat')],
    ['member', '/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.'), t('Start membership')],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.'), t('Tell us')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.'), t('Ask for prayer')],
  ]
  const lede = t(church.lede)
  const logo = church.logo.onDark ?? church.logo.onLight
  const h = (key: string, word?: string) => {
    const text = t(key)
    return <Em text={text} word={lang === 'es' ? lastWord(text) : (word ?? lastWord(text))} />
  }

  // On a shared page the in-page links go back to the home page.
  const hp = (h: string) => (shared && h.startsWith('#') ? `/${h}` : h)
  const menu = (
        <header className="nav">
          <a className="logo" href="/" aria-label={`${church.name} ${t('home')}`}>
            {logo ? <img src={logo} alt={church.name} /> : <b className="wordmark">{church.name}</b>}
          </a>
          <nav aria-label={t('Primary')}>
            {nav.map(([href, label]) => (
              <a key={href} href={hp(href)}>
                {t(label)}
              </a>
            ))}
            {data.pages.map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                {p.title}
              </a>
            ))}
            {info.givingLink && (
              <a href={info.givingLink} target="_blank" rel="noopener">
                {t('Give')}
              </a>
            )}
            {on.spanish && (
              <a href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
                {lang === 'es' ? 'English' : 'Español'}
              </a>
            )}
            <a className="btn btn--fill" href="/visit" data-pop="visit">
              {t('Plan a visit')}
            </a>
          </nav>
          <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </header>
  )

  return (
    <div className="he">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.hearth} precedence="default" />

      {announcement && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}

      {shared ? (
        <>
          <div className="sh-top">{menu}</div>
          {shared}
        </>
      ) : custom ? (
        <>
          {/* A page the church added: the menu on the design's dark panel, then the page. */}
          <div className="he-own">{menu}</div>
          <main>
            <OwnHead title={custom.title} intro={custom.intro} />
            {custom.body}
          </main>
        </>
      ) : (
      <Sections plan={data.plan}>
      <section className="hero" id="top" aria-label={t('Welcome')}>
        {heroes[0] && <img src={heroes[0].url} alt="" style={at(heroes[0])} />}
        {menu}
        <div className="hero__in">
          <h1>
            {lines.map((l, i) => (
              <React.Fragment key={l}>
                {i === lines.length - 1 ? <Em text={l} word={emWord} /> : l}
                {i < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </h1>
          <p className={lede.length > 90 ? 'sub sub--long' : 'sub'}>{lede}</p>
          <div className="btns">
            <a className="btn" href="/visit" data-pop="visit">
              {t('Plan your visit')}
            </a>
            {latestLink && (
              <a className="btn" {...latestLink}>
                {t('Watch the message')}
              </a>
            )}
          </div>
        </div>
      </section>

      <section id="about">
        <div className="wrap rows">
          <div className="row">
            <div className="tx">
              <h2>
                {t('Welcome to')} {church.name}
              </h2>
              {church.about.paragraphs.slice(0, 1).map((p) => (
                <p key={p}>{t(p)}</p>
              ))}
              <p className="it">{t('Come as you are. The coffee is already on.')}</p>
              {leaders.length > 0 && (
                <a className="btn" href={hp('#pastors')}>
                  {t('Meet our pastors')}
                </a>
              )}
            </div>
            <div className="pic">{aboutPic && <img src={aboutPic.url} alt={aboutPic.alt} loading="lazy" style={at(aboutPic)} />}</div>
          </div>
          <div className="row row--flip">
            <div className="tx">
              <h2>{h('We’d be glad to pray with you', 'you')}</h2>
              <p>{t('Our prayer team reads every request the day it comes in, and nothing is shared without your say-so.')}</p>
              <p className="it">{t('Tell us what’s on your heart.')}</p>
              <a className="btn" href="/prayer" data-pop="prayer">
                {t('Ask for prayer')}
              </a>
            </div>
            <div className="pic">{prayerPic && <img src={prayerPic.url} alt={prayerPic.alt} loading="lazy" style={at(prayerPic)} />}</div>
          </div>
        </div>
      </section>

      {info.services.length > 0 && (
        <section className="times" id="times">
          {timesPic && <img src={timesPic.url} alt="" loading="lazy" style={at(timesPic)} />}
          <div className="wrap center">
            <h2>{h('Gather with us this week', 'week')}</h2>
            <div className="cards3" data-n={Math.min(info.services.length, 3)}>
              {info.services.slice(0, 3).map((s, i) => (
                <article className="tcard" key={s.name}>
                  {s.day && <small>{t(`${s.day}s`)}</small>}
                  <h3>{s.time}</h3>
                  <p>
                    <b>{t(s.name)}</b>
                    {s.note && <i>{t(s.note)}</i>}
                  </p>
                  {i === 0 ? (
                    <a className="btn btn--sm" href="/visit" data-pop="visit">
                      {t('Plan a visit')}
                    </a>
                  ) : (
                    <button className="btn btn--sm" type="button" data-pop="ministry" data-what={t(s.name)}>
                      {t('Join us')}
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="evsec" id="events">
        <div className="panel">
          <h2 className="center">{h('On the calendar', 'calendar')}</h2>
          {shown.length ? (
            <div className="evs" data-n={shown.length}>
              {shown.map((e, i) => {
                const p = eventPic(e, i)
                const d = fmt(lang, e.date)
                return (
                  <article className="ev" key={e.id}>
                    {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                    <h3>{e.title}</h3>
                    <p>{[`${d.weekday}, ${d.long}`, e.time].filter(Boolean).join(' · ')}</p>
                    {e.location && <p>{e.location}</p>}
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
              })}
            </div>
          ) : (
            <p className="lead center">{t('Nothing on the calendar this week. Check back soon.')}</p>
          )}
        </div>
      </section>

      {ministries.length > 0 && (
        <section className="minsec" id="ministries">
          <div className="wrap center">
            <h2>{h('A place at the table for everyone', 'everyone')}</h2>
            <p className="lead">{t('Every age and stage has somewhere to belong.')}</p>
            <div className="mins">
              {ministries.map((m, i) => {
                const a = ministryAction(m.name)
                const p = ministryPic(m, i)
                return (
                  <article className="min" key={m.id}>
                    {p && <img src={p.url} alt={p.alt} loading="lazy" style={at(p)} />}
                    <h3>{t(m.name)}</h3>
                    {m.tagline && <p>{m.tagline}</p>}
                    {m.meets && <p className="when">{m.meets}</p>}
                    <button className="btn btn--sm" type="button" data-pop={a.kind} data-what={m.name}>
                      {t(a.label)}
                    </button>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {latest && (
        <section className="watch" id="watch">
          <div className="wrap">
            <h2 className="center">{h('Watch and listen', 'listen')}</h2>
            <p className="lead center">{t('Missed a Sunday, or want to hear it again? Every message is posted here.')}</p>
            <div className="vrows">
              {library.map((s, i) => {
                const link = sermonLink(s)
                const p = thumb(s, i)
                return (
                  <div className="vrow" key={s.id}>
                    <div>
                      <small>{[s.series, fmt(lang, s.date).long].filter(Boolean).join(' · ')}</small>
                      <h3>{s.title}</h3>
                      <p>{by(s)}</p>
                      {link && (
                        <a className="btn btn--sm" {...link}>
                          {t('Watch the message')}
                        </a>
                      )}
                    </div>
                    {link ? (
                      <a className="vthumb" {...link} aria-label={`${t('Watch the message')}: ${s.title}`} tabIndex={-1}>
                        {p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}
                        <span>
                          <PlayIcon />
                        </span>
                      </a>
                    ) : (
                      <div className="vthumb">{p && <img src={p.url} alt="" loading="lazy" style={at(p)} />}</div>
                    )}
                  </div>
                )
              })}
            </div>
            {on.library && (
              <>
                <hr className="rule" />
                <div className="center">
                  <a className="btn btn--dark" href="/watch">
                    {t('All sermons')}
                  </a>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {leaders.length > 0 && (
        <section id="pastors">
          <div className="wrap center">
            <h2>{h('Meet our pastors', 'pastors')}</h2>
            <p className="lead">{t('Say hi after service. They’ll probably remember your name by week two.')}</p>
            <div className="team" data-n={Math.min(leaders.length, 3)}>
              {leaders.map((l, i) => {
                const pos = sample ? church.pastors[i]?.photo?.at : undefined
                return (
                  <article key={l.id}>
                    {l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={pos ? { objectPosition: pos } : undefined} /> : <div className="noph" aria-hidden="true" />}
                    <h3>{l.name}</h3>
                    <small>{t(l.title)}</small>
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
          </div>
        </section>
      )}

      <section className="steps" id="steps">
        <div className="wrap center">
          <h2>{h('Take a next step', 'step')}</h2>
          <p className="lead">{t('Each takes about two minutes, and a real person reads every one.')}</p>
          <ol>
            {steps.map(([kind, href, title, text, label], i) => (
              <li key={kind}>
                <span>{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <a className="btn btn--sm" href={href} data-pop={kind}>
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="visit" id="visit">
        {visitPic && <img src={visitPic.url} alt="" loading="lazy" style={at(visitPic)} />}
        <div className="wrap">
          <h2>{h('We’ll save you a seat', 'seat')}</h2>
          <p className="lead">{t('Look for the welcome team at the door. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat.')}</p>
          <LanternVisitForm services={serviceOptions} />
        </div>
      </section>
      </Sections>
      )}

      <footer>
        <div className="wrap">
          <div className="foot">
            {logo ? <img className="flogo" src={logo} alt={church.name} loading="lazy" /> : <b className="wordmark">{church.name}</b>}
            <div>
              {info.givingLink && (
                <a className="btn" href={info.givingLink} target="_blank" rel="noopener">
                  {t('Give online')}
                </a>
              )}
              <h4>{t('Phone')}</h4>
              <p>
                <a href={info.phoneHref}>{info.phone}</a>
              </p>
              {info.email && (
                <>
                  <h4>{t('Email')}</h4>
                  <p>
                    <a href={`mailto:${info.email}`}>{info.email}</a>
                  </p>
                </>
              )}
              <h4>{t('Location')}</h4>
              <p>
                <a href={info.mapLink} target="_blank" rel="noopener">
                  {info.street}, {info.cityLine}
                </a>
              </p>
            </div>
            {x.socials.length > 0 && (
              <div className="socials">
                {x.socials.map(([name, url]) => (
                  <a key={name} href={url} target="_blank" rel="noopener" aria-label={name}>
                    <SocialIcon name={name} />
                  </a>
                ))}
              </div>
            )}
          </div>
          <small>
            {demo ? (
              <>
                {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional. Photos are AI-generated.')} <a href="/admin">{t('Try the staff dashboard')}</a>
              </>
            ) : (
              <>
                © {new Date().getFullYear()} {church.name} · <a href="/admin">{t('Staff sign-in')}</a>
              </>
            )}
          </small>
        </div>
        <FooterSocial />
      </footer>

      <LanternBehaviors services={serviceOptions} fullSermons={on.library} root=".he" />
    </div>
  )
}
