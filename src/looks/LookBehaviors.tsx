'use client'

import { useEffect } from 'react'

/** The small bits of behavior the designs need: phone menu, hero slideshow and the sermon search. */
export function LookBehaviors() {
  useEffect(() => {
    const off: Array<() => void> = []
    const on = <K extends keyof HTMLElementEventMap>(el: Element | null, ev: K, fn: (e: Event) => void) => {
      if (!el) return
      el.addEventListener(ev, fn)
      off.push(() => el.removeEventListener(ev, fn))
    }

    const nav = document.querySelector('.lk .nav')
    const menu = document.querySelector('.lk .menu')
    on(menu, 'click', () => {
      const open = nav?.classList.toggle('open')
      menu?.setAttribute('aria-expanded', String(Boolean(open)))
    })
    document.querySelectorAll('.lk .mobile a').forEach((a) => on(a, 'click', () => nav?.classList.remove('open')))

    const hero = document.querySelector('.lk .hero')
    const pause = document.querySelector<HTMLButtonElement>('.lk .pause')
    if (hero && pause) {
      const slides = Array.from(document.querySelectorAll('.lk .slide'))
      const dots = Array.from(document.querySelectorAll('.lk .dots button'))
      let cur = 0
      let play = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let timer: ReturnType<typeof setInterval> | undefined
      const show = (i: number) => {
        cur = i
        slides.forEach((x, j) => x.classList.toggle('on', j === i))
        dots.forEach((d, j) => d.classList.toggle('on', j === i))
      }
      const go = () => {
        clearInterval(timer)
        if (play && slides.length > 1) timer = setInterval(() => show((cur + 1) % slides.length), 6000)
      }
      const label = () => {
        hero.classList.toggle('paused', !play)
        pause.setAttribute('aria-label', play ? 'Pause the slideshow' : 'Play the slideshow')
        pause.dataset.state = play ? 'playing' : 'paused'
      }
      dots.forEach((d, j) => on(d, 'click', () => (show(j), go())))
      on(pause, 'click', () => {
        play = !play
        label()
        go()
      })
      label()
      go()
      off.push(() => clearInterval(timer))
    }

    const lib = document.getElementById('lib')
    const q = document.getElementById('lib-q') as HTMLInputElement | null
    if (lib && q) {
      const none = document.getElementById('lib-none')
      on(q, 'input', () => {
        const s = q.value.toLowerCase().trim()
        let n = 0
        Array.from(lib.children).forEach((c) => {
          const ok = !s || ((c as HTMLElement).dataset.q ?? '').includes(s)
          ;(c as HTMLElement).hidden = !ok
          if (ok) n++
        })
        if (none) none.style.display = n ? 'none' : 'block'
      })
    }
    // Countdown to the next service (Social designs).
    const count = document.getElementById('count')
    if (count) {
      const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
      const want = Math.max(0, days.indexOf((count.dataset.day ?? 'sunday').toLowerCase()))
      const m = (count.dataset.time ?? '').match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i)
      let hour = m ? Number(m[1]) % 12 : 10
      if (m?.[3]?.toLowerCase() === 'pm') hour += 12
      const min = m?.[2] ? Number(m[2]) : 0
      const next = () => {
        const now = new Date()
        const t = new Date(now)
        t.setHours(hour, min, 0, 0)
        t.setDate(t.getDate() + ((want - now.getDay() + 7) % 7))
        if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 7)
        return t
      }
      let target = next()
      const tick = () => {
        let left = Math.floor((target.getTime() - Date.now()) / 1000)
        if (left < 0) {
          target = next()
          left = 0
        }
        const v = { d: Math.floor(left / 86400), h: Math.floor(left / 3600) % 24, m: Math.floor(left / 60) % 60, s: left % 60 }
        ;(Object.keys(v) as Array<keyof typeof v>).forEach((k) => {
          const el = count.querySelector(`[data-u=${k}]`)
          if (el) el.textContent = k === 'd' ? String(v[k]) : String(v[k]).padStart(2, '0')
        })
      }
      tick()
      const iv = setInterval(tick, 1000)
      off.push(() => clearInterval(iv))
    }

    // Copy the verse caption.
    const cap = document.getElementById('copy-cap')
    on(cap, 'click', () => {
      const out = document.getElementById('copied')
      const text = cap?.dataset.cap ?? ''
      const done = (ok: boolean) => {
        if (out) out.textContent = ok ? (cap?.dataset.done ?? 'Copied.') : text
      }
      try {
        navigator.clipboard.writeText(text).then(
          () => done(true),
          () => done(false),
        )
      } catch {
        done(false)
      }
    })

    return () => off.forEach((f) => f())
  }, [])
  return null
}
