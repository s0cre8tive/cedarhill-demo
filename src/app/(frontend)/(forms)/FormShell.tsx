import React from 'react'
import { getLang, getT } from '@/lib/langServer'
import { makeT, type T } from '@/lib/lang'
import { wordingFor } from '@/lib/wordingServer'
import { GATED_PAGES, has } from '@/lib/packageView'
import { viewHas, viewPackage } from '@/lib/viewPackage'
import type { SiteInfo } from '@/lib/site'
import { LookTheme } from '@/looks/LookTheme'
import { currentChurch } from '@/churches/current'
import { namesOf } from '@/churches/churches'
import { pinnedPackage } from '@/lib/packageView'
import { getHomeData } from '@/lib/site'
import { getLookExtras } from '@/looks/extras'
import { currentLook } from '@/looks/current'
import { lookBySlug } from '@/looks/looks'
import { SharedBody } from '@/looks/Shared'
import { Lantern } from '@/looks/Lantern'
import { Meadow } from '@/looks/Meadow'
import { Hearth } from '@/looks/Hearth'
import { Summit } from '@/looks/Summit'
import { Riverbend } from '@/looks/Riverbend'
import { Daybreak } from '@/looks/Daybreak'
import { Renew } from '@/looks/Renew'
import { Bloom } from '@/looks/Bloom'
import { Overflow } from '@/looks/Overflow'
import { Anthem } from '@/looks/Anthem'
import { Mosaic } from '@/looks/Mosaic'
import '../forms.css'

// Every design with its own layout shows the shared pages inside its own menu and footer.
const OWN = { lantern: Lantern, meadow: Meadow, hearth: Hearth, summit: Summit, riverbend: Riverbend, daybreak: Daybreak, renew: Renew, bloom: Bloom, overflow: Overflow, anthem: Anthem, mosaic: Mosaic } as const

type Props = {
  decor: 'arc' | 'glow' | 'rays'
  kicker: string
  title: React.ReactNode
  lede: string
  extra?: React.ReactNode
  aside: React.ReactNode
  children: React.ReactNode
  /** A page that fills the width itself, with no reading card and no side cards (only inside a design's own layout). */
  wide?: 'wide' | 'cards'
}

export const BackArrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5" />
    <path d="M11 18l-6-6 6-6" />
  </svg>
)

/** Puts every piece of plain text written inside a page through t(), so a page reads in the visitor's language. */
function inLang(node: React.ReactNode, t: T): React.ReactNode {
  if (typeof node === 'string') {
    const core = node.trim()
    if (!core) return node
    const at = node.indexOf(core)
    return node.slice(0, at) + t(core) + node.slice(at + core.length)
  }
  if (Array.isArray(node)) return React.Children.map(node, (n) => inLang(n, t))
  if (React.isValidElement(node)) {
    const kids = (node.props as { children?: React.ReactNode }).children
    return kids === undefined ? node : React.cloneElement(node, undefined, ...React.Children.toArray(kids).map((k) => inLang(k, t)))
  }
  return node
}

export async function FormShell(p: Props) {
  const [lang, spanish, church] = await Promise.all([getLang(), viewHas('spanish'), currentChurch()])
  const own = await wordingFor(church)
  const t = makeT(lang, namesOf(church), own)
  const { decor } = p
  const kicker = t(p.kicker)
  const lede = t(p.lede)
  const [title, extra, aside, children] = lang === 'es' ? [p.title, p.extra, p.aside, p.children].map((n) => inLang(n, t)) : [p.title, p.extra, p.aside, p.children]
  const look = await currentLook()
  if (look in OWN) {
    const [data, pkg, extras] = await Promise.all([getHomeData(), viewPackage(), getLookExtras()])
    const on = { guestCare: has(pkg, 'guestCare'), sundays: has(pkg, 'sundays'), emailList: has(pkg, 'emailList'), library: has(pkg, 'library'), spanish: has(pkg, 'spanish') }
    const Design = OWN[look as keyof typeof OWN] as React.ComponentType<Record<string, unknown>>
    const body = (
      <SharedBody kicker={kicker} title={title} lede={lede} extra={extra} aside={aside} wide={p.wide}>
        {children}
      </SharedBody>
    )
    // "shared" is not one of a design's own pages, so its menu treats this as an inner page.
    return <Design look={lookBySlug(look)} data={data} on={on} extras={extras} t={makeT(lang, namesOf(data.church), await wordingFor(data.church))} lang={lang} page="shared" shared={body} />
  }
  return (
    <div className="fp">
      <LookTheme />
      <div className="head">
        {decor === 'arc' && (
          <svg className="head-arc" viewBox="0 0 640 400" aria-hidden="true">
            <path d="M20 380 Q320 -120 620 380" />
            <path d="M60 380 Q320 -40 580 380" />
            <path d="M100 380 Q320 40 540 380" />
          </svg>
        )}
        {decor === 'glow' && <div className="glow" aria-hidden="true" />}
        {decor === 'rays' && <div className="rays" aria-hidden="true" />}
        <div className="nav">
          <a href="/" className="brand" aria-label={t('{church} home')}>
            {church.logo.onLight ? (
              <img className="emblem emblem--logo" src={church.logo.onLight} alt="" />
            ) : (
              <>
                <img className="emblem" src={church.logo.mark} alt="" />
                <span className="brand-mark">{church.short}</span>
              </>
            )}
          </a>
          {spanish && (
            <a className="back" href={lang === 'es' ? '?lang=en' : '?lang=es'} style={{ marginLeft: 'auto' }}>
              {lang === 'es' ? 'English' : 'Español'}
            </a>
          )}
          <a className="back" href="/">
            <BackArrow />
            {t('Back to home')}
          </a>
        </div>
        <div className="intro">
          <p className="kicker">{kicker}</p>
          <h1 className="h1">{title}</h1>
          <p className="lede">{lede}</p>
          {extra}
        </div>
      </div>
      <div className="body">
        <div className="card">{children}</div>
        <div className="aside">{aside}</div>
      </div>
      <div className="foot">{pinnedPackage() ? church.name : t('{church} · demo site for Kingdom Kit. {short} is fictional.')}</div>
    </div>
  )
}

export async function TimesCard({ info, title = 'When we gather' }: { info: SiteInfo; title?: string }) {
  const t = await getT()
  return (
    <div className="info dark">
      <h3>{t(title)}</h3>
      {info.services.map((s) => (
        <div className="trow" key={s.name + s.time}>
          <b>{t(s.name)}</b>
          <span>{s.time}</span>
        </div>
      ))}
    </div>
  )
}

const LINKS = [
  ['/visit', 'Plan a visit'],
  ['/connect', 'Fill out a connect card'],
  ['/serve', 'Serve on a team'],
  ['/member', 'Become a member'],
  ['/salvation', 'I said yes to Jesus'],
  ['/prayer', 'Submit a prayer request'],
] as const

export async function OtherSteps({ current }: { current: string }) {
  // Leave out pages the package being viewed doesn't include.
  const pkg = await viewPackage()
  const t = await getT()
  const open = (h: string) => {
    const f = GATED_PAGES[h.split('/')[1] ?? '']
    return !f || has(pkg, f)
  }
  return (
    <div className="info">
      <h3>{t('Other next steps')}</h3>
      {LINKS.filter(([h]) => h !== current && open(h)).map(([h, l]) => (
        <a key={h} className="olink" href={h}>
          {t(l)} <span aria-hidden="true">→</span>
        </a>
      ))}
    </div>
  )
}
