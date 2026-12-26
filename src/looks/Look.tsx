import React from 'react'
import type { HomeData, Photo } from '@/lib/site'
import { LOOK_CSS, LOOK_FONTS } from './css'
import { LookBehaviors } from './LookBehaviors'
import type { Look as LookDef } from './looks'
import type { LookExtras } from './extras'
import { siteColorCss } from '@/churches/saved'
import type { Lang, T } from '@/lib/lang'
import { Sections } from './Sections'
import { OwnHead, type OwnPageParts } from './Added'
import { HeroVideo } from './HeroVideo'
import { OwnStyle } from './OwnStyle'
import { FooterSocial } from '@/looks/FooterSocial'

/**
 * The church in one of the eight ready-made designs. Its name, logo, headline and intro come from the church's
 * identity (src/churches); service times, events, ministries, sermons, pastors, photos and the banner come from
 * the back office.
 */
export type LookOn = { guestCare: boolean; sundays: boolean; emailList: boolean; library: boolean; spanish?: boolean }

const Arrow = () => <span aria-hidden="true">→</span>
const Play = () => (
  <span className="play">
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" fill="currentColor" />
    </svg>
  </span>
)
const Img = ({ p, alt, eager }: { p: Photo | null | undefined; alt?: string; eager?: boolean }) =>
  p ? <img src={p.url} alt={alt ?? p.alt ?? ''} loading={eager ? undefined : 'lazy'} /> : null

const fmt = (lang: Lang, iso: string) => {
  const d = new Date(iso)
  const o = (x: Intl.DateTimeFormatOptions) => d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { ...x, timeZone: 'UTC' })
  return { month: o({ month: 'short' }), day: o({ day: 'numeric' }), weekday: o({ weekday: 'long' }), long: o({ month: 'long', day: 'numeric' }) }
}
const thumb = (url: string) => {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null
}

const EXTRA_CSS = `
/* Phones: with the language switch, Give and the menu button all showing, the top bar must still fit. */
@media(max-width:480px){.nav__in{gap:10px;padding-left:14px;padding-right:14px}.brand{min-width:0;flex:1 1 0;font-size:clamp(15px,4.6vw,20px);gap:8px}.nav__cta{gap:6px;flex:none}.nav__cta .btn--sm{padding-left:12px;padding-right:12px}.nav__cta .langsw{padding-left:9px;padding-right:9px;font-size:12px}}
.lk .pause .i-play,.lk .pause[data-state=paused] .i-pause{display:none}
.lk .pause[data-state=paused] .i-play{display:block}
.lk .brand img{width:40px;height:40px;border-radius:50%;flex:none}
.lk .brand--logo img{width:auto;height:44px;max-width:210px;border-radius:0;object-fit:contain}
.lk .brand--tall{margin:6px 0}
.lk .brand--tall img{height:66px}
.lk .brand--foot img{height:56px;max-width:260px}
.lk .brand--foot.brand--tall img{height:92px}
@media(max-width:520px){.lk .brand--logo img{height:34px;max-width:150px}.lk .brand--tall img{height:50px}}
.lk .pastors .ph-i{display:grid;place-items:center;width:100%;height:100%;background:var(--bg2);color:var(--muted);font:var(--hw) 44px var(--fd);letter-spacing:.02em}
.lk .visit .form ul{display:grid;gap:10px;margin:4px 0 8px}
.lk .visit .form li{display:flex;justify-content:space-between;gap:16px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.lk .visit .form li b{font-weight:800}
.lk .ev-rows a,.lk .ev-cards a{color:inherit;text-decoration:none}
.lk .prev a{color:inherit;text-decoration:none}
.lk .lib article a{color:inherit;text-decoration:none;display:contents}
.lk .feed .tx a{color:inherit;text-decoration:none}
.lk .langsw{font-weight:800;font-size:13px;padding:8px 12px;border:1.5px solid currentColor;border-radius:999px;text-decoration:none;color:inherit;white-space:nowrap}
@media(max-width:520px){.lk .langsw{padding:6px 9px;font-size:12px}}
`

// Headline lines longer than the Anthem template's own step the poster type down so each stays on one line.
const POSTER_CSS = '.lk .hero h1{font-size:clamp(68px,16vw,250px)}'
const POSTER_ES_CSS = '.lk .hero h1{font-size:clamp(54px,13.4vw,210px)}'

export function Look({ look, data, on, extras: x, t, lang, custom }: { look: LookDef; data: HomeData; on: LookOn; extras: LookExtras; t: T; lang: Lang; custom?: OwnPageParts }) {
  const { church, demo, info, announcement, events, sermons, leaders, ministries, photos } = data
  // A church that chose its own colors at setup: they replace the design's button and highlight colors.
  const ownColors = siteColorCss(church.site, LOOK_CSS[look.slug].match(/--bg:(#[0-9A-Fa-f]{6})/)?.[1])
  // Menu bars that are dark, or sit over the header photo, take the logo made for dark backgrounds.
  const navLogo = ['summit', 'overflow', 'daybreak'].includes(look.slug) ? church.logo.onDark : church.logo.onLight
  const longHeadline = Math.max(...church.headline.map((l) => l.length)) > 9
  // Sample churches carry their own handle; a church's own handle comes from the dashboard.
  const handle = church.slug === 'cedar' ? x.handle : church.handle
  const initials = (n: string) => n.replace(/^(Pastors?|Rev\.|Dr\.)\s+/, '').split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')
  const sunday = info.services[0]
  const city = info.cityLine.split(',')[0]
  const latest = sermons[0]
  const older = sermons.slice(1, 3)
  const next = events[0]
  const pics = [...photos.heroes, ...photos.gallery, photos.visit].filter((p): p is Photo => Boolean(p))
  const when = sunday ? `${sunday.day ? t(`${sunday.day}s`) : sunday.name} at ${sunday.time}` : 'Sundays'
  const eyebrow = `${when} · ${city}`
  const sub = t(church.lede)
  const watchHref = (s: { id: string; video: string }) => (on.library ? `/watch?s=${s.id}` : s.video || '#watch')
  const out = on.library ? {} : { target: '_blank', rel: 'noopener' }
  const growth = look.tier !== 'Care'
  const social = look.tier === 'Social'
  const library = x.library.length ? x.library : sermons
  const over = look.hero === 'photo' || look.hero === 'video'

  const nav: Array<[string, string]> = [
    ['#about', 'About'],
    ['#ministries', 'Ministries'],
    ['#events', 'Events'],
    ['#watch', 'Watch'],
    ...(on.library && look.tier !== 'Care' ? ([['#library', 'Sermons']] as Array<[string, string]>) : []),
    ['#visit', 'Visit'],
  ]
  const steps: Array<[string, string, string]> = [
    ['/visit', t('Plan your first visit'), t('Tell us you’re coming and someone will save you a seat and meet you at the door.')],
    ['/member', t('Make {short} home'), t('Ready to belong? Start membership and we’ll connect you with a ministry.')],
    ['/salvation', t('I said yes to Jesus'), t('Tell us about your decision so we can celebrate and help with what comes next.')],
    ['/prayer', t('Ask for prayer'), t('Share what’s on your heart. Our prayer team reads every request.')],
  ]
  const ctas = (second: [string, string]) => (
    <div className="ctas">
      <a className="btn btn--acc" href="/visit">
        {t('Plan your visit')}{' '}<Arrow />
      </a>
      <a className="btn btn--line" href={second[0]}>
        {second[1]}
      </a>
    </div>
  )
  const h1 = (
    <h1>
      {church.headline.map((line) => (
        <span key={line}>{t(line)}</span>
      ))}
    </h1>
  )
  const slides = (
    <>
      {photos.heroes.map((p, i) => (
        <div key={p.url} className={`slide${i === 0 ? ' on' : ''}`}>
          <Img p={p} eager={i === 0} />
        </div>
      ))}
      {photos.heroVideo && <HeroVideo src={photos.heroVideo} />}
      <div className="shade" />
    </>
  )
  const ctrl = (
    <div className="ctrl">
      {photos.heroes.length > 1 && (
        <div className="dots">
          {photos.heroes.map((p, i) => (
            <button key={p.url} type="button" className={i === 0 ? 'on' : ''} aria-label={`Photo ${i + 1}`}>
              <i />
            </button>
          ))}
        </div>
      )}
      <button className="pause" type="button" aria-label={t('Pause the slideshow')}>
        <svg className="i-pause" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />
        </svg>
        <svg className="i-play" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5v14l11-7z" fill="currentColor" />
        </svg>
      </button>
    </div>
  )

  let hero: React.ReactNode
  switch (look.hero) {
    case 'arch':
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              {h1}
              <p className="sub">{sub}</p>
              {ctas(['#watch', t('This Sunday’s message')])}
              <p className="vs">
                {t('“They will be called oaks of righteousness, a planting of the Lord.”')}<span>{t('Isaiah 61:3')}</span>
              </p>
            </div>
            <div className="pic">
              <div className="ph arch">
                <Img p={pics[0]} eager />
              </div>
              <div className="ph round">
                <Img p={pics[3] ?? pics[1]} eager />
              </div>
            </div>
          </div>
        </section>
      )
      break
    case 'collage':
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <p className="tag">{eyebrow}</p>
            {h1}
            <p className="sub">{sub}</p>
            {ctas(['#pastors', t('Meet our pastors')])}
            <div className="pills">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="ph">
                  <Img p={pics[i % pics.length]} eager />
                </div>
              ))}
            </div>
          </div>
        </section>
      )
      break
    case 'stats':
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <p className="wel">{eyebrow}</p>
            {h1}
            <div className="row">
              <div>
                <p className="sub">{sub}</p>
                {ctas(on.library ? ['#library', t('Browse sermons')] : ['#watch', t('Watch the latest')])}
              </div>
              <div className="stats">
                <div>
                  <b>{info.services.length}</b>{t('Weekly gatherings')}
                </div>
                <div>
                  <b>{ministries.length}</b>{t('Ministries')}
                </div>
                <div>
                  <b>{events.length}</b>{t('Events coming up')}
                </div>
              </div>
            </div>
            <a className="player" href="#watch" style={{ display: 'block' }}>
              <Img p={pics[0]} eager />
              <Play />
              <em>{t('Watch Sunday’s message')}</em>
            </a>
          </div>
        </section>
      )
      break
    case 'journal':
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <div className="mast">
              <span>{t('{church}')}</span>
              <span>{city}</span>
              <span>{info.services.slice(0, 2).map((s) => `${s.day ? t(`${s.day}s`) : s.name} ${s.time}`).join(' · ')}</span>
            </div>
            <div className="g">
              <div>
                {h1}
                <p className="sub">{sub}</p>
                {ctas(on.library ? ['#library', t('Read and listen')] : ['#watch', t('Read and listen')])}
              </div>
              <figure>
                <div className="ph">
                  <Img p={photos.sermon ?? pics[0]} eager />
                </div>
                {latest && <figcaption>{t('This week:')}{' '}{latest.title}{latest.scripture ? `, ${latest.scripture}` : ''}.</figcaption>}
              </figure>
            </div>
            <div className="teasers">
              {latest && (
                <a href="#watch">
                  <small>{t('Latest sermon')}</small>
                  <b>{latest.title}</b>
                  <span className="mute">{latest.scripture || latest.preacher}</span>
                </a>
              )}
              <a href="/visit">
                <small>{t('New here')}</small>
                <b>{t('What to expect on your first visit')}</b>
                <span className="mute">{t('Plan your visit in two minutes')}</span>
              </a>
              {next && (
                <a href={`/events/${next.id}`}>
                  <small>{t('Coming up')}</small>
                  <b>{next.title}</b>
                  <span className="mute">
                    {fmt(lang, next.date).weekday}, {fmt(lang, next.date).long}
                  </span>
                </a>
              )}
            </div>
          </div>
        </section>
      )
      break
    case 'photo':
      hero = (
        <section className="hero hero--center" aria-label={t('Welcome')}>
          {slides}
          <div className="wrap">
            <p className="wel">{eyebrow}</p>
            {h1}
            <p className="sub">{sub}</p>
            {ctas(on.library ? ['#library', t('Browse sermons')] : ['#watch', t('Watch the latest')])}
          </div>
          {ctrl}
        </section>
      )
      break
    case 'video':
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          {slides}
          <div className="wrap">
            <p className="wel">{eyebrow}</p>
            {h1}
            <p className="sub">{sub}</p>
            {ctas(['#watch', t('Watch the latest')])}
          </div>
          {ctrl}
        </section>
      )
      break
    case 'polaroid':
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              {h1}
              <p className="sub">{sub}</p>
              {ctas(['#events', t('See this week')])}
            </div>
            <div className="stack">
              {[
                [pics[3] ?? pics[0], t('Sunday mornings')],
                [pics[4] ?? pics[1], t('Coffee after service')],
                [pics[0], t('Sunday at {short}')],
              ].map(([p, cap], i) => (
                <div key={i} className="pol">
                  <div className="ph">
                    <Img p={p as Photo} eager />
                  </div>
                  <small>{cap as string}</small>
                </div>
              ))}
              <div className="stk a">
                {t('New here?')}
                <br />
                {t('Hi!')}
              </div>
              <div className="stk b">
                {t('Good')}
                <br />
                {t('coffee')}
              </div>
            </div>
          </div>
        </section>
      )
      break
    default: {
      const tick = [
        ...info.services.map((s) => `${s.day ? t(`${s.day}s`) : s.name} ${s.time}`),
        info.street,
        ...(next ? [`${next.title} · ${fmt(lang, next.date).long}`] : []),
      ]
        .map((t) => `${t} ★ `)
        .join('')
      hero = (
        <section className="hero" aria-label={t('Welcome')}>
          <div className="wrap">
            <div className="top">
              <span>{eyebrow}</span>
              <span>{info.services.map((s) => s.time).slice(0, 2).join(' & ')}</span>
              <span>{info.street}</span>
            </div>
            {h1}
            <div className="row">
              <div>
                <p className="sub">{sub}</p>
                {ctas(['#watch', t('Watch the latest')])}
              </div>
              <div className="ph">
                <Img p={pics[2] ?? pics[0]} eager />
              </div>
            </div>
          </div>
          {church.band !== false && (
            <div className="tick" aria-hidden="true">
              <div>{tick.repeat(4)}</div>
            </div>
          )}
        </section>
      )
    }
  }

  const eventMeta = (e: (typeof events)[number]) => [`${fmt(lang, e.date).weekday}${e.time ? `, ${e.time}` : ''}`, e.location].filter(Boolean).join(' · ')

  return (
    <div className="lk">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={LOOK_FONTS[look.slug]} precedence="default" />
      <style dangerouslySetInnerHTML={{ __html: LOOK_CSS[look.slug] + EXTRA_CSS + ownColors + (look.hero === 'poster' && longHeadline ? POSTER_CSS + (lang === 'es' ? POSTER_ES_CSS : '') : '') }} />
      <OwnStyle church={church} colors={false} />

      {announcement && (
        <div className="ann" id="top" role="region" aria-label={t('Announcement')}>
          {announcement.message}
          {announcement.linkUrl && <a href={announcement.linkUrl}>{t(announcement.linkText || 'Details')}</a>}
        </div>
      )}
      <div className="hero-shell">
        <header className={`nav${over ? ' nav--over' : ''}`}>
          <div className="nav__in">
            {navLogo ? (
              <a className={`brand brand--logo${church.logo.tall ? ' brand--tall' : ''}`} href="/">
                <img src={navLogo} alt={church.name} />
              </a>
            ) : (
              <a className="brand" href="/">
                <img src={church.logo.mark} alt="" width={40} height={40} />
                <span>{church.short}</span>
              </a>
            )}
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
                <a className="btn btn--sm btn--acc" href={info.givingLink}>
                  {t('Give')}
                </a>
              )}
              <button className="menu" type="button" aria-label={t('Menu')} aria-expanded="false">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h10" />
                </svg>
              </button>
            </div>
          </div>
          <nav className="mobile" aria-label={t('Mobile')}>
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
        </header>
        {custom ? null : hero}
      </div>

      {custom ? (

        <>

          <OwnHead title={custom.title} intro={custom.intro} />

          {custom.body}

        </>

      ) : (

      <Sections plan={data.plan} pinFirst={false}>
      {social && sunday && (
        <section className="live" aria-label={t('Next live service')}>
          <div className="wrap">
            <b className="dot">{t('Next live service')}</b>
            <div className="count" id="count" data-day={sunday.day || 'Sunday'} data-time={sunday.time}>
              {(['d', 'h', 'm', 's'] as const).map((u) => (
                <div key={u}>
                  <b data-u={u}>{u === 'd' ? '0' : '00'}</b>
                  {t({ d: 'days', h: 'hours', m: 'min', s: 'sec' }[u])}
                </div>
              ))}
            </div>
            <a className="btn btn--acc btn--sm" href={info.liveLink || '#watch'}>
              {t('Watch live')}
            </a>
          </div>
        </section>
      )}

      <section className="times" aria-label={t('Service times')}>
        <div className="wrap">
          <div className="times__lead">
            <b>{t('Join us this week')}</b>
            <span>
              {info.street}, {city}
            </span>
          </div>
          <ul>
            {info.services.map((s) => (
              <li key={s.name + s.time}>
                <span>{s.day ? t(`${s.day}s`) : s.name}</span>
                <b>{s.time}</b>
                <small>{t(s.name)}</small>
              </li>
            ))}
          </ul>
          <a className="btn btn--hi btn--sm" href="/visit">
            {t('Plan your visit')}
          </a>
        </div>
      </section>

      <section id="about">
        <div className="wrap">
          <div className="about__in">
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
          <div className="about__ph">
            {photos.gallery.map((p, i) => (
              <figure key={i}>
                <div className="ph">
                  <Img p={p} />
                </div>
                {p?.caption && <figcaption>{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </div>
      </section>

      {social && x.posts.length > 0 && (
        <section id="social" className="alt">
          <div className="wrap">
            <div className="head">
              <h2>{t('This week on social')}</h2>
              <p>{t('Fresh posts keep the homepage from ever looking stale.')}</p>
            </div>
            <div className="feed">
              {x.posts.map((p, i) => (
                <article key={i}>
                  <div className="ph">
                    <Img p={p.image} alt={p.label} />
                    <b>{p.label}</b>
                  </div>
                  <div className="tx">
                    <b>{handle}</b>
                    {p.link ? <a href={p.link} target="_blank" rel="noopener">{p.caption}</a> : p.caption}
                  </div>
                </article>
              ))}
            </div>
            {x.socials.length > 0 && (
              <div style={{ marginTop: 26 }}>
                <div className="follow" aria-label={t('Follow us')}>
                  {x.socials.map(([name, url]) => (
                    <a key={name} href={url} target="_blank" rel="noopener">
                      {name} <span>{handle}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {social && x.clips.length > 0 && (
        <section id="clips" className="dark">
          <div className="wrap">
            <div className="head">
              <h2>{t('Sermon clips')}</h2>
              <p>{t('Short clips from Sunday’s message, made for sharing.')}</p>
            </div>
            <div className="clips" tabIndex={0} aria-label={t('Sermon clips')}>
              {x.clips.map((c) => (
                <a key={c.id} href={c.video} target="_blank" rel="noopener">
                  <Img p={c.image} alt={c.title} />
                  {c.length && <i>{c.length}</i>}
                  <div>
                    {c.title}
                    <span>{[c.detail, fmt(lang, c.date).long].filter(Boolean).join(' · ')}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {events.length > 0 && (
        <section id="events" className={look.eventsAlt ? 'alt' : ''}>
          <div className="wrap">
            <div className="head">
              <h2>{t('Coming up')}</h2>
              <p>{t('There’s always room for one more.')}</p>
            </div>
            {look.events === 'rows' ? (
              <ul className="ev-rows">
                {events.map((e) => (
                  <li key={e.id}>
                    <div className="date">
                      {fmt(lang, e.date).month}
                      <b>{fmt(lang, e.date).day}</b>
                    </div>
                    <div>
                      <small>{eventMeta(e)}</small>
                      <h3>
                        <a href={`/events/${e.id}`}>{e.title}</a>
                      </h3>
                    </div>
                    <p>{e.details}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="ev-cards">
                {events.map((e) => (
                  <article key={e.id}>
                    <div className="ph">
                      <Img p={e.image} alt={e.title} />
                      <div className="date">
                        {fmt(lang, e.date).month}
                        <b>{fmt(lang, e.date).day}</b>
                      </div>
                    </div>
                    <div className="tx">
                      <small>{eventMeta(e)}</small>
                      <h3>
                        <a href={`/events/${e.id}`}>{e.title}</a>
                      </h3>
                      <p>{e.details}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {ministries.length > 0 && (
        <section id="ministries" className={look.ministriesDark ? 'dark' : ''}>
          <div className="wrap">
            <div className="head">
              <h2>{t('Find your people')}</h2>
              <p>{t('Every age and stage has a place to plug in.')}</p>
            </div>
            {look.ministries === 'rows' && (
              <ul className="min-rows">
                {ministries.map((m, i) => (
                  <li key={m.id}>
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    <h3>{t(m.name)}</h3>
                    <p className="mute">{m.tagline}</p>
                    <small>{m.meets}</small>
                  </li>
                ))}
              </ul>
            )}
            {look.ministries === 'circles' && (
              <div className="min-circ">
                {ministries.map((m) => (
                  <div key={m.id}>
                    <div className="ph">
                      <Img p={m.photo} alt={t(m.name)} />
                    </div>
                    <h3>{t(m.name)}</h3>
                    <p>{m.meets}</p>
                  </div>
                ))}
              </div>
            )}
            {look.ministries === 'grid' && (
              <div className="min-grid">
                {ministries.map((m) => (
                  <a key={m.id} href="/member">
                    <Img p={m.photo} alt={t(m.name)} />
                    <div>
                      <h3>{t(m.name)}</h3>
                      <p>
                        {m.tagline}
                        <br />
                        {m.meets}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {latest && (
        <section id="watch" className="dark" style={{ '--line-d': 'rgba(255,255,255,.2)' } as React.CSSProperties}>
          <div className="wrap watch__in">
            <a className="player" href={watchHref(latest)} {...out} aria-label={`Watch ${latest.title}`}>
              {thumb(latest.video) ? <img src={thumb(latest.video)!} alt="" loading="lazy" /> : <Img p={photos.sermon} />}
              <Play />
            </a>
            <div className="watch__tx">
              <p className="eyebrow">{t('Latest sermon ·')}{' '}{fmt(lang, latest.date).long}</p>
              <h2>{latest.title}</h2>
              <p className="mute">{[latest.preacher, latest.scripture].filter(Boolean).join(' · ')}</p>
              {older.length > 0 && (
                <ul className="prev">
                  {older.map((s) => (
                    <li key={s.id}>
                      <b>{on.library || s.video ? <a href={watchHref(s)} {...out}>{s.title}</a> : s.title}</b>
                      <span>{fmt(lang, s.date).long}</span>
                    </li>
                  ))}
                </ul>
              )}
              {on.library && (
                <a className="link" href="/watch">
                  {t('All sermons')}{' '}<Arrow />
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {on.library && growth && library.length > 0 && (
        <section id="library" className="alt">
          <div className="wrap">
            <div className="head">
              <h2>{t('Sermon library')}</h2>
              <p>{t('Every message staff post in the dashboard shows up here, newest first.')}</p>
            </div>
            <div className="lib__tools">
              <input id="lib-q" type="search" placeholder={t('Search by title, passage or speaker')} aria-label={t('Search sermons')} />
            </div>
            <div className="lib" id="lib">
              {library.map((s) => (
                <article key={s.id} data-q={`${s.title} ${s.scripture} ${s.preacher}`.toLowerCase()}>
                  <a href={`/watch?s=${s.id}`}>
                    <div className="ph">{thumb(s.video) ? <img src={thumb(s.video)!} alt="" loading="lazy" /> : <Img p={photos.sermon} alt="" />}</div>
                    <div className="tx">
                      <small>{fmt(lang, s.date).long}</small>
                      <h3>{s.title}</h3>
                      <p>{[s.preacher, s.scripture].filter(Boolean).join(' · ')}</p>
                    </div>
                  </a>
                </article>
              ))}
            </div>
            <p className="lib__none" id="lib-none">
              {t('No sermons match that search.')}
            </p>
          </div>
        </section>
      )}

      <section id="steps">
        <div className="wrap">
          <div className="head">
            <h2>{t('Take a next step')}</h2>
            <p>{t('Each takes about two minutes, and a real person reads every one.')}</p>
          </div>
          <div className="steps">
            {steps.map(([href, title, text], i) => (
              <a key={href} href={href}>
                <span className="n">{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <span className="go">
                  {t('Start')}{' '}<Arrow />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {growth && x.faqs.length > 0 && (
        <section id="faq" className="alt">
          <div className="wrap faq__in">
            <div>
              <p className="eyebrow">{t('New here?')}</p>
              <h2>{t('Questions people ask before a first visit')}</h2>
              <p className="mute" style={{ marginTop: 16 }}>
                {t('Don’t see yours? Call or email and a real person will answer.')}
              </p>
            </div>
            <div className="faq">
              {x.faqs.map((f, i) => (
                <details key={f.id} open={i === 0}>
                  <summary>{f.question}</summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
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
        </section>
      )}

      {leaders.length > 0 && (
        <section id="pastors" className={look.tier === 'Care' ? 'alt' : ''}>
          <div className="wrap">
            <div className="head">
              <h2>{t('Our pastors')}</h2>
              <p>{t('Say hi after service. They’ll probably remember your name by week two.')}</p>
            </div>
            <div className="pastors">
              {leaders.map((l) => (
                <article key={l.id}>
                  <div className="ph">
                    {l.photo ? <Img p={l.photo} alt={l.name} /> : <span className="ph-i" aria-hidden="true">{initials(l.name)}</span>}
                  </div>
                  <h3>{l.name}</h3>
                  <small>{l.title}</small>
                  <p>{l.bio}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {growth && x.stories.length > 0 && (
        <section id="stories" className="dark">
          <div className="wrap">
            <div className="head">
              <h2>{t('Stories from the family')}</h2>
              <p>{t('In their own words.')}</p>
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

      {growth && x.articles.length > 0 && (
        <section id="articles">
          <div className="wrap">
            <div className="head">
              <h2>{t('From the journal')}</h2>
              <p>{t('Short reads for the questions people bring to church.')}</p>
            </div>
            <div className="arts">
              {x.articles.map((a) => (
                <article key={a.id}>
                  <div className="ph">
                    <Img p={a.image} alt={a.title} />
                  </div>
                  <small>{[`${a.minutes} min read`, a.author].filter(Boolean).join(' · ')}</small>
                  <h3>{a.title}</h3>
                  <p>{a.summary}</p>
                  <a className="link" href={`/articles/${a.id}`}>
                    {t('Read')}{' '}<Arrow />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {social && x.verse && (
        <section id="verse" className="alt">
          <div className="wrap verse__in">
            <div className="vcard">
              <q>{x.verse.text}</q>
              <small>{[x.verse.ref, x.verse.version, handle].filter(Boolean).join(' · ')}</small>
            </div>
            <div className="verse__tx">
              <p className="eyebrow">{t('Verse of the week')}</p>
              <h2>{t('Made to be shared.')}</h2>
              <p className="mute">{t('Copy the caption, post the verse and tag the church. That’s how neighbors find us.')}</p>
              <button
                className="btn btn--acc"
                type="button"
                id="copy-cap"
                data-done={t('Caption copied. Paste it under the graphic.')}
                data-cap={`${x.verse.text} (${[x.verse.ref, x.verse.version].filter(Boolean).join(', ')}) ${[x.verse.hashtag, handle].filter(Boolean).join(' ')}`.trim()}
              >
                {t('Copy the caption')}
              </button>
              <p className="copied" id="copied" role="status" />
            </div>
          </div>
        </section>
      )}

      {social && (
        <section id="links" className="bio">
          <div className="wrap bio__in">
            <div>
              <p className="eyebrow">{t('Link in bio')}</p>
              <h2>{t('One link for every profile.')}</h2>
              <p className="mute" style={{ margin: '14px 0 18px' }}>
                {t('Put this page in your Instagram, TikTok and Facebook profiles. It updates itself from the dashboard.')}
              </p>
              <a className="btn btn--acc" href="/links">
                {t('Open the link page')}{' '}<Arrow />
              </a>
            </div>
            <div className="phone">
              <div className="av">{church.initials}</div>
              <b>{t('{church}')}</b>
              <small>{[handle, city].filter(Boolean).join(' · ')}</small>
              <a href="/visit">{t('Plan your visit')}</a>
              <a href="#watch">{t('Watch Sunday’s message')}</a>
              <a href="#events">{t('This week’s events')}</a>
              {info.givingLink && <a href={info.givingLink}>{t('Give')}</a>}
              <a href="/prayer">{t('Ask for prayer')}</a>
            </div>
          </div>
        </section>
      )}

      {growth && x.areas.length > 0 && (
        <section id="areas" className="areas alt">
          <div className="wrap areas__in">
            <div>
              <p className="eyebrow">{t('Find us')}</p>
              <h2>{t('A church near you in')}{' '}{city}</h2>
              <p className="mute" style={{ marginTop: 14 }}>
                {t('People drive in from all over the area. If you are looking for a church near any of these neighborhoods, we are 15 minutes or less away.')}
              </p>
              <ul>
                {x.areas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="ph">
              <Img p={x.areaPhoto} alt={t('The front doors at {short}')} />
            </div>
          </div>
        </section>
      )}

      <section id="visit" className="dark visit">
        <div className="wrap visit__in">
          <div className="visit__tx">
            <p className="eyebrow">{t('Your first Sunday')}</p>
            <h2>{t('We’ll save you a seat.')}</h2>
            <p>
              {t('Park anywhere in the front lot and look for the people in green lanyards. They’ll walk you to kids’ check-in, point you to coffee and help you find a seat. Services last about 75 minutes.')}
            </p>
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
          <div className="form">
            <h3>{t('Plan your visit')}</h3>
            <ul>
              {info.services.map((s) => (
                <li key={s.name + s.time}>
                  <span>{t(s.name)}</span>
                  <b>
                    {s.day ? `${s.day} ` : ''}
                    {s.time}
                  </b>
                </li>
              ))}
            </ul>
            <a className="btn btn--acc" href="/visit">
              {t('Save my seat')}{' '}<Arrow />
            </a>
            <a className="link" href={info.mapLink} target="_blank" rel="noopener">
              {t('Get directions')}{' '}<Arrow />
            </a>
          </div>
        </div>
      </section>

      {info.givingLink && (
        <section id="give" className="give">
          <div className="wrap">
            <div>
              <h2>{t('Give online')}</h2>
              <p>{t('Thank you for helping {short} care for our neighbors. Giving is safe and takes about a minute.')}</p>
            </div>
            <a className="btn btn--light" href={info.givingLink}>
              {t('Give now')}{' '}<Arrow />
            </a>
          </div>
        </section>
      )}

      </Sections>

      )}

      <footer style={{ '--line-d': 'rgba(255,255,255,.2)' } as React.CSSProperties}>
        <div className="wrap">
          <div className="foot">
            <div>
              {church.logo.onDark ? (
                <a className={`brand brand--logo brand--foot${church.logo.tall ? ' brand--tall' : ''}`} href="/">
                  <img src={church.logo.onDark} alt={church.name} loading="lazy" />
                </a>
              ) : (
                <a className="brand" href="/">
                  <img src={church.logo.mark} alt="" width={40} height={40} />
                  <span>{church.name}</span>
                </a>
              )}
              <p style={{ marginTop: 14, opacity: 0.85 }}>
                {info.street}
                <br />
                {info.cityLine}
                <br />
                {info.phone}
              </p>
            </div>
            <div>
              <h4>{t('Church')}</h4>
              <ul>
                <li><a href="#about">{t('About')}</a></li>
                <li><a href="#pastors">{t('Our pastors')}</a></li>
                {on.library && <li><a href="/watch">{t('Watch & catch up')}</a></li>}
                {on.sundays && <li><a href="/recap">{t('Sunday Recap')}</a></li>}
                <li><a href="/admin">{t('Staff sign-in')}</a></li>
              </ul>
            </div>
            <div>
              <h4>{t('Get involved')}</h4>
              <ul>
                <li><a href="#ministries">{t('Ministries')}</a></li>
                <li><a href="#events">{t('Events')}</a></li>
                {on.sundays && <li><a href="/serve">{t('Serve on a team')}</a></li>}
                <li><a href="/member">{t('Become a member')}</a></li>
              </ul>
            </div>
            <div>
              <h4>{t('Connect')}</h4>
              <ul>
                <li><a href="/visit">{t('Plan a visit')}</a></li>
                {on.guestCare && <li><a href="/connect">{t('Connect card')}</a></li>}
                <li><a href="/prayer">{t('Prayer request')}</a></li>
                <li><a href="/salvation">{t('I said yes to Jesus')}</a></li>
              </ul>
            </div>
          </div>
          {demo && (
            <p className="fine">
              {t('Demo site for Kingdom Kit, shown in the “')}{look.name}{t('” design. {church} and everyone named here are fictional. Photos from Unsplash.')}{' '}<a href="/admin">{t('Try the staff dashboard')}</a>
            </p>
          )}
        </div>
      <FooterSocial />
</footer>
      <LookBehaviors />
    </div>
  )
}
