'use client'

import { useEffect } from 'react'

/** Renew's own browser part: the campus buttons on the Events page and the home header's scroll movement. Pop-ups, the phone menu and the sermon search are shared. */
export function RenewBehaviors() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.rn')
    if (!root) return
    const chips = Array.from(root.querySelectorAll<HTMLElement>('.js-ev-chip'))
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.js-evs article'))
    const none = root.querySelector<HTMLElement>('.js-ev-none')
    const off: Array<() => void> = []
    chips.forEach((c) => {
      const fn = () => {
        const pick = c.dataset.c ?? ''
        let n = 0
        chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)))
        cards.forEach((a) => {
          // An event with no campus is for every campus.
          const ok = !pick || a.dataset.c === pick || (!a.dataset.c && pick !== 'Online')
          a.hidden = !ok
          if (ok) n++
        })
        if (none) none.hidden = n > 0
      }
      c.addEventListener('click', fn)
      off.push(() => c.removeEventListener('click', fn))
    })
    // The home header: as it scrolls away, its words lift and fade and its photo drifts. Skipped when the
    // visitor has asked for less motion.
    const hero = root.querySelector<HTMLElement>('.hero')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (hero) {
      let frame = 0
      const place = () => {
        frame = 0
        if (calm.matches) return hero.style.removeProperty('--hp')
        const box = hero.getBoundingClientRect()
        const start = Math.max(0, box.top + window.scrollY - 120)
        const p = Math.min(1, Math.max(0, (window.scrollY - start) / Math.max(1, box.height)))
        hero.style.setProperty('--hp', p.toFixed(3))
      }
      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(place)
      }
      place()
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onScroll)
      calm.addEventListener('change', onScroll)
      off.push(() => {
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onScroll)
        calm.removeEventListener('change', onScroll)
        if (frame) cancelAnimationFrame(frame)
      })
    }
    return () => off.forEach((f) => f())
  }, [])
  return null
}
