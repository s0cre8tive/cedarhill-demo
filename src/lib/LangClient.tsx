'use client'

import React, { createContext, useContext, useMemo } from 'react'
import { makeT, type Lang, type T } from './lang'

const Ctx = createContext<Lang>('en')
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>
}
/** For client components: const t = useT() */
export function useT(): T {
  const lang = useContext(Ctx)
  return useMemo(() => makeT(lang), [lang])
}
export const useLang = () => useContext(Ctx)
/** Translates a plain string inside any component: <Tx>Phone</Tx> */
export function Tx({ children }: { children: string }) {
  return <>{useT()(children)}</>
}
