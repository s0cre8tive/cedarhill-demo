'use client'
import { useEffect } from 'react'

/**
 * Keeps your place when a switch reloads the page (the demo's plan and design switches).
 * A tester (Dec 30, 2026): "the page shouldn't reset every time you choose an option, it takes you back to the top."
 *
 * `links` are the switches to watch. With `stay`, a plan switch reopens the page you are on instead of the first page.
 */
const KEY = 'kk-place'

export function KeepPlace({ links, stay }: { links: string; stay?: string }) {
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null') as { y: number; t: number } | null
      sessionStorage.removeItem(KEY)
      if (saved && Date.now() - saved.t < 15000 && saved.y > 0) {
        const go = () => window.scrollTo(0, Math.min(saved.y, document.documentElement.scrollHeight - window.innerHeight))
        requestAnimationFrame(() => requestAnimationFrame(go))
        // Photos above the spot can still be loading; settle once more.
        const again = window.setTimeout(go, 450)
        const stop = () => window.clearTimeout(again)
        window.addEventListener('wheel', stop, { once: true, passive: true })
        window.addEventListener('touchstart', stop, { once: true, passive: true })
      }
    } catch {
      /* no saved place: start at the top as usual */
    }
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.(links) as HTMLAnchorElement | null
      if (!a) return
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ y: window.scrollY, t: Date.now() }))
      } catch {
        /* place not kept; the switch still works */
      }
      if (stay && a.matches(stay)) {
        const pick = new URL(a.href, window.location.href).searchParams.get('package')
        if (!pick) return
        e.preventDefault()
        const to = new URL(window.location.href)
        to.searchParams.set('package', pick)
        window.location.assign(to.toString())
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [links, stay])
  return null
}
