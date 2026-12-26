import React from 'react'
import { notFound } from 'next/navigation'
import { getSiteInfo } from '@/lib/site'
import { getArticle } from '@/looks/extras'
import { getLang } from '@/lib/langServer'
import { FormShell, OtherSteps, TimesCard } from '../../FormShell'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const a = await getArticle((await params).id)
  return a ? { title: a.title, description: a.summary } : { title: 'Article' }
}

/** One article from the journal. Staff write these under Website → Articles. */
export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const [a, { info }] = await Promise.all([getArticle((await params).id), getSiteInfo()])
  if (!a) notFound()
  const lang = await getLang()
  const date = new Date(a.date).toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  return (
    <FormShell
      decor="arc"
      kicker="From the journal"
      title={a.title}
      lede={a.summary}
      aside={
        <>
          <TimesCard info={info} />
          <OtherSteps current="/articles" />
        </>
      }
    >
      <article className="art">
        <p className="art__by">{[a.author, date].filter(Boolean).join(' · ')}</p>
        {a.image && <img className="art__img" src={a.image.url} alt={a.image.alt} />}
        {a.body
          .split(/\n\s*\n/)
          .filter((p) => p.trim())
          .map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        <a className="art__back" href="/#articles">
          ← Back to the homepage
        </a>
      </article>
    </FormShell>
  )
}
