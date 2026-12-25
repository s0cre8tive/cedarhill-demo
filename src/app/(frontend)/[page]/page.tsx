import React from 'react'
import { notFound } from 'next/navigation'
import { menuPages, ownPages, shownBlocks } from '@/lib/site'
import { blockKey } from '@/lib/blocks'
import { Added } from '@/looks/Added'
import { LookTheme } from '@/looks/LookTheme'
import { currentChurch } from '@/churches/current'
import { namesOf } from '@/churches/churches'
import { getLang } from '@/lib/langServer'
import { makeT } from '@/lib/lang'
import { wordingFor } from '@/lib/wordingServer'
import { pinnedPackage } from '@/lib/packageView'
import { BackArrow } from '../(forms)/FormShell'
import '../forms.css'

// Always show what staff saved most recently.
export const dynamic = 'force-dynamic'

const find = async (slug: string) => (await ownPages()).find((p) => p.slug === slug) ?? null

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  const p = await find((await params).page)
  // The site's title template adds the church's name.
  return p ? { title: p.title, description: p.intro || undefined } : {}
}

/**
 * A page the church added itself (Growth and Embark): /missions, /our-story and so on. It is a heading and a
 * list of the same ready-made sections the home page can hold, dressed in the design in use. Built and edited
 * with "Edit this page" on the site.
 */
export default async function OwnPage({ params }: { params: Promise<{ page: string }> }) {
  const page = await find((await params).page)
  if (!page) notFound()
  const [church, lang, links, blocks] = await Promise.all([currentChurch(), getLang(), menuPages(), shownBlocks(page.blocks)])
  const t = makeT(lang, namesOf(church), await wordingFor(church))
  return (
    <div className="fp fp--page">
      <LookTheme />
      <div className="head" data-kk-sec="top" data-kk-first="">
        <div className="nav">
          <a href="/" className="brand" aria-label={t('{church} home')}>
            {church.logo.onLight ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="emblem emblem--logo" src={church.logo.onLight} alt="" />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="emblem" src={church.logo.mark} alt="" />
                <span className="brand-mark">{church.short}</span>
              </>
            )}
          </a>
          {links.length > 1 && (
            <nav className="pg-links" aria-label={t('Pages')}>
              {links.map((l) => (
                <a key={l.slug} href={`/${l.slug}`} aria-current={l.slug === page.slug ? 'page' : undefined}>
                  {l.title}
                </a>
              ))}
            </nav>
          )}
          <a className="back" href="/">
            <BackArrow />
            {t('Back to home')}
          </a>
        </div>
        <div className="intro">
          <h1 className="h1">{page.title}</h1>
          {page.intro && <p className="lede">{page.intro}</p>}
        </div>
      </div>
      <main className="pg-body">
        {blocks.map((b) => (
          <Added key={b.id} block={b} data-kk-sec={blockKey(b.id)} />
        ))}
      </main>
      <div className="foot">{pinnedPackage() ? church.name : t('{church} · demo site for Kingdom Kit. {short} is fictional.')}</div>
    </div>
  )
}
