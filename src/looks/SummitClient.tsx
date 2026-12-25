'use client'

import { useEffect } from 'react'

/**
 * The parts of Summit's pages that need the browser and are Summit's alone: numbers that count up, the
 * ministries photo that follows the row in view, and the sermon library's series buttons and search.
 * Pop-up forms, the phone menu and the changing header photo come from LanternClient.tsx.
 * Riverbend uses the sermon library part too, so the design's root class is passed in.
 */
export function SummitBehaviors({ root: rootSel = '.sm' }: { root?: string }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(rootSel)
    if (!root) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const off: Array<() => void> = []
    const on = (el: Element, type: string, fn: EventListener) => {
      el.addEventListener(type, fn)
      off.push(() => el.removeEventListener(type, fn))
    }

    // Numbers count up once.
    let frame = 0
    if (!calm) {
      const els = Array.from(root.querySelectorAll<HTMLElement>('[data-count]'))
      const t0 = performance.now()
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / 1400)
        els.forEach((el) => (el.textContent = String(Math.round(Number(el.dataset.count) * (1 - Math.pow(1 - k, 3))))))
        if (k < 1) frame = requestAnimationFrame(step)
      }
      if (els.length) frame = requestAnimationFrame(step)
    }

    // Ministries: the photo follows the row under the pointer or keyboard focus.
    const rows = Array.from(root.querySelectorAll<HTMLElement>('.js-min .row'))
    const pics = Array.from(root.querySelectorAll<HTMLElement>('.js-min-ph img'))
    rows.forEach((row, i) => {
      const show = () => {
        rows.forEach((r) => r.parentElement?.classList.toggle('on', r === row))
        if (pics.length) pics.forEach((im, k) => im.classList.toggle('on', k === i))
      }
      on(row, 'mouseenter', show)
      on(row, 'focus', show)
    })

    // Sermon library: series buttons and search.
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.js-lib article'))
    const chips = Array.from(root.querySelectorAll<HTMLElement>('.js-chip'))
    const q = root.querySelector<HTMLInputElement>('.js-lib-q')
    const none = root.querySelector<HTMLElement>('.js-lib-none')
    let series = ''
    const filter = () => {
      const words = (q?.value ?? '').trim().toLowerCase()
      let n = 0
      cards.forEach((a) => {
        const ok = (!series || a.dataset.series === series) && (!words || (a.dataset.q ?? '').includes(words))
        a.hidden = !ok
        if (ok) n++
      })
      if (none) none.hidden = n > 0
    }
    chips.forEach((c) =>
      on(c, 'click', () => {
        series = c.dataset.series ?? ''
        chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)))
        filter()
      }),
    )
    if (q) on(q, 'input', filter)

    return () => {
      cancelAnimationFrame(frame)
      off.forEach((f) => f())
    }
  }, [rootSel])
  return null
}
