'use client'

import { useEffect } from 'react'

/** Renew's own browser part: the campus buttons on the Events page. Pop-ups, the phone menu and the sermon search are shared. */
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
    return () => off.forEach((f) => f())
  }, [])
  return null
}
