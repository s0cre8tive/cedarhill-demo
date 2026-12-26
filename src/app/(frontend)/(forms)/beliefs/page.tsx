import React from 'react'
import { notFound } from 'next/navigation'
import { getHomeData } from '@/lib/site'
import { getT } from '@/lib/langServer'
import { PASTOR_STORIES, SAMPLE_BELIEFS } from '@/churches/beliefs'
import { FormShell, OtherSteps, TimesCard } from '../FormShell'
import './beliefs.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Our pastors and what we believe' }

/** Who leads the church and what it believes: fuller pastor bios, what the church is about, then its statement of beliefs. */
export default async function BeliefsPage() {
  const [data, t] = await Promise.all([getHomeData(), getT()])
  const { church, leaders, info } = data
  // A church made in setup gets this page once it can write its own statement in the back office.
  if (church.fromSetup) notFound()
  const stories = data.demo ? (PASTOR_STORIES[church.slug] ?? []) : []
  const reasons = church.reasons ?? []
  const sample = data.demo && church.slug !== 'cedar'
  return (
    <FormShell
      decor="arc"
      kicker="Who we are"
      title={
        <>
          Our pastors and <em>what we believe.</em>
        </>
      }
      lede="Meet the people who lead {short}, then read what we believe and teach, in plain words with the Scripture behind each one."
      aside={
        <>
          <div className="info dark">
            <h3>{t('On this page')}</h3>
            <a className="bf-jump" href="#bf-pastors">{t('Our pastors')}</a>
            {reasons.length > 0 && <a className="bf-jump" href="#bf-about">{t('What we’re about')}</a>}
            <a className="bf-jump" href="#bf-beliefs">{t('What we believe')}</a>
          </div>
          <div className="info">
            <h3>{t('Have a question?')}</h3>
            <p>
              {t('Our pastors are glad to talk it through. Call')} <a href={info.phoneHref}>{info.phone}</a> {t('or find one of them after any service.')}
            </p>
          </div>
          <TimesCard info={info} />
          <OtherSteps current="/beliefs" />
        </>
      }
    >
      <section className="bf-sec" id="bf-pastors">
        <h2 className="sec-h">{t('Our pastors')}</h2>
        {leaders.map((l, i) => {
          const at = sample ? church.pastors[i]?.photo?.at : undefined
          return (
            <article className="bf-pastor" key={l.id}>
              <div className="bf-face">{l.photo ? <img src={l.photo.url} alt={l.photo.alt || l.name} loading="lazy" style={at ? { objectPosition: at } : undefined} /> : <span aria-hidden="true">{l.name.replace(/^(Pastors?|Rev\.|Dr\.)\s+/i, '').slice(0, 1)}</span>}</div>
              <div>
                <h3>{l.name}</h3>
                {l.title && <p className="bf-role">{t(l.title)}</p>}
                {l.bio && <p>{t(l.bio)}</p>}
                {(stories[i] ?? []).map((p) => (
                  <p key={p}>{t(p)}</p>
                ))}
              </div>
            </article>
          )
        })}
      </section>

      {reasons.length > 0 && (
        <section className="bf-sec" id="bf-about">
          <h2 className="sec-h">{t('What we’re about')}</h2>
          <div className="bf-about">
            {reasons.map((r) => (
              <div key={r.title}>
                <h3>{t(r.title)}</h3>
                <p>{t(r.text)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bf-sec" id="bf-beliefs">
        <h2 className="sec-h">{t('What we believe')}</h2>
        <p className="bf-intro">{t('These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor. We love these conversations.')}</p>
        <ol className="bf-list">
          {SAMPLE_BELIEFS.map((b, i) => (
            <li key={b.title}>
              <span className="bf-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{t(b.title)}</h3>
                <p>{t(b.text)}</p>
                <p className="bf-refs">{b.refs.map((r) => t(r)).join(' · ')}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="bf-cta">
          <a className="btn btn-ink" href="/visit">
            {t('Plan a visit')}
          </a>
          <a className="bf-link" href="/prayer">
            {t('Ask for prayer')} <span aria-hidden="true">→</span>
          </a>
        </p>
      </section>
    </FormShell>
  )
}
