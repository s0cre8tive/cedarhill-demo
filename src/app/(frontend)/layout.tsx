import React from 'react'
import type { Metadata } from 'next'
import '@fontsource/anton'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'
import { getLang } from '@/lib/langServer'
import { LangProvider } from '@/lib/LangClient'
import { wordingFor } from '@/lib/wordingServer'
import { currentChurch } from '@/churches/current'
import { namesOf } from '@/churches/churches'
import { pinnedPackage } from '@/lib/packageView'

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
  const own = await wordingFor(church)
  return (
    <html lang={lang}>
      <body>
        <LangProvider lang={lang} names={namesOf(church)} own={own}>
          {children}
        </LangProvider>
      </body>
    </html>
  )
}
