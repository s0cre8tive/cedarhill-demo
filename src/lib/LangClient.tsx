'use client'

import React, { createContext, useContext, useMemo } from 'react'
import { DEFAULT_NAMES, makeT, setSavedSpanish, type Lang, type T } from './lang'
import type { ChurchNames } from '../churches/churches'

const Ctx = createContext<{ lang: Lang; names: ChurchNames }>({ lang: 'en', names: DEFAULT_NAMES })
export function LangProvider({ lang, names, saved, children }: { lang: Lang; names: ChurchNames; saved?: Record<string, string>; children: React.ReactNode }) {
  if (saved) setSavedSpanish(saved)
  const value = useMemo(() => ({ lang, names }), [lang, names])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
/** For client components: const t = useT() */
export function useT(): T {
  const { lang, names } = useContext(Ctx)
  return useMemo(() => makeT(lang, names), [lang, names])
}
export const useLang = () => useContext(Ctx).lang
/** The current church's names, for wording that isn't passed through t(). */
export const useChurchNames = () => useContext(Ctx).names
/** Translates a plain string inside any component: <Tx>Phone</Tx> */
export function Tx({ children }: { children: string }) {
  return <>{useT()(children)}</>
}
