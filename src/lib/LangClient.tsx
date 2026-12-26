'use client'

import React, { createContext, useContext, useMemo } from 'react'
import { DEFAULT_NAMES, makeT, setSavedSpanish, type Lang, type T } from './lang'
import type { ChurchNames } from '../churches/churches'

type Own = Record<string, string> | null | undefined
const Ctx = createContext<{ lang: Lang; names: ChurchNames; own?: Own }>({ lang: 'en', names: DEFAULT_NAMES })
export function LangProvider({ lang, names, own, saved, children }: { lang: Lang; names: ChurchNames; own?: Own; saved?: Record<string, string>; children: React.ReactNode }) {
  if (saved) setSavedSpanish(saved)
  const value = useMemo(() => ({ lang, names, own }), [lang, names, own])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
/** For client components: const t = useT() */
export function useT(): T {
  const { lang, names, own } = useContext(Ctx)
  return useMemo(() => makeT(lang, names, own), [lang, names, own])
}
export const useLang = () => useContext(Ctx).lang
/** The current church's names, for wording that isn't passed through t(). */
export const useChurchNames = () => useContext(Ctx).names
/** Translates a plain string inside any component: <Tx>Phone</Tx> */
export function Tx({ children }: { children: string }) {
  return <>{useT()(children)}</>
}
