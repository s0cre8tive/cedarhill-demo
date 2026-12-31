'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

export type MenuGroup = { id: string; title: string; note: string; items: Array<{ label: string; href: string; weekly: boolean }> }

/**
 * Draws the side menu as a short list of titles that open and close (Veronica, Dec 30, 2026: "you can push the
 * main menu title and the menu retracts"). Only the group you are working in starts open, so the menu is a
 * handful of lines, not forty. Which groups are open is remembered on this device.
 *
 * Choosing a screen keeps the menu where it was (a tester, Dec 30, 2026: "it takes you back to the top every time"):
 * links open without reloading the menu, and if the whole page does reload, the menu scrolls back to the same spot.
 */
const SPOT = 'ch-menu-spot'
const OPEN = 'ch-menu-open'
const scroller = (el: HTMLElement | null) => {
  for (let n = el?.parentElement ?? null; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n
  }
  return null
}

const ICON: Record<string, string> = {
  website: 'M3 5h18v14H3z M3 9h18 M7 7h.01',
  people: 'M4 6h16v10H8l-4 4z M8 10h8 M8 13h5',
  marketing: 'M4 10v4l10 5V5z M14 9a3 3 0 0 1 0 6 M6 14v4h3',
  sundays: 'M5 5h14v15H5z M5 9h14 M9 3v4 M15 3v4 M9 14l2 2 4-4',
  team: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M16 11a3 3 0 1 0 0-6 M3 20a5 5 0 0 1 10 0 M14 15a5 5 0 0 1 7 5',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1',
}
const Ic = ({ id }: { id: string }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {(ICON[id] ?? ICON.website).split(' M').map((d, i) => (
      <path key={i} d={i ? `M${d}` : d} />
    ))}
  </svg>
)

export function SideMenuClient({ groups, home, help }: { groups: MenuGroup[]; home: boolean; help: boolean; startSimple?: boolean }) {
  const path = usePathname() || ''
  const admin = '/admin'
  const here = (href: string) => {
    const full = admin + href
    return path === full || path.startsWith(full + '/')
  }
  const current = groups.find((g) => g.items.some((i) => here(i.href)))?.id
  // Before the saved choice is read: only the group you are in. On the home screen every group starts closed.
  const [open, setOpen] = useState<string[]>(() => (groups.length === 1 ? [groups[0].id] : current ? [current] : []))

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OPEN) || 'null') as string[] | null
      if (Array.isArray(saved)) setOpen([...new Set([...saved, ...(current ? [current] : [])])])
    } catch {
      /* nothing remembered */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Arriving on a screen opens its group, so you can always see where you are.
  useEffect(() => {
    if (current) setOpen((o) => (o.includes(current) ? o : [...o, current]))
  }, [current])

  const toggle = (id: string) =>
    setOpen((o) => {
      const next = o.includes(id) ? o.filter((x) => x !== id) : [...o, id]
      try {
        localStorage.setItem(OPEN, JSON.stringify(next))
      } catch {
        /* not remembered, still switched */
      }
      return next
    })

  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const wrap = scroller(box.current) ?? box.current?.closest<HTMLElement>('.nav__scroll') ?? null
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
  }, [])

  return (
    <div className="ch-menu" ref={box}>
      {home && (
        <Link prefetch={false} className={`ch-menu__home${path === admin ? ' is-here' : ''}`} href={admin} aria-current={path === admin ? 'page' : undefined}>
          Home
        </Link>
      )}
      {help && (
        <Link prefetch={false} className={`ch-menu__help${here('/help') ? ' is-here' : ''}`} href={`${admin}/help`} aria-current={here('/help') ? 'page' : undefined}>
          <span aria-hidden="true">?</span> How do I…?
        </Link>
      )}
      {help && (
        <Link prefetch={false} className={`ch-menu__help ch-menu__tuts${here('/tutorials') ? ' is-here' : ''}`} href={`${admin}/tutorials`} aria-current={here('/tutorials') ? 'page' : undefined}>
          <span aria-hidden="true">▶</span> Tutorials
        </Link>
      )}
      {groups.map((g) => {
        const isOpen = open.includes(g.id)
        const split = g.items.findIndex((i) => !i.weekly)
        return (
          <section key={g.id} className={`ch-menu__group${isOpen ? ' is-open' : ''}${g.id === current ? ' has-here' : ''}`}>
            <h3>
              <button type="button" aria-expanded={isOpen} aria-controls={`ch-menu-${g.id}`} onClick={() => toggle(g.id)} title={g.note}>
                <Ic id={g.id} />
                <span>{g.title}</span>
                <i aria-hidden="true" />
              </button>
            </h3>
            <div className="ch-menu__fold" id={`ch-menu-${g.id}`} aria-hidden={!isOpen}>
              <div>
                {g.items.map((i, n) => (
                  <Link
                    prefetch={false}
                    key={i.href}
                    href={admin + i.href}
                    tabIndex={isOpen ? undefined : -1}
                    className={`${here(i.href) ? 'is-here' : ''}${n === split && split > 0 ? ' is-more' : ''}` || undefined}
                    aria-current={here(i.href) ? 'page' : undefined}
                  >
                    {i.label}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
