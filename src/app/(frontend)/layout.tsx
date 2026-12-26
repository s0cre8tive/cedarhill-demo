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
import { SiteEditor } from '@/components/SiteEditor'
import { currentChurch } from '@/churches/current'
import { namesOf } from '@/churches/churches'
import { pinnedPackage } from '@/lib/packageView'
import { goneAnchors } from '@/lib/site'
import { draftState } from '@/lib/draft'
import { ComingSoon, DraftBar } from '@/components/ComingSoon'

/** Page titles end with the church's name: a page that sets "Plan your visit" shows "Plan your visit · Lantern Street". */
export async function generateMetadata(): Promise<Metadata> {
  const c = await currentChurch()
  const headline = c.headline.join(' ')
  // A draft site is kept out of search until it is published.
  if (c.fromSetup && !c.published) return { title: c.name, robots: { index: false, follow: false }, icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' } }
  return {
    title: { default: `${c.name} · ${c.town}`, template: `%s · ${c.short}` },
    description: `${c.lede} ${headline}${pinnedPackage() ? '' : ' (Demo site for Kingdom Kit.)'}`,
    icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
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
  const [own, editor, gone] = await Promise.all([wordingFor(church), siteEditor(church), goneAnchors()])
  // Links to sections this church's site leaves out are left out of the menu and footer too.
  const safe = gone.filter((k) => /^[A-Za-z0-9_-]+$/.test(k))
  const goneCss = safe.length ? `${safe.map((k) => `a[href$="#${k}"]`).join(',')},${safe.map((k) => `li:has(>a[href$="#${k}"]:only-child)`).join(',')}{display:none!important}` : ''
  return (
    <html lang={lang}>
      <body>
        {goneCss && <style dangerouslySetInnerHTML={{ __html: goneCss }} />}
        {draft && <DraftBar admin="/admin" />}
        <LangProvider lang={lang} names={namesOf(church)} own={own}>
          {children}
        </LangProvider>
        {/* Signed-in staff only: click any line to rewrite it, drag sections, replace photos. */}
        {editor && lang === 'en' && <SiteEditor {...editor} />}
      </body>
    </html>
  )
}
