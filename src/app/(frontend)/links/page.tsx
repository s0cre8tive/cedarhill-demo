import React from 'react'
import { getLang } from '@/lib/langServer'
import { makeT } from '@/lib/lang'
import { wordingFor } from '@/lib/wordingServer'
import { getHomeData } from '@/lib/site'
import { getLookExtras } from '@/looks/extras'
import { LookTheme } from '@/looks/LookTheme'
import { has } from '@/lib/packageView'
import { viewPackage } from '@/lib/viewPackage'
import { namesOf } from '@/churches/churches'
import '../forms.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Links', description: 'Everything in one place: plan a visit, watch, events, give and prayer.' }

/** Link-in-bio page for social profiles. It fills itself from the dashboard: next event, latest sermon, giving link. */
export default async function LinksPage() {
  const lang = await getLang()
  const [data, x, pkg] = await Promise.all([getHomeData(), getLookExtras(), viewPackage()])
  const { church, info, events, sermons } = data
  const t = makeT(lang, namesOf(church), await wordingFor(church))
  // Sample churches carry their own handle; a church's own handle comes from the dashboard.
  const handle = church.slug === 'cedar' ? x.handle : church.handle
  // A church's own review link only: the sample churches have none.
  const reviewLink = /^https:\/\//.test(x.reviewLink) ? x.reviewLink : ''
  const next = events[0]
  const latest = sermons[0]
  const day = (iso: string) => new Date(iso).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
  const sunday = info.services[0]
  const watch = latest ? (has(pkg, 'library') ? `/watch?s=${latest.id}` : latest.video || '/#watch') : null
  return (
    <div className="fp">
      <LookTheme />
      <main className="bio">
        {church.logo.onDark ? <img className="bio-logo" src={church.logo.onDark} alt="" /> : <img src={church.logo.mark} alt="" />}
        <h1 className="h1" style={{ fontSize: 30 }}>
          {t('{church}')}
        </h1>
        <small>{[handle, info.cityLine.split(',')[0]].filter(Boolean).join(' · ')}</small>
        <nav aria-label={t('Links')}>
          <a className="hot" href="/visit">
            {t('Plan your visit')}
            {sunday && <span>{`${sunday.day ? t(`${sunday.day}s`) : sunday.name} at ${sunday.time}`}</span>}
          </a>
          {watch && latest && (
            <a href={watch}>
              {t('Watch Sunday’s message')}
              <span>{latest.title}</span>
            </a>
          )}
          {next && (
            <a href={`/events/${next.id}`}>
              {next.title}
              <span>{day(next.date)}</span>
            </a>
          )}
          {info.givingLink && <a href={info.givingLink}>{t('Give')}</a>}
          <a href="/prayer">{t('Ask for prayer')}</a>
          {reviewLink && (
            <a href={reviewLink} target="_blank" rel="noopener">
              {t('Leave us a Google review')}
            </a>
          )}
          <a href="/calendar.ics">{t('Add our events to your calendar')}</a>
          <a href="/">{t('Visit the website')}</a>
        </nav>
        {x.socials.length > 0 && (
          <div className="soc">
            {x.socials.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener">
                {name}
              </a>
            ))}
          </div>
        )}
        <p className="fine">{info.street} · {info.cityLine}</p>
      </main>
    </div>
  )
}
