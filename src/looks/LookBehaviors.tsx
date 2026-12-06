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
    return () => off.forEach((f) => f())
  }, [])
  return null
}
