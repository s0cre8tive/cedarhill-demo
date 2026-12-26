import React from 'react'
import type { Metadata } from 'next'
import '@fontsource/anton'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'
import { getLang } from '@/lib/langServer'
import { LangProvider } from '@/lib/LangClient'
import { currentChurch } from '@/churches/current'
import { namesOf } from '@/churches/churches'
import { pinnedPackage } from '@/lib/packageView'
import { getPayloadClient } from '@/lib/site'
import { savedSpanish } from '@/lib/spanish'

/** Page titles end with the church's name: a page that sets "Plan your visit" shows "Plan your visit · Lantern Street". */
export async function generateMetadata(): Promise<Metadata> {
  const c = await currentChurch()
  const headline = c.headline.join(' ')
  return {
    title: { default: `${c.name} · ${c.town}`, template: `%s · ${c.short}` },
    description: `${c.lede} ${headline}${pinnedPackage() ? '' : ' (Demo site for Kingdom Kit.)'}`,
    icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [lang, church] = await Promise.all([getLang(), currentChurch()])
  // Names and other short lines the site put into Spanish, for the parts of a page that run in the browser.
  const saved = lang === 'es' ? Object.fromEntries(Object.entries(await savedSpanish(await getPayloadClient())).filter(([k]) => k.length <= 40).slice(0, 300)) : undefined
  return (
    <html lang={lang}>
      <body>
        <LangProvider lang={lang} names={namesOf(church)} saved={saved}>
          {children}
        </LangProvider>
      </body>
    </html>
  )
}
