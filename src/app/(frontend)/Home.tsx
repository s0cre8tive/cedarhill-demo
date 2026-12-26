'use client'

import { beliefsButton } from '@/churches/beliefs'
import React, { useEffect, useRef, useState } from 'react'
import { useLang, useT } from '@/lib/LangClient'
import { ConnectPopup } from './ConnectPopup'
import type { HomeData, Photo } from '@/lib/site'
import { Sections } from '@/looks/Sections'
import { OwnHead, type OwnPageParts } from '@/looks/Added'
import { HeroVideo } from '@/looks/HeroVideo'
import { OwnStyle } from '@/looks/OwnStyle'

const Arrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="M13 6l6 6-6 6" />
  </svg>
)
const Chevron = ({ left }: { left?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
  </svg>
)

const Img = ({ p, eager }: { p: Photo | null; eager?: boolean }) =>
  p ? <img src={p.url} alt={p.alt} loading={eager ? 'eager' : 'lazy'} /> : null

const fmtDate = (lang: string, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return {
    month: o({ month: 'short' }),
    day: o({ day: 'numeric' }),
    weekday: o({ weekday: 'long' }),
    long: o({ month: 'long', day: 'numeric' }),
  }
}

const youTubeThumb = (url: string) => {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null
}

const initials = (name: string) =>
  name
    .replace(/^(Pastor|Rev\.?|Dr\.?)\s+/i, '')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

function useReducedMotion() {
  const [r, setR] = useState(false)
  useEffect(() => {
    try {
      setR(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    } catch {}
  }, [])
  return r
}

function useScrollY(off: boolean) {
  const [y, setY] = useState(0)
  useEffect(() => {
    let raf = 0
    const on = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        setY(window.scrollY)
      })
    }
    window.addEventListener('scroll', on, { passive: true })
    on()
    return () => {
      window.removeEventListener('scroll', on)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])
  return off ? Math.min(y, 1) : y
}

type On = { guestCare: boolean; sundays: boolean; emailList: boolean; library: boolean; spanish?: boolean }
const ALL_ON: On = { guestCare: true, sundays: true, emailList: true, library: true }

export default function Home({ data, on = ALL_ON, custom, social }: { data: HomeData; on?: On; custom?: OwnPageParts; /** The church's social links for the footer, made on the server. */ social?: React.ReactNode }) {
  const t = useT()
  const lang = useLang()
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  const reduce = useReducedMotion()
  const y = useScrollY(reduce)
  const [menuOpen, setMenuOpen] = useState(false)

  // Header slideshow
  const slides = photos.heroes
  const [slide, setSlide] = useState(0)
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    if (reduce || !playing || slides.length < 2) return
    const t = setInterval(() => setSlide((s) => (s + 1) % slides.length), 6500)
    return () => clearInterval(t)
  }, [reduce, playing, slides.length])

  // Events slider
  const rail = useRef<HTMLDivElement | null>(null)
  const nudge = (dir: number) => {
    const el = rail.current
    if (!el) return
    const card = el.querySelector('.ev-card') as HTMLElement | null
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 360) + 24), behavior: reduce ? 'auto' : 'smooth' })
  }

  const sunday = info.services[0]
  const [latest, ...older] = sermons
  const latestArt = latest?.video ? youTubeThumb(latest.video) : null

  // With the sermon library (Cathedral) sermons open on the Watch page; without it they open on YouTube.
  const sermonHref = (s: { id: string | number; video?: string | null }) => (on.library ? `/watch?s=${s.id}` : s.video || '#watch')
  const sermonOut = on.library ? {} : { target: '_blank', rel: 'noopener' }

  const nav: Array<[string, string]> = [
    ['/#about', 'About'],
    ['/#ministries', 'Ministries'],
    ['/#events', 'Events'],
    [on.library ? '/watch' : '/#watch', 'Watch'],
    ...(on.sundays ? ([['/serve', 'Serve']] as Array<[string, string]>) : []),
    ['/visit', 'Visit'],
  ]

  const ctas: Array<[string, string, boolean]> = [
    ['/visit', t('Plan your visit'), true],
    [on.library ? '/watch' : '/#watch', t('Watch online'), false],
    ['/member', t('Get connected'), false],
  ]

  const steps: Array<[string, string, string]> = [
    ['/visit', t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]

  const solid = y > 40 || menuOpen

  return (
    <div className="ch">
      <OwnStyle church={church} />
      {announcement && (
        <div className="ann" role="region" aria-label={t('Announcement')}>
          <p>{announcement.message}</p>
          {announcement.linkUrl && <a href={announcement.linkUrl}>{announcement.linkText || t('Learn more')}</a>}
        </div>
      )}

      <header className={`nav${solid ? ' nav--solid' : ''}`}>
        <div className="nav__in">
          <a className="brand" href="/" aria-label={t('{church} home')}>
            {church.logo.onDark ? (
              <img className="brand__logo" src={church.logo.onDark} alt="" />
            ) : (
              <>
                <img src={church.logo.mark} alt="" width={44} height={44} />
                <span>{church.short}</span>
              </>
            )}
          </a>
          <nav className="nav__links" aria-label={t('Primary')}>
            {nav.map(([h, l]) => (
              <a key={h} href={h}>
                {t(l)}
              </a>
            ))}
            {data.pages.map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                {p.title}
              </a>
            ))}
          </nav>
          <div className="nav__cta">
            {on.spanish && (
              <a className="langsw" href={lang === 'es' ? '?lang=en' : '?lang=es'} lang={lang === 'es' ? 'en' : 'es'}>
                {lang === 'es' ? 'English' : 'Español'}
              </a>
            )}
            {info.givingLink && (
              <a className="btn btn--white btn--sm" href={info.givingLink} target="_blank" rel="noopener">
                {t('Give')}
              </a>
            )}
            <button className="nav__menu" type="button" aria-label={t('Menu')} aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d={menuOpen ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h10'} />
              </svg>
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="nav__mobile" aria-label={t('Mobile')}>
            {nav.map(([h, l]) => (
              <a key={h} href={h} onClick={() => setMenuOpen(false)}>
                {t(l)}
              </a>
            ))}
            {data.pages.map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                {p.title}
              </a>
            ))}
            {info.givingLink && <a href={info.givingLink}>{t('Give')}</a>}
          </nav>
        )}
      </header>

      {custom ? (

        <>

          <OwnHead title={custom.title} intro={custom.intro} />

          {custom.body}

        </>

      ) : (

      <Sections plan={data.plan}>
      {/* HERO — full-bleed photo slideshow */}
      <section className="hero" aria-label={t('Welcome')}>
        <div className="hero__media" style={{ transform: `translate3d(0, ${Math.round(y * 0.35)}px, 0)` }}>
          {slides.map((p, i) => (
            <div key={p.url + i} className={`hero__slide${i === slide ? ' is-on' : ''}`} aria-hidden={i !== slide}>
              <Img p={p} eager={i === 0} />
            </div>
          ))}
          {photos.heroVideo && <HeroVideo src={photos.heroVideo} />}
        </div>
        <div className="hero__shade" aria-hidden="true" />
        <div className="hero__in" style={{ opacity: reduce ? 1 : Math.max(0, 1 - y / 700) }}>
          <p className="hero__welcome">{t('Welcome to {church}')}</p>
          <h1>
            {church.headline.map((line) => (
              <span key={line}>{t(line)}</span>
            ))}
          </h1>
          <p className="hero__sub">{t(church.lede)}</p>
          <div className="hero__ctas">
            {ctas.map(([h, l, primary]) => (
              <a key={l} className={`btn ${primary ? 'btn--violet' : 'btn--glass'}`} href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noopener">
                {t(l)}
                {primary && <Arrow />}
              </a>
            ))}
          </div>
        </div>
        {slides.length > 1 && (
          <div className="hero__ctrl">
            <div className="hero__dots" role="tablist" aria-label={t('Header photos')}>
              {slides.map((p, i) => (
                <button key={i} type="button" role="tab" aria-selected={i === slide} aria-label={`Photo ${i + 1} of ${slides.length}`} onClick={() => setSlide(i)} className={i === slide ? 'is-on' : ''}>
                  <i style={{ animationPlayState: playing && !reduce ? 'running' : 'paused' }} />
                </button>
              ))}
            </div>
            {!reduce && (
              <button type="button" className="hero__pause" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  {playing ? (
                    <>
                      <rect x="6" y="5" width="4" height="14" rx="1" />
                      <rect x="14" y="5" width="4" height="14" rx="1" />
                    </>
                  ) : (
                    <path d="M8 5.5v13l11-6.5z" />
                  )}
                </svg>
              </button>
            )}
          </div>
        )}
      </section>

      {/* SERVICE TIMES */}
      <section className="times" aria-label={t('Service times')}>
        <div className="wrap times__in">
          <p className="times__lead">
            <b>{t('Join us this week')}</b>
            <span>
              {info.street}, {info.cityLine.split(',')[0]}
            </span>
          </p>
          <ul>
            {info.services.map((s) => (
              <li key={s.name + s.time}>
                <span>{s.day ? t(`${s.day}s`) : t(s.name)}</span>
                <b>{s.time}</b>
                <small>{t(s.name)}</small>
              </li>
            ))}
          </ul>
          <a className="btn btn--violet btn--sm" href="/visit">
            {t('Plan your visit')}
          </a>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="about">
        <div className="wrap about__in">
          <h2>{t(church.about.title)}</h2>
          <div className="about__text">
            {church.about.paragraphs.map((p) => (
              <p key={p}>{t(p)}</p>
            ))}
            <a className="link" href="#pastors">
              {t('Meet our pastors')}{' '}<Arrow />
            </a>
          </div>
        </div>
        <div className="wrap about__ph">
          {photos.gallery.map((p, i) => (
            <figure key={i}>
              <Img p={p} />
              {p?.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      </section>

      {/* EVENTS — sliding cards */}
      <section id="events" className="events">
        <div className="wrap">
          <div className="head">
            <h2>{t('Events')}</h2>
            {events.length > 1 && (
              <div className="rail-btns">
                <button type="button" onClick={() => nudge(-1)} aria-label={t('Previous events')}>
                  <Chevron left />
                </button>
                <button type="button" onClick={() => nudge(1)} aria-label={t('Next events')}>
                  <Chevron />
                </button>
              </div>
            )}
          </div>
          {events.length ? (
            <div className="rail" ref={rail} tabIndex={0} aria-label={t('Upcoming events')}>
              {events.map((e) => {
                const d = fmtDate(lang, e.date)
                return (
                  <article className="ev-card" key={e.id}>
                    <div className="ev-card__ph">
                      <Img p={e.image} />
                      <span className="ev-card__date">
                        <small>{d.month}</small>
                        <b>{d.day}</b>
                      </span>
                    </div>
                    <div className="ev-card__body">
                      {e.ministry && <p className="ev-card__min">{e.ministry}</p>}
                      <h3>{e.title}</h3>
                      <p className="ev-card__when">
                        {d.weekday}
                        {e.time ? `, ${e.time}` : ''}
                      </p>
                      {e.location && <p className="ev-card__where">{e.location}</p>}
                      {e.details && <p className="ev-card__details">{e.details}</p>}
                      {e.signUp ? (
                        <a className="link" href={`/events/${e.id}`}>
                          {t('Sign up')}{' '}<Arrow />
                        </a>
                      ) : (
                        e.link && (
                          <a className="link" href={e.link} target="_blank" rel="noopener">
                            {t('More information')}{' '}<Arrow />
                          </a>
                        )
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="empty">
              {t('Nothing special on the calendar this month. Join us')}{' '}{sunday ? `${sunday.day ? t(sunday.day + 's') : ''} ${t('at')} ${sunday.time}` : t('on Sunday')}.
            </p>
          )}
        </div>
      </section>

      {/* MINISTRIES — photo tiles */}
      {ministries.length > 0 && (
        <section id="ministries" className="ministries">
          <div className="wrap">
            <div className="head">
              <h2>{t('Find your people')}</h2>
              <p>{t('Every age and stage has a place to plug in.')}</p>
            </div>
            <div className="tiles">
              {ministries.map((m) => (
                <article className="tile" key={m.id}>
                  <Img p={m.photo} />
                  <div className="tile__shade" aria-hidden="true" />
                  <div className="tile__body">
                    <h3>{t(m.name)}</h3>
                    {m.tagline && <p className="tile__tag">{m.tagline}</p>}
                    {m.meets && <p className="tile__meets">{m.meets}</p>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* WATCH */}
      {latest && (
        <section id="watch" className="watch">
          <div className="wrap watch__in">
            <div className="watch__copy">
              <p className="watch__label">{t('Latest sermon')}</p>
              <h2>{latest.title}</h2>
              <p className="watch__by">
                {latest.preacher}
                {latest.scripture ? `, ${latest.scripture}` : ''} · {fmtDate(lang, latest.date).long}
              </p>
              {latest.summary && <p className="watch__sum">{latest.summary}</p>}
              <div className="watch__btns">
                {(on.library || latest.video) && (
                  <a className="btn btn--white" href={sermonHref(latest)} {...sermonOut}>
                    {latest.video ? t('Watch the sermon') : t('All messages')} <Arrow />
                  </a>
                )}
              </div>
              {older.length > 0 && (
                <ul className="watch__older" aria-label={t('Earlier sermons')}>
                  {older.map((s) => (
                    <li key={s.id}>
                      {on.library || s.video ? <a href={sermonHref(s)} {...sermonOut}>{s.title}</a> : <span>{s.title}</span>}
                      <time>{fmtDate(lang, s.date).long}</time>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <a className="watch__art" href={sermonHref(latest)} {...sermonOut} aria-label={`Watch ${latest.title}`}>
              {latestArt ? <img src={latestArt} alt="" loading="lazy" /> : <Img p={photos.sermon} />}
              <span className="watch__play" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              </span>
            </a>
          </div>
        </section>
      )}

      {/* NEXT STEPS */}
      <section className="steps">
        <div className="wrap">
          <div className="head">
            <h2>{t('Take a next step')}</h2>
            <p>{t('Each takes about two minutes, and a real person reads every one.')}</p>
          </div>
          <ul className="steps__list">
            {steps.map(([href, title, text]) => (
              <li key={href}>
                <a href={href}>
                  <b>{title}</b>
                  <span>{text}</span>
                  <i aria-hidden="true">
                    <Arrow />
                  </i>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* PASTORS */}
      {leaders.length > 0 && (
        <section id="pastors" className="pastors">
          <div className="wrap">
            <div className="head">
              <h2>{t('Our pastors')}</h2>
              <p>{t('Say hi after service. They’ll probably remember your name by week two.')}</p>
            </div>
            <div className="pastor-grid">
              {leaders.map((l, i) => (
                <article className="pastor" key={l.id}>
                  <div className={`pastor__ph pastor__ph--${(i % 3) + 1}`}>
                    {l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" /> : <span aria-hidden="true">{initials(l.name)}</span>}
                  </div>
                  <h3>{l.name}</h3>
                  {l.title && <p className="pastor__title">{l.title}</p>}
                  {l.bio && <p className="pastor__bio">{l.bio}</p>}
                </article>
              ))}
            </div>
            {beliefsButton(church, leaders) && (
              <p className="bf-more" style={{ margin: 0, paddingTop: 44, textAlign: 'center' }}>
                <a className="btn btn--violet" href="/beliefs">
                  {t(beliefsButton(church, leaders)!)}
                </a>
              </p>
            )}
          </div>
        </section>
      )}

      {/* VISIT */}
      <section id="visit" className="visit">
        <div className="visit__ph">
          <Img p={photos.visit} />
        </div>
        <div className="visit__copy">
          <h2>{t('Your first Sunday')}</h2>
          <p>
            {t('Park anywhere in the front lot and look for the people in green lanyards. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat. Services last about 75 minutes.')}
          </p>
          <dl className="visit__facts">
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
          <div className="visit__btns">
            <a className="btn btn--violet" href="/visit">
              {t('Plan your visit')}{' '}<Arrow />
            </a>
            <a className="btn btn--line" href={info.mapLink} target="_blank" rel="noopener">
              {t('Get directions')}
            </a>
          </div>
        </div>
      </section>

      </Sections>

      )}

      <footer className="foot">
        <div className="wrap">
          <div className="foot__grid">
            <div className="foot__brand">
              <a className="brand" href="/">
                {church.logo.onDark ? (
                  <img className="brand__logo" src={church.logo.onDark} alt={church.name} />
                ) : (
                  <>
                    <img src={church.logo.mark} alt="" width={56} height={56} />
                    <span>{church.name}</span>
                  </>
                )}
              </a>
              <p>
                {info.street}
                <br />
                {info.cityLine}
                <br />
                {info.phone}
              </p>
              {info.givingLink && (
                <a className="btn btn--white btn--sm" href={info.givingLink} target="_blank" rel="noopener">
                  {t('Give online')}
                </a>
              )}
            </div>
            <nav aria-label={t('Church')}>
              <b>{t('Church')}</b>
              <a href="/#about">{t('About')}</a>
              <a href="/#pastors">{t('Our pastors')}</a>
              {on.library && <a href="/watch">{t('Watch & catch up')}</a>}
              {on.sundays && <a href="/recap">{t('Sunday Recap')}</a>}
              <a href="/admin">{t('Staff sign-in')}</a>
            </nav>
            <nav aria-label={t('Get involved')}>
              <b>{t('Get involved')}</b>
              <a href="/#ministries">{t('Ministries')}</a>
              <a href="/#events">{t('Events')}</a>
              {on.sundays && <a href="/serve">{t('Serve on a team')}</a>}
              <a href="/member">{t('Become a member')}</a>
            </nav>
            <nav aria-label={t('Connect')}>
              <b>{t('Connect')}</b>
              <a href="/visit">{t('Plan a visit')}</a>
              {on.guestCare && <a href="/connect">{t('Connect card')}</a>}
              <a href="/prayer">{t('Prayer request')}</a>
              <a href="/salvation">{t('I said yes to Jesus')}</a>
            </nav>
          </div>
          {demo && (
            <p className="foot__demo">
              {t('Demo site for')}{' '}<b>{t('Kingdom Kit')}</b>. {church.name} {t('and everyone named here are fictional. Photos from Unsplash.')}{' '}
              <a href="/admin">{t('Try the staff dashboard')}</a>
            </p>
          )}
          <p className="foot__demo foot__credit">
            {t('Designed and built by')}{' '}
            <a href="https://mindmap.veronicaessex.com/" target="_blank" rel="noopener">
              {t('Veronica Essex')}
            </a>
          </p>
        </div>
      {social}
</footer>
      {on.emailList && (
        church.fromSetup ? (
          // A church's own site: its own pastor's photo if it has one, and its own name. Never the sample pastors or town.
          (() => {
            const lead = leaders.find((l) => l.photo && !l.photo.url.startsWith('data:'))
            return <ConnectPopup photo={lead?.photo ?? null} caption={lead?.name} where={`at ${church.short || church.name}`} />
          })()
        ) : (
          <ConnectPopup photo={{ url: '/demo/jacob-renee-walker.jpg', alt: '' }} caption={t('Pastors Jacob & Renee Walker')} />
        )
      )}
    </div>
  )
}
