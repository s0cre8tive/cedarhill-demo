import React from 'react'
import type { Metadata } from 'next'
import '@fontsource/anton'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'
import '@/looks/added.css'
import { getLang } from '@/lib/langServer'
import { LangProvider } from '@/lib/LangClient'
import { wordingFor } from '@/lib/wordingServer'
import { siteEditor } from '@/lib/siteEditorServer'
import { DashboardLink, SiteEditor } from '@/components/SiteEditor'
import { currentChurch } from '@/churches/current'
import { namesOf } from '@/churches/churches'
import { pinnedPackage } from '@/lib/packageView'
import { goneAnchors } from '@/lib/site'
import { draftState } from '@/lib/draft'
import { churchJsonLd, siteFacts } from '@/lib/seo'
import { ComingSoon, DraftBar } from '@/components/ComingSoon'
import { PublishedPopup } from '@/components/PublishedPopup'
import { getPayloadClient } from '@/lib/site'
import { savedSpanish } from '@/lib/spanish'
import { StickyTop } from '@/components/StickyTop'

/** The browser tab shows Kingdom Kit's mark until the church uploads its own small icon. */
const tabIcons = (c: { favicon?: string }) => (c.favicon ? { icon: c.favicon, apple: c.favicon } : { icon: '/kingdom-kit/favicon.png', apple: '/kingdom-kit/apple-touch-icon.png' })

/** Page titles end with the church's name: a page that sets "Plan your visit" shows "Plan your visit · Lantern Street". */
export async function generateMetadata(): Promise<Metadata> {
  const c = await currentChurch()
  const headline = c.headline.join(' ')
  // A draft site is kept out of search until it is published.
  if (c.fromSetup && !c.published) return { title: c.name, robots: { index: false, follow: false }, icons: tabIcons(c) }
  const { base, image } = await siteFacts()
  const title = `${c.name} · ${c.town}`
  const description = `${c.lede} ${headline}${pinnedPackage() ? '' : ' (Demo site for Kingdom Kit.)'}`
  return {
    metadataBase: new URL(base),
    title: { default: title, template: `%s · ${c.short}` },
    description,
    icons: tabIcons(c),
    // What shows when someone texts or posts the link: the church's name and its header photo.
    openGraph: { type: 'website', siteName: c.name, title, description, url: base, images: image ? [{ url: image }] : undefined },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, images: image ? [image] : undefined },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [lang, church] = await Promise.all([getLang(), currentChurch()])
  const { draft, staff } = await draftState(church)
  // Not published yet: visitors get a short holding page and none of the site.
  if (draft && !staff) {
    return (
      <html lang={lang}>
        <body style={{ margin: 0 }}>
          <ComingSoon church={church} admin="/admin" />
        </body>
      </html>
    )
  }
  const [own, editor, gone, ld, facts] = await Promise.all([wordingFor(church), siteEditor(church), goneAnchors(), churchJsonLd(), siteFacts()])
  // Links to sections this church's site leaves out are left out of the menu and footer too.
  const safe = gone.filter((k) => /^[A-Za-z0-9_-]+$/.test(k))
  const goneCss = safe.length ? `${safe.map((k) => `a[href$="#${k}"]`).join(',')},${safe.map((k) => `li:has(>a[href$="#${k}"]:only-child)`).join(',')}{display:none!important}` : ''
  // Names and other short lines the site put into Spanish, for the parts of a page that run in the browser.
  const saved = lang === 'es' ? Object.fromEntries(Object.entries(await savedSpanish(await getPayloadClient())).filter(([k]) => k.length <= 40).slice(0, 300)) : undefined
  return (
    <html lang={lang}>
      <body>
        {goneCss && <style dangerouslySetInnerHTML={{ __html: goneCss }} />}
        {draft && <DraftBar admin="/admin" />}
        {/* Right after publishing, staff land here and see their score and what would raise it. */}
        {church.fromSetup && church.published && <PublishedPopup />}
        {/* Tells Google and AI tools this is a church: name, address, phone and service times. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
        {/* The church's own Google Analytics, if it added one. Never on a draft. */}
        {facts.analyticsId && !draft && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${facts.analyticsId}`} />
            <script dangerouslySetInnerHTML={{ __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${facts.analyticsId}');` }} />
          </>
        )}
        <LangProvider lang={lang} names={namesOf(church)} own={own} saved={saved}>
          {children}
          {/* The menu follows the visitor down the page, and long pages get a Back to top button. */}
          <StickyTop />
        </LangProvider>
        {/* Signed-in staff only: click any line to rewrite it, drag sections, replace photos. */}
        {editor && lang === 'en' && <SiteEditor {...editor} />}
        {editor && lang !== 'en' && <DashboardLink admin={editor.admin} />}
      </body>
    </html>
  )
}
