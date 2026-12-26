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
import './meadow.css'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { OwnStyle } from './OwnStyle'
import { FooterSocial } from '@/looks/FooterSocial'

/**
 * The Meadow design, with its own layout: a floating menu pill, a header that fills the window with round
 * photos that take turns changing around a centered headline, green hills between sections, ministries with
 * circle photos, calendar dates as stones on a dotted path, and a sermon card that plays in a pop-up.
 *
 * It shares its pop-up forms and video pop-up with Lantern (LanternClient.tsx). Every pop-up button is also a
 * normal link to the full page. Content comes from the church's identity (src/churches) and the back office.
 */
type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }
const at = (p: Pic | null) => (p?.at ? { objectPosition: p.at } : undefined)

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { month: o({ month: 'short' }), day: o({ day: 'numeric' }), weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }) }
}
const embed = (url: string) => {
  const yt = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`
  return ''
}
const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w) && !/^(and|of|the|for|y|de|la|el)$/i.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

const ministryAction = (name: string): { kind: 'kids' | 'ministry'; label: string } => {
  if (/kid|child|youth|student|nursery|little|teen/i.test(name)) return { kind: 'kids', label: 'Sign up' }
  if (/team/i.test(name)) return { kind: 'ministry', label: 'Join the team' }
  if (/outreach|serve|pantry|mission|care|neighbor/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}

/** A heading with one word under the yellow highlighter: the last word, or the word at `i`. */
function Marked({ text, i = -1 }: { text: string; i?: number }) {
  const words = text.split(' ')
  const k = i < 0 ? words.length - 1 : Math.min(i, words.length - 1)
  const m = words[k].match(/^(.*?)([.!?,]*)$/) ?? [words[k], words[k], '']
  return (
    <>
      {words.slice(0, k).join(' ')}
      {k > 0 ? ' ' : ''}
      <span className="hl">{m[1]}</span>
      {m[2]}
      {k < words.length - 1 ? ` ${words.slice(k + 1).join(' ')}` : ''}
    </>
  )
}

const Hill = ({ fill, flip, d }: { fill: string; flip?: boolean; d?: number }) => (
  <svg className="hill" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
    <path
      d={
        flip
          ? 'M0 0v34c170 34 330 40 520 14S850 4 1040 30s270 44 400 22V0z'
          : d === 2
            ? 'M0 80V40c160-30 340-34 520-8s340 40 520 14 280-36 400-16v50z'
            : 'M0 80V46C180 6 330 4 520 30s330 44 520 18 270-44 400-22v54z'
      }
      fill={fill}
    />
  </svg>
)
const ICONS = [
  <path key="a" d="M8 3l4 2 4-2 5 4-3 3-2-1v11H8V9L6 10 3 7z" />,
  <path key="b" d="M12 20s-7-4.400-7-10a4 4 0 017-2.400A4 4 0 0119 10c0 5.600-7 10-7 10z" />,
  <path key="c" d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 15c0-3 2.500-5 7-5 0 3.500-2.500 5-7 5z" />,
]

export function Meadow({ data, on, extras: x, t, lang, custom, shared }: { look: LookDef; data: HomeData; on: LookOn; extras: LookExtras; t: T; lang: Lang; custom?: OwnPageParts; /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */ shared?: React.ReactNode }) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  // On the demo, a sample church shows the photos saved with it. A church's own site shows what staff uploaded.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const pool = (saved?.heroes.length ? saved.heroes : [...photos.heroes, ...photos.gallery, photos.visit]).map(pic).filter((p): p is Pic => Boolean(p))
  const pebble = (i: number) => pool[i % Math.max(pool.length, 1)] ?? null
  const aboutPic = pic(saved?.about) ?? pic(photos.gallery[0])
  const insetPic = pic(saved?.aboutInset) ?? pic(photos.gallery[1])
  const sermonPic = pic(saved?.sermon) ?? pic(photos.sermon)

  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const when = sunday ? `${sunday.day ? t(`${sunday.day}s`) : t(sunday.name)} ${t('at')} ${sunday.time}` : t('Sundays')
  const lines = church.headline.map((l) => t(l))

  const library = (x.library.length ? x.library : sermons).slice(0, 12)
  const latest = library[0]
  const older = library.slice(1)
  const by = (s: { preacher: string; scripture: string; date: string }, withDate = true) =>
    [s.preacher, s.scripture, withDate ? fmt(lang, s.date).long : ''].filter(Boolean).join(' · ')
  const sermonLink = (s: { id: string; title: string; video: string; preacher: string; scripture: string; date: string }) => {
    const src = s.video ? embed(s.video) : ''
    const href = on.library ? `/watch?s=${s.id}` : s.video
    if (!href) return null
    return { href, ...(src ? { 'data-video': src, 'data-title': s.title, 'data-by': by(s) } : on.library ? {} : { target: '_blank', rel: 'noopener' }) }
  }
  const latestLink = latest ? sermonLink(latest) : null

  const shown = events.slice(0, 4)
  const initials = (n: string) => n.replace(/^(Pastors?|Rev\.|Dr\.)\s+/, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')
  const nav: Array<[string, string]> = [
    ['#about', 'About'],
    ['#ministries', 'Ministries'],
    ['#calendar', 'Calendar'],
    ['#sermon', 'Sermons'],
    ['#visit', 'Visit'],
  ]
  const steps: Array<[string, string, string, string]> = [
    ['visit', '/visit', t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['member', '/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['salvation', '/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const place = `${church.short} · ${city} ·`
  const stamp = (place.length < 28 ? `${t('Welcome to')} ${place}` : place).toUpperCase()
  const peb = (cls: string, i: number, decor?: boolean) => {
    const p = pebble(i)
    return <div className={`peb ${cls} js-pebble`}>{p && <img className="on" src={p.url} alt={decor ? '' : p.alt} style={at(p)} />}</div>
  }

  // On a shared page the in-page links go back to the home page.
  const hp = (h: string) => (shared && h.startsWith('#') ? `/${h}` : h)
  return (
    <div className="mw">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.meadow} precedence="default" />

      {announcement && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}
      <header className="nav nav--float">
        <div className="nav__in">
          <a className="nav__logo" href="/" aria-label={`${church.name} ${t('home')}`}>
            {church.logo.onLight ? <img src={church.logo.onLight} alt={church.name} /> : <span>{church.short}</span>}
          </a>
          <nav aria-label={t('Primary')}>
            {nav.map(([h, l]) => (
              <a key={h} href={hp(h)}>
                {t(l)}
              </a>
            ))}
            {data.pages.map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                {p.title}
              </a>
            ))}
          </nav>
          <div className="nav__end">
            {on.spanish && (
              <a className="langsw" href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
                {lang === 'es' ? 'English' : 'Español'}
              </a>
            )}
            {info.givingLink && (
              <a className="btn btn--sun btn--sm" href={info.givingLink}>
                {t('Give')}
              </a>
            )}
            <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
        <nav className="mobile" aria-label={t('Mobile')}>
          {nav.map(([h, l]) => (
            <a key={h} href={hp(h)}>
              {t(l)}
            </a>
          ))}
          {data.pages.map((p) => (
            <a key={p.slug} href={`/${p.slug}`}>
              {p.title}
            </a>
          ))}
        </nav>
      </header>

      {shared ? (
        shared
      ) : custom ? (

        <>

          <OwnHead title={custom.title} intro={custom.intro} />

          {custom.body}

        </>

      ) : (

      <Sections plan={data.plan}>
      <section className="hero" id="top" aria-label={t('Welcome')} data-pool={JSON.stringify(pool.map((p) => [p.url, p.at ?? '', p.alt]))}>
        <div className="hero__g">
          <div className="hero__ph hero__ph--l" aria-hidden="true">
            {peb('p1', 0, true)}
            {peb('p2', 1, true)}
          </div>
          <div className="hero__tx">
            <p className="eyebrow">
              {when} · {city}
            </p>
            <h1>
              {lines.map((l, i) => (
                <React.Fragment key={l}>
                  {i > 0 && <br />}
                  {i === 0 ? <Marked text={l} /> : l}
                </React.Fragment>
              ))}
            </h1>
            <p className="lede">{t(church.lede)}</p>
            <div className="btns">
              <a className="btn" href="/visit" data-pop="visit">
                {t('Plan your visit')}
              </a>
              <a className="btn btn--line" href={hp('#sermon')}>
                {t('Watch a message')}
              </a>
            </div>
          </div>
          <div className="hero__ph hero__ph--r">
            {peb('p3', 2)}
            {peb('p4', 3)}
          </div>
        </div>
        <div>
          <Hill fill="var(--green)" />
          <div className="times">
            <ul>
              {info.services.slice(0, 3).map((s) => (
                <li key={s.name + s.time}>
                  <b>
                    <span>{s.day ? t(`${s.day}s`) : t(s.name)}</span> <span>{s.time}</span>
                  </b>
                  {s.day ? t(s.name) : ''}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="about">
        <div className="wrap">
          <div className="about__g">
            <div className="about__ph">
              <div className="peb big">{aboutPic && <img src={aboutPic.url} alt={aboutPic.alt} loading="lazy" style={at(aboutPic)} />}</div>
              <div className="peb small">{insetPic && <img src={insetPic.url} alt={insetPic.alt} loading="lazy" style={at(insetPic)} />}</div>
              <svg className="stamp" viewBox="0 0 132 132" aria-hidden="true">
                <circle cx="66" cy="66" r="66" fill="var(--sun)" />
                <defs>
                  <path id="mw-ring" d="M66 66m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
                </defs>
                <text fontFamily="var(--fb)" fontWeight="800" fontSize="10.5" fill="var(--ink)">
                  <textPath href="#mw-ring" textLength="282" lengthAdjust="spacing">
                    {stamp}
                  </textPath>
                </text>
                <path d="M66 44c-9 8-11 20 0 30 11-10 9-22 0-30zM66 74v16" fill="none" stroke="var(--green)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="about__tx">
              <p className="eyebrow">{t('About {short}')}</p>
              <h2>
                <Marked text={t(church.about.title)} />
              </h2>
              {church.about.paragraphs.map((p) => (
                <p key={p}>{t(p)}</p>
              ))}
              <div className="btns">
                <a className="btn" href="/visit" data-pop="visit">
                  {t('Plan your visit')}
                </a>
                <a className="btn btn--line" href={hp('#pastors')}>
                  {t('Meet our team')}
                </a>
              </div>
            </div>
          </div>
          {church.reasons?.length ? (
            <ul className="promise">
              {church.reasons.slice(0, 3).map((r, i) => (
                <li key={r.title}>
                  <i aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {ICONS[i % ICONS.length]}
                    </svg>
                  </i>
                  <b>{t(r.title)}</b>
                  <span>{t(r.text)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section className="min" id="ministries">
        <Hill fill="var(--bg2)" d={2} />
        <div className="wrap">
          <div className="head">
            <p className="eyebrow">{t('Ministries')}</p>
            <h2>
              <Marked text={t('Find your people')} />
            </h2>
            <p>{t('Every age and stage has a place to plug in.')}</p>
          </div>
          <div className="min__g">
            {ministries.map((m) => {
              const a = ministryAction(m.name)
              return (
                <article key={m.id}>
                  {/* A round picture this small cannot hold a name, so a ministry with no photo shows its initials. */}
                  {m.photo && m.photo.url.startsWith('data:image/svg') ? (
                    <div className="peb peb--i" aria-hidden="true">{initials(m.name)}</div>
                  ) : (
                    <div className="peb">{m.photo && <img src={m.photo.url} alt={m.photo.alt} loading="lazy" />}</div>
                  )}
                  <h3>{t(m.name)}</h3>
                  <small>{m.meets}</small>
                  <p>{m.tagline}</p>
                  <button className="btn btn--sm" type="button" data-pop={a.kind} data-what={m.name}>
                    {t(a.label)}
                  </button>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="cal" id="calendar">
        <div className="wrap">
          <div className="head">
            <p className="eyebrow">{t('Calendar')}</p>
            <h2>
              <Marked text={t('Coming up')} />
            </h2>
            <p>{t('Come to one thing. Meet a few people. See how it feels.')}</p>
          </div>
          {shown.length ? (
            <div className="path" data-n={shown.length}>
              {shown.map((e) => {
                const d = fmt(lang, e.date)
                return (
                  <article key={e.id}>
                    <div className="stone">
                      {d.month}
                      <b>{d.day}</b>
                    </div>
                    <div className="card">
                      <small>{[d.weekday, e.time].filter(Boolean).join(' · ')}</small>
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
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="none">{t('Nothing on the calendar this week. Check back soon.')}</p>
          )}
        </div>
      </section>

      {latest && (
        <section className="ser" id="sermon">
          <div className="wrap">
            <div className="ser__box">
              {latestLink ? (
                <a className="player" {...latestLink} aria-label={`${t('Watch the message')}: ${latest.title}`}>
                  {sermonPic && <img src={sermonPic.url} alt="" loading="lazy" />}
                  <span aria-hidden="true">
                    <svg width="32" height="32" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" fill="currentColor" />
                    </svg>
                  </span>
                </a>
              ) : (
                <div className="player">{sermonPic && <img src={sermonPic.url} alt={sermonPic.alt} loading="lazy" />}</div>
              )}
              <div>
                <p className="eyebrow">
                  {t('Latest sermon')} · {fmt(lang, latest.date).long}
                </p>
                <h2>{latest.title}</h2>
                <p className="ser__by">{by(latest, false)}</p>
                {older.length > 0 && (
                  <ul className="js-sermons" id="mw-sermons">
                    {older.map((s, i) => {
                      const link = sermonLink(s)
                      return (
                        <li key={s.id} className={i > 1 ? 'more' : undefined} hidden={i > 1}>
                          {link ? <a {...link}>{s.title}</a> : <b>{s.title}</b>}
                          <span>{fmt(lang, s.date).long}</span>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <div className="btns">
                  {latestLink && (
                    <a className="btn btn--sun" {...latestLink}>
                      {t('Watch the message')}
                    </a>
                  )}
                  {older.length > 2 && (
                    <button className="btn btn--line js-more" type="button" aria-expanded="false" aria-controls="mw-sermons" data-more={t('All sermons')} data-less={t('Show fewer')}>
                      {t('All sermons')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="steps" id="steps">
        <Hill fill="var(--bg2)" flip />
        <div className="wrap">
          <div className="head">
            <p className="eyebrow">{t('Next steps')}</p>
            <h2>
              <Marked text={t('Take a next step')} />
            </h2>
            <p>{t('Each takes about two minutes, and a real person reads every one.')}</p>
          </div>
          <div className="steps__g">
            {steps.map(([kind, href, title, text], i) => (
              <article key={kind}>
                <i aria-hidden="true">{i + 1}</i>
                <h3>{title}</h3>
                <p>{text}</p>
                <a className="btn btn--sm" href={href} data-pop={kind} aria-label={`${t('Start')}: ${title}`}>
                  {t('Start')}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {leaders.length > 0 && (
        <section className="team" id="pastors">
          <div className="wrap">
            <div className="head">
              <p className="eyebrow">{t('Our team')}</p>
              <h2>
                <Marked text={t('Say hi after service')} i={lang === 'en' ? 1 : -1} />
              </h2>
              <p>{t('They’ll probably remember your name by week two.')}</p>
            </div>
            <div className="team__g" data-n={Math.min(leaders.length, 3)}>
              {leaders.map((l, i) => {
                const pos = sample ? church.pastors[i]?.photo?.at : undefined
                return (
                  <article key={l.id}>
                    <div className="ph peb">{l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={pos ? { objectPosition: pos } : undefined} /> : <span aria-hidden="true">{initials(l.name)}</span>}</div>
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

      <section className="visit" id="visit">
        <div className="wrap">
          <div className="visit__box">
            <div className="visit__tx">
              <p className="eyebrow">{t('Your first Sunday')}</p>
              <h2>
                <Marked text={t('We’ll save you a seat.')} />
              </h2>
              <p>{t('Park anywhere in the front lot and look for the welcome team. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat. Services last about 75 minutes.')}</p>
              <p>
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
            <LanternVisitForm services={serviceOptions} />
          </div>
        </div>
      </section>

      </Sections>

      )}
      <footer>
        <Hill fill="var(--ink)" />
        <div className="wrap">
          <div className="foot">
            <div>
              <a className="flogo" href="/">
                {church.logo.onDark ? <img src={church.logo.onDark} alt={church.name} loading="lazy" /> : church.name}
              </a>
              <p>
                {info.street} · {info.cityLine}
                <br />
                {info.phone}
              </p>
            </div>
            <div>
              <h4>{t('Church')}</h4>
              <a href={hp('#about')}>{t('About')}</a>
              <a href={hp('#pastors')}>{t('Our team')}</a>
              <a href={on.library ? '/watch' : hp('#sermon')}>{t('Sermons')}</a>
              {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
              <a href="/admin">{t('Staff sign-in')}</a>
            </div>
            <div>
              <h4>{t('Get involved')}</h4>
              <a href={hp('#ministries')}>{t('Ministries')}</a>
              <a href={hp('#calendar')}>{t('Calendar')}</a>
              {on.sundays && <a href="/serve">{t('Serve on a team')}</a>}
              <a href="/member">{t('Become a member')}</a>
            </div>
            <div>
              <h4>{t('Connect')}</h4>
              <a href="/visit">{t('Plan a visit')}</a>
              {on.guestCare && <a href="/connect">{t('Connect card')}</a>}
              <a href="/prayer">{t('Prayer request')}</a>
              {info.givingLink && <a href={info.givingLink}>{t('Give online')}</a>}
            </div>
          </div>
          {demo && (
            <small>
              {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional.')}{' '}
              <a href="/admin">{t('Try the staff dashboard')}</a>
            </small>
          )}
        </div>
      <FooterSocial />
</footer>

      <LanternBehaviors services={serviceOptions} fullSermons={on.library} root=".mw" />
    </div>
  )
}
