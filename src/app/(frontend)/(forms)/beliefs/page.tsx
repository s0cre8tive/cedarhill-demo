import React from 'react'
import { notFound } from 'next/navigation'
import { getHomeData } from '@/lib/site'
import { getT } from '@/lib/langServer'
import { currentLook } from '@/looks/current'
import { BELIEFS_LAYOUT, beliefsFor, storyFor, type Belief } from '@/churches/beliefs'
import { FormShell, OtherSteps, TimesCard } from '../FormShell'
import './beliefs.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Our pastors and what we believe' }

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV']

/** A small line drawing for a belief, picked by its heading. Drawn for Kingdom Kit; a heading it does not know gets the star. */
function Icon({ title }: { title: string }) {
  const k = title.toLowerCase()
  const d = /spirit|espíritu/.test(k)
    ? 'M24 6c2 7 9 9 9 18a9 9 0 0 1-18 0c0-4 2-6 4-8 0 4 2 5 3 5 2-4-1-8 2-15z'
    : /jesus|christ|cristo|jesús|cross|cruz/.test(k)
      ? 'M24 6v36M13 17h22'
      : /bible|scripture|word|biblia|escritura|palabra/.test(k)
        ? 'M24 13c-4-3-9-4-15-3v25c6-1 11 0 15 3 4-3 9-4 15-3V10c-6-1-11 0-15 3zM24 13v25'
        : /salvation|grace|gospel|salvación|gracia|evangelio/.test(k)
          ? 'M24 40S9 31 9 20a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 11-15 20-15 20z'
          : /baptism|communion|sacrament|ordinance|bautismo|comunión|cena/.test(k)
            ? 'M14 9h20c0 9-4 15-10 15S14 18 14 9zM24 24v12M16 40h16M6 40c3-3 5-3 8 0M34 40c3-3 5-3 8 0'
            : /church|iglesia|family|familia/.test(k)
              ? 'M24 5v8M20 9h8M11 41V24l13-10 13 10v17zM20 41v-9a4 4 0 0 1 8 0v9'
              : /hope|return|heaven|eternity|future|esperanza|regreso|cielo|eternidad/.test(k)
                ? 'M6 34h36M12 34a12 12 0 0 1 24 0M24 10v6M9 17l4 4M39 17l-4 4M14 40h20'
                : /people|human|mankind|man\b|personas|humanidad|ser humano/.test(k)
                  ? 'M17 19a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM31 19a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM7 39c0-8 4-13 10-13s10 5 10 13M27 28c1-1 3-2 4-2 6 0 10 5 10 13'
                  : /god|trinity|father|dios|trinidad|padre/.test(k)
                    ? 'M24 8a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15 22a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM33 22a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'
                    : 'M24 6l4 13 13 5-13 5-4 13-4-13-13-5 13-5z'
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/** Who leads the church and what it believes: fuller pastor bios, what the church is about, then its statement of beliefs. */
export default async function BeliefsPage() {
  const [data, t, look] = await Promise.all([getHomeData(), getT(), currentLook()])
  const { church, leaders, info } = data
  const statement = beliefsFor(church)
  const people = leaders.map((l, i) => ({
    ...l,
    paragraphs: [l.bio, ...storyFor(church, l)].filter(Boolean),
    at: data.demo && !church.fromSetup && church.slug !== 'cedar' ? church.pastors[i]?.photo?.at : undefined,
  }))
  // A church that has written neither a statement nor a longer story has nothing more to show than its homepage does.
  if (!statement && !people.some((p) => p.paragraphs.length > 1)) notFound()
  const reasons = church.reasons ?? []
  const beliefs: Belief[] = statement?.items ?? []
  const layout = BELIEFS_LAYOUT[look] ?? 'column'
  const titled = beliefs.some((b) => b.title)

  const face = (l: (typeof people)[number]) =>
    l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={l.at ? { objectPosition: l.at } : undefined} /> : <span aria-hidden="true">{l.name.replace(/^(Pastors?|Rev\.|Dr\.)\s+/i, '').slice(0, 1)}</span>
  const refs = (b: Belief) => (b.refs.length ? <p className="bf-refs">{b.refs.map((r) => t(r)).join(' · ')}</p> : null)
  const head = {
    kicker: 'Who we are',
    title: statement ? (
      <>
        Our pastors and <em>what we believe.</em>
      </>
    ) : (
      <>
        Meet <em>our pastors.</em>
      </>
    ),
    lede: statement ? 'Meet the people who lead {short}, then read what we believe and teach, in plain words with the Scripture behind each one.' : 'Meet the people who lead {short}.',
  }
  const links = [
    people.length > 0 && { href: '#bf-pastors', label: 'Our pastors' },
    reasons.length > 0 && { href: '#bf-about', label: 'What we’re about' },
    statement && { href: '#bf-beliefs', label: 'What we believe' },
  ].filter((x): x is { href: string; label: string } => Boolean(x))
  const question = (
    <>
      {t('Our pastors are glad to talk it through.')}{' '}
      {info.phone ? (
        <>
          {t('Call')} <a href={info.phoneHref}>{info.phone}</a> {t('or find one of them after any service.')}
        </>
      ) : (
        t('Find one of them after any service.')
      )}
    </>
  )

  // An open, editorial page: a row of section links, wide rows for the pastors, the statement in a reading column.
  if (layout === 'wide')
    return (
      <FormShell decor="arc" {...head} wide="wide" aside={null}>
        <nav className="bfw-nav" aria-label={t('On this page')}>
          <div>
            <b>{t('On this page')}</b>
            {links.map((l) => (
              <a key={l.href} href={l.href}>
                {t(l.label)}
              </a>
            ))}
          </div>
        </nav>
        {people.length > 0 && (
          <section className="bfw-sec" id="bf-pastors">
            <header className="bfw-head">
              <p>{t('Our pastors')}</p>
              <h2 className="bfx">{t('The people who lead {short}')}</h2>
            </header>
            <div className="bfw-people">
              {people.map((l) => (
                <article key={l.id}>
                  <div className="bfw-face">{face(l)}</div>
                  <div>
                    <h3 className="bfx">{l.name}</h3>
                    {l.title && <p className="bfw-role">{t(l.title)}</p>}
                    {l.paragraphs.map((p) => (
                      <p key={p}>{t(p)}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        {reasons.length > 0 && (
          <section className="bfw-sec bfw-tint" id="bf-about">
            <header className="bfw-head">
              <p>{t('What we’re about')}</p>
              <h2 className="bfx">{t('What you can count on here')}</h2>
            </header>
            <ul className="bfw-rows">
              {reasons.map((r) => (
                <li key={r.title}>
                  <h3 className="bfx">{t(r.title)}</h3>
                  <p>{t(r.text)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {statement && (
          <section className="bfw-sec bfw-split" id="bf-beliefs">
            <header className="bfw-head">
              <p>{t('What we believe')}</p>
              <h2 className="bfx">{t('Statement of faith')}</h2>
              {statement.intro && <p className="bfw-intro">{t(statement.intro)}</p>}
            </header>
            <div className="bfw-read">
              {beliefs.map((b, i) => (
                <div key={i}>
                  {b.title && <h3 className="bfx">{t(b.title)}</h3>}
                  <p>{t(b.text)}</p>
                  {refs(b)}
                </div>
              ))}
            </div>
          </section>
        )}
        <section className="bfw-sec bfw-next">
          <header className="bfw-head">
            <p>{t('Keep going')}</p>
            <h2 className="bfx">{t('Your next step')}</h2>
          </header>
          <div className="bfw-cards">
            <a href="/visit">
              <h3 className="bfx">{t('Plan a visit')}</h3>
              <p>{t('Tell us you’re coming and we’ll save you a seat.')}</p>
              <span>{t('Plan a visit')} →</span>
            </a>
            <a href="/prayer">
              <h3 className="bfx">{t('Ask for prayer')}</h3>
              <p>{t('Send a request and our team will pray for you this week.')}</p>
              <span>{t('Ask for prayer')} →</span>
            </a>
            <div>
              <h3 className="bfx">{t('Have a question?')}</h3>
              <p>{question}</p>
            </div>
          </div>
        </section>
      </FormShell>
    )

  // A centered header, one large opening statement, then the pastors and the beliefs as cards.
  if (layout === 'cards')
    return (
      <FormShell decor="arc" {...head} wide="cards" aside={null}>
        {people.length > 0 && (
          <section className="bfc-sec" id="bf-pastors">
            <h2 className="bfc-h bfx">{t('Our pastors')}</h2>
            <div className={`bfc-people${people.length === 1 ? ' is-one' : ''}`}>
              {people.map((l) => (
                <article key={l.id}>
                  <div className="bfc-face">{face(l)}</div>
                  <h3 className="bfx">{l.name}</h3>
                  {l.title && <p className="bfc-role">{t(l.title)}</p>}
                  {l.paragraphs.map((p) => (
                    <p key={p}>{t(p)}</p>
                  ))}
                </article>
              ))}
            </div>
          </section>
        )}
        {statement && (
          <section className="bfc-sec" id="bf-beliefs">
            <h2 className="bfc-h bfx">{t('What we believe')}</h2>
            {statement.intro && (
              <div className="bfc-open">
                <p>{t(statement.intro)}</p>
              </div>
            )}
            <div className="bfc-grid">
              {beliefs.map((b, i) => (
                <article key={i}>
                  <div className="bfc-tile">
                    <Icon title={b.title} />
                    <b className="bfx">{b.title ? t(b.title) : String(i + 1).padStart(2, '0')}</b>
                  </div>
                  <div className="bfc-text">
                    <p>{t(b.text)}</p>
                    {refs(b)}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        {reasons.length > 0 && (
          <section className="bfc-sec bfc-about" id="bf-about">
            <h2 className="bfc-h bfx">{t('What we’re about')}</h2>
            <div>
              {reasons.map((r, i) => (
                <article key={r.title}>
                  <i aria-hidden="true">{String(i + 1).padStart(2, '0')}</i>
                  <h3 className="bfx">{t(r.title)}</h3>
                  <p>{t(r.text)}</p>
                </article>
              ))}
            </div>
          </section>
        )}
        <section className="bfc-band">
          <div>
            <h2 className="bfx">{t('Have a question?')}</h2>
            <p>{question}</p>
          </div>
          <p>
            <a className="btn btn-ink" href="/visit">
              {t('Plan a visit')}
            </a>
            <a className="bfc-link" href="/prayer">
              {t('Ask for prayer')} <span aria-hidden="true">→</span>
            </a>
          </p>
        </section>
      </FormShell>
    )

  // The reading column with side cards. Each of these designs draws its pastors and its list its own way (beliefs.css).
  return (
    <FormShell
      decor="arc"
      {...head}
      aside={
        <>
          <div className="info dark">
            <h3>{t('On this page')}</h3>
            {links.map((l) => (
              <a key={l.href} className="bf-jump" href={l.href}>
                {t(l.label)}
              </a>
            ))}
          </div>
          <div className="info">
            <h3>{t('Have a question?')}</h3>
            <p>{question}</p>
          </div>
          <TimesCard info={info} />
          <OtherSteps current="/beliefs" />
        </>
      }
    >
      <div className={`bf bf--${look}`}>
        {people.length > 0 && (
          <section className="bf-sec" id="bf-pastors">
            <h2 className="sec-h">{t('Our pastors')}</h2>
            {people.map((l) => (
              <article className="bf-pastor" key={l.id}>
                <div className="bf-face">{face(l)}</div>
                <div>
                  <h3 className="bfx">{l.name}</h3>
                  {l.title && <p className="bf-role">{t(l.title)}</p>}
                  {l.paragraphs.map((p) => (
                    <p key={p}>{t(p)}</p>
                  ))}
                </div>
              </article>
            ))}
          </section>
        )}

        {reasons.length > 0 && (
          <section className="bf-sec" id="bf-about">
            <h2 className="sec-h">{t('What we’re about')}</h2>
            <div className="bf-about">
              {reasons.map((r) => (
                <div key={r.title}>
                  <h3 className="bfx">{t(r.title)}</h3>
                  <p>{t(r.text)}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {statement && (
          <section className="bf-sec" id="bf-beliefs">
            <h2 className="sec-h">{t('What we believe')}</h2>
            {statement.intro && <p className="bf-intro">{t(statement.intro)}</p>}
            <ol className={`bf-list${titled ? '' : ' is-plain'}`}>
              {beliefs.map((b, i) => (
                <li key={i}>
                  <span className="bf-n" aria-hidden="true" data-roman={ROMAN[i] ?? i + 1}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    {b.title && <h3 className="bfx">{t(b.title)}</h3>}
                    <p>{t(b.text)}</p>
                    {refs(b)}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
        <p className="bf-cta">
          <a className="btn btn-ink" href="/visit">
            {t('Plan a visit')}
          </a>
          <a className="bf-link" href="/prayer">
            {t('Ask for prayer')} <span aria-hidden="true">→</span>
          </a>
        </p>
      </div>
    </FormShell>
  )
}
