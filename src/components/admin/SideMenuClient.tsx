'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

export type MenuGroup = { id: string; title: string; note: string; items: Array<{ label: string; href: string; weekly: boolean }> }

/**
 * Draws the side menu by category. "The basics" shows the jobs done most weeks; "Everything" shows the rest.
 * The choice is remembered on this device. The link for the screen you are on is marked.
 *
 * Choosing a screen keeps the menu where it was (a tester, Dec 30, 2026: "it takes you back to the top every time"):
 * links open without reloading the menu, and if the whole page does reload, the menu scrolls back to the same spot.
 */
const SPOT = 'ch-menu-spot'
const scroller = (el: HTMLElement | null) => {
  for (let n = el?.parentElement ?? null; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n
  }
  return null
}
export function SideMenuClient({ groups, home, help, startSimple }: { groups: MenuGroup[]; home: boolean; help: boolean; startSimple: boolean }) {
  const path = usePathname() || ''
  const [simple, setSimple] = useState(startSimple)
  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem('ch-menu')
    } catch {
      /* private browsing: use the default */
    }
    if (saved === 'simple' || saved === 'full') setSimple(saved === 'simple')
  }, [])
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const wrap = scroller(box.current)
    try {
      const y = Number(sessionStorage.getItem(SPOT) || 0)
      if (wrap && y > 0) wrap.scrollTop = y
    } catch {
      /* nothing remembered */
    }
    if (!wrap) return
    const keep = () => {
      try {
        sessionStorage.setItem(SPOT, String(wrap.scrollTop))
      } catch {
        /* not remembered */
      }
    }
    wrap.addEventListener('scroll', keep, { passive: true })
    return () => wrap.removeEventListener('scroll', keep)
  }, [simple])
  const flip = () => {
    const next = !simple
    setSimple(next)
    try {
      localStorage.setItem('ch-menu', next ? 'simple' : 'full')
    } catch {
      /* not remembered, still switched */
    }
  }
  const admin = '/admin'
  const here = (href: string) => {
    const full = admin + href
    return path === full || path.startsWith(full + '/')
  }
  // Someone already on a screen outside the basics should still see where they are.
  const shown = (g: MenuGroup) => g.items.filter((i) => !simple || i.weekly || here(i.href))
  const hasMore = groups.some((g) => g.items.some((i) => !i.weekly))
  return (
    <div className="ch-menu" ref={box}>
      {home && (
        <Link prefetch={false} className={`ch-menu__home${path === admin ? ' is-here' : ''}`} href={admin} aria-current={path === admin ? 'page' : undefined}>
          This week
        </Link>
      )}
      {help && (
        <Link prefetch={false} className={`ch-menu__help${here('/help') ? ' is-here' : ''}`} href={`${admin}/help`} aria-current={here('/help') ? 'page' : undefined}>
          <span aria-hidden="true">?</span> How do I…?
        </Link>
      )}
      {groups.map((g) => {
        const items = shown(g)
        if (!items.length) return null
        return (
          <section key={g.id} className="ch-menu__group" aria-label={g.title}>
            <h3>{g.title}</h3>
            <p className="ch-menu__note">{g.note}</p>
            {items.map((i) => (
              <Link prefetch={false} key={i.href} href={admin + i.href} className={here(i.href) ? 'is-here' : undefined} aria-current={here(i.href) ? 'page' : undefined}>
                {i.label}
              </Link>
            ))}
          </section>
        )
      })}
      {hasMore && (
        <button type="button" className="ch-menu__more" onClick={flip} aria-pressed={!simple}>
          {simple ? 'Show everything' : 'Show only the basics'}
        </button>
      )}
    </div>
  )
}
