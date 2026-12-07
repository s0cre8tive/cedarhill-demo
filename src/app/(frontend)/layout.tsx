import React from 'react'
import '@fontsource/anton'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'
import { getLang } from '@/lib/langServer'
import { LangProvider } from '@/lib/LangClient'

export const metadata = {
  title: 'Cedar Hill Church · Maple Grove',
  description: 'Cedar Hill Church is a church family in Maple Grove. Deep roots, open doors. (Demo site for Kingdom Kit.)',
  icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang()
  return (
    <html lang={lang}>
      <body>
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  )
}
