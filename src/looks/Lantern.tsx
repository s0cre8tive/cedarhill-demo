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
import './lantern.css'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { OwnStyle } from './OwnStyle'
import { FooterSocial } from '@/looks/FooterSocial'
import { srcSet } from '@/lib/srcset'

/**
 * The Lantern design, with its own layout: a header that fills the window with a rotating arched photo, a navy
 * About band whose photo curves into the next section, and buttons that open short pop-up forms so a visitor
 * can act without leaving the page. Every pop-up button is also a normal link to the full page (/visit,
 * /prayer, the event's page), which is what opens without JavaScript and what a QR code or email can point to.
 *
 * Content comes from the same places as the other designs: the church's identity (src/churches) and the back office.
 */
type Pic = { url: string; alt: string; at?: string }
const pic = (p: ChurchPhoto | Photo | null | undefined): Pic | null =>
  !p ? null : 'src' in p ? { url: p.src, alt: p.alt, at: p.at } : { url: p.url, alt: p.alt }

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { short: o({ month: 'short', day: 'numeric' }), weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }) }
}

/** A YouTube or Vimeo address as a player address, so the sermon can play in a pop-up. Anything else opens in a new tab. */
const embed = (url: string) => {
  const yt = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1`
  return ''
}

/** What a ministry's button says and which pop-up it opens, going by the ministry's name. */
const ministryAction = (name: string): { kind: 'kids' | 'ministry'; label: string } => {
  if (/kid|child|youth|student|nursery|little|teen/i.test(name)) return { kind: 'kids', label: 'Sign up' }
  if (/team/i.test(name)) return { kind: 'ministry', label: 'Join the team' }
  if (/outreach|table|pantry|mission|care|neighbor/i.test(name)) return { kind: 'ministry', label: 'Volunteer' }
  return { kind: 'ministry', label: 'I’m interested' }
}

const Lamp = () => (
  <svg width="34" height="34" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
    <path d="M24 3v7M8 12l5 5M40 12l-5 5M3 27h7M45 27h-7" />
    <path d="M17 44h14l2-16a9 9 0 10-18 0z" />
  </svg>
)

export function Lantern({ data, on, extras: x, t, lang, custom, shared }: { look: LookDef; data: HomeData; on: LookOn; extras: LookExtras; t: T; lang: Lang; custom?: OwnPageParts; /** A shared page (a form, an event, a sermon, an article) shown inside this design's own menu and footer. */ shared?: React.ReactNode }) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  // On the demo, a sample church shows the photos saved with it. A church's own site shows what staff uploaded.
  const sample = demo && church.slug !== 'cedar' && !church.fromSetup
  const saved = sample ? church.photos : undefined
  const heroes = (saved?.heroes.length ? saved.heroes : photos.heroes).map(pic).filter((p): p is Pic => Boolean(p))
  const aboutPic = pic(saved?.about) ?? pic(photos.gallery[0])
  const spare = [photos.gallery[1], photos.gallery[2], photos.visit]

  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const when = sunday ? `${sunday.day ? t(`${sunday.day}s`) : t(sunday.name)} ${t('at')} ${sunday.time}` : t('Sundays')
  const band = `${church.name} ◆ ${when} ◆ ${info.street} ◆ `

  // Headline: block capitals, with the last word hand-lettered.
  const lines = church.headline.map((l) => t(l))
  const lastLine = (lines.pop() ?? '').replace(/[.!]$/, '').split(' ')
  const word = lastLine.pop() ?? ''
  if (lastLine.length) lines.push(lastLine.join(' '))

  const library = (x.library.length ? x.library : sermons).slice(0, 12)
  const latest = library[0]
  const older = library.slice(1)
  const preacher = latest ? leaders.find((l) => latest.preacher && l.name.includes(latest.preacher.replace(/^(Pastors?|Rev\.|Dr\.)\s+/, ''))) : undefined
  // The preacher's portrait when they are one of the pastors shown below; otherwise a photo that fits any sermon.
  const sermonPic = pic(preacher?.photo) ?? pic(sample ? church.reasons?.[0]?.photo : null) ?? pic(photos.sermon)
  const by = (s: { preacher: string; scripture: string; date: string }, withDate = true) =>
    [s.preacher, s.scripture, withDate ? fmt(lang, s.date).long : ''].filter(Boolean).join(' · ')
  // A sermon link plays in the pop-up when it can; otherwise it goes to the sermon page or the video itself.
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
    ['#about', 'About us'],
    ['#ministries', 'Ministries'],
    ['#calendar', 'Calendar'],
    ['#sermon', 'Sermons'],
    ['#visit', 'Visit'],
  ]
  const steps: Array<[string, string, string, string]> = [
    ['visit', '/visit', t('Plan a visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['member', '/member', t('Make it home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['salvation', '/salvation', t('I said yes'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['prayer', '/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const serviceOptions = info.services.map((s) => `${s.day ? `${t(s.day)} ` : ''}${s.time}${s.day ? '' : ` · ${t(s.name)}`}`)
  const logo = (cls: string, lazy?: boolean) =>
    church.logo.onDark ? <img src={church.logo.onDark} alt={church.name} loading={lazy ? 'lazy' : undefined} /> : <span className={cls}>{church.name}</span>

  // On a shared page the in-page links go back to the home page.
  const hp = (h: string) => (shared && h.startsWith('#') ? `/${h}` : h)
  return (
    <div className="ln">
      <OwnStyle church={church} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS.lantern} precedence="default" />

      {announcement && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}
      <header className="nav">
        <div className="nav__in">
          <a className="nav__logo" href="/" aria-label={`${church.name} ${t('home')}`}>
            {logo('')}
          </a>
          <nav className="nav__links" aria-label={t('Primary')}>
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
              <a className="btn btn--glow" href={info.givingLink}>
                {t('Give')}
              </a>
            )}
            <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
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
      <section className="hero" id="top" aria-label={t('Welcome')}>
        <div className="hero__g">
          <div className="hero__tx">
            <h1>
              {lines.map((l) => (
                <span key={l}>{l}</span>
              ))}
              <span className={`script${word.length > 9 ? ' script--long' : ''}`}>{word}</span>
            </h1>
            <p>{t(church.lede)}</p>
            <div className="btns">
              <a className="btn" href="/visit" data-pop="visit">
                {t('Plan your visit')}
              </a>
              <a className="btn" href={hp('#sermon')}>
                {t('This Sunday’s message')}
              </a>
            </div>
          </div>
          <div className="hero__ph">
            <div id="ln-slides" className="js-slides">
              {heroes.map((p, i) => (
                <img key={p.url} className={i === 0 ? 'on' : undefined} src={p.url} srcSet={srcSet(p.url)} sizes="100vw" fetchPriority={i === 0 ? 'high' : undefined} alt={p.alt} style={p.at ? { objectPosition: p.at } : undefined} />
              ))}
            </div>
          </div>
        </div>
        {church.band !== false && (
          <div className="band" aria-hidden="true">
            <span>{band.repeat(6)}</span>
          </div>
        )}
      </section>

      <section className="about" id="about">
        <div className="about__g">
          <div className="about__ph">{aboutPic && <img src={aboutPic.url} alt={aboutPic.alt} loading="lazy" />}</div>
          <div className="about__tx">
            <h2 className="wide">{t(church.about.title)}</h2>
            <Lamp />
            {church.about.paragraphs.map((p) => (
              <p key={p}>{t(p)}</p>
            ))}
            <p className="join">
              {t('Join us on {when} at {where}.').replace('{when}', when).replace('{where}', `${info.street}, ${city}`)}
            </p>
            <div className="btns">
              <a className="btn" href={hp('#pastors')}>
                {t('Our pastors')}
              </a>
              <a className="btn" href="/visit" data-pop="visit">
                {t('Plan your visit')}
              </a>
            </div>
          </div>
        </div>
      </section>

      {church.reasons?.length ? (
        <section className="why">
          <div className="wrap">
            <div className="pair">
              <span className="script">{t('Why')}</span>
              <h2 className="wide">{church.name}</h2>
            </div>
            <div className="why__g">
              <div className="why__l">
                <i aria-hidden="true">✳</i>
                <h3 className="wide">{t('{short} means')}</h3>
              </div>
              <div>
                {church.reasons.map((r, i) => {
                  const p = pic(sample ? r.photo : null) ?? pic(spare[i]) ?? pic(r.photo)
                  return (
                    <div className="row" key={r.title}>
                      <div className="ph">{p && <img src={p.url} alt={p.alt} loading="lazy" />}</div>
                      <div>
                        <h3>{t(r.title)}</h3>
                        <p>{t(r.text)}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {ministries.length > 0 && (
        <section className="min" id="ministries">
          <div className="wrap">
            <span className="script">{t('Find your people')}</span>
            <h2 className="wide">{t('A place for every age')}</h2>
            <div className="min__g">
              {ministries.map((m) => {
                const a = ministryAction(m.name)
                return (
                  <article key={m.id}>
                    <h3>{t(m.name)}</h3>
                    <p>{m.tagline}</p>
                    <small>{m.meets}</small>
                    <button className="btn btn--glow" type="button" data-pop={a.kind} data-what={m.name}>
                      {t(a.label)}
                    </button>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}

      <section className="cal" id="calendar">
        <div className="wrap">
          <div className="pair">
            <span className="script">{t('Coming up')}</span>
            <h2 className="wide">{t('On the calendar')}</h2>
          </div>
          {shown.length ? (
            <div className="cal__g" data-n={shown.length}>
              {shown.map((e) => {
                const d = fmt(lang, e.date)
                return (
                  <article key={e.id}>
                    <small>{[d.weekday, e.time].filter(Boolean).join(' · ')}</small>
                    <b>{d.short}</b>
                    <h3>{e.title}</h3>
                    <p>{e.details}</p>
                    {e.signUp ? (
                      <a className="btn" href={`/events/${e.id}`} data-pop="event" data-what={e.title} data-id={e.id}>
                        {t('Sign up')}
                      </a>
                    ) : (
                      <a className="btn" href={`/events/${e.id}`}>
                        {t('Details')}
                      </a>
                    )}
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
        <section id="sermon">
          <div className="wrap arch">
            <div className="ph">{sermonPic && <img src={sermonPic.url} alt={sermonPic.alt} loading="lazy" style={sermonPic.at ? { objectPosition: sermonPic.at } : undefined} />}</div>
            <div>
              <p className="kick">
                {t('Latest sermon')} · {fmt(lang, latest.date).long}
              </p>
              <h2>{latest.title}</h2>
              <p>{by(latest, false)}</p>
              {older.length > 0 && (
                <ul id="ln-sermons" className="js-sermons">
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
                  <a className="btn" {...latestLink}>
                    {t('Watch the message')}
                  </a>
                )}
                {older.length > 2 && (
                  <button className="btn js-more" type="button" id="ln-more" aria-expanded="false" aria-controls="ln-sermons" data-more={t('All sermons')} data-less={t('Show fewer')}>
                    {t('All sermons')}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="steps" id="steps">
        <div className="wrap">
          <div className="pair">
            <span className="script">{t('Next')}</span>
            <h2 className="wide">{t('Steps')}</h2>
          </div>
          <div className="steps__g">
            {steps.map(([kind, href, title, text]) => (
              <article key={kind}>
                <h3>{title}</h3>
                <p>{text}</p>
                <a className="btn" href={href} data-pop={kind} aria-label={`${t('Start')}: ${title}`}>
                  {t('Start')}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {leaders.length > 0 && (
        <section className="clergy" id="pastors">
          <div className="wrap">
            <span className="script">{t('Meet')}</span>
            <h2 className="wide">{t('Our pastors')}</h2>
            <div className="clergy__g" data-n={Math.min(leaders.length, 3)}>
              {leaders.map((l, i) => {
                const at = sample ? church.pastors[i]?.photo?.at : undefined
                return (
                  <article key={l.id}>
                    <div className="ph">{l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={at ? { objectPosition: at } : undefined} /> : <span aria-hidden="true">{initials(l.name)}</span>}</div>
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

      <section className="visit" id="visit">
        <div className="wrap visit__g">
          <div>
            <span className="script">{t('We’ll save you a seat')}</span>
            <h2 className="wide">{t('At {short}')}</h2>
            <p>{t('Park anywhere in the front lot and look for the welcome team. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat. Services last about 75 minutes.')}</p>
            <p style={{ marginTop: 14 }}>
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
      </section>

      <section className="tri" aria-label={t('Quick links')}>
        <a href={hp('#about')}>{t('About us')}</a>
        <a href="/visit" data-pop="visit">
          {t('Plan a visit')}
        </a>
        {info.givingLink ? (
          <a href={info.givingLink}>{t('Give online')}</a>
        ) : (
          <a href="/prayer" data-pop="prayer">
            {t('Ask for prayer')}
          </a>
        )}
      </section>

      </Sections>

      )}
      <footer>
        <div className="wrap">
          <a className="flogo" href="/">
            {logo('', true)}
          </a>
          <div className="fcols">
            <div>
              <h4>{t('About us')}</h4>
              <a href={hp('#about')}>{t('Our story')}</a>
              <a href={hp('#pastors')}>{t('Our pastors')}</a>
              <a href="/admin">{t('Staff sign-in')}</a>
            </div>
            <div>
              <h4>{t('Next steps')}</h4>
              <a href="/visit">{t('Plan a visit')}</a>
              <a href="/member">{t('Become a member')}</a>
              <a href="/prayer">{t('Prayer request')}</a>
              {on.guestCare && <a href="/connect">{t('Connect card')}</a>}
            </div>
            <div>
              <h4>{t('Ministries')}</h4>
              {ministries.slice(0, 3).map((m) => (
                <a key={m.id} href={hp('#ministries')}>
                  {t(m.name)}
                </a>
              ))}
              {on.sundays && <a href="/serve">{t('Serve on a team')}</a>}
            </div>
            <div>
              <h4>{t('Messages')}</h4>
              <a href={on.library ? '/watch' : hp('#sermon')}>{t('Sermons')}</a>
              <a href={hp('#calendar')}>{t('Calendar')}</a>
              {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
              {info.givingLink && <a href={info.givingLink}>{t('Give')}</a>}
            </div>
          </div>
          <small>
            {[info.street, info.cityLine, info.phone].filter(Boolean).join(' · ')}
            {demo && (
              <>
                <br />
                {t('Demo site for Kingdom Kit. {church} and everyone named here are fictional. Photos are AI-generated.')}{' '}
                <a href="/admin">{t('Try the staff dashboard')}</a>
              </>
            )}
          </small>
        </div>
      <FooterSocial />
</footer>

      <LanternBehaviors services={serviceOptions} fullSermons={on.library} />
    </div>
  )
}
