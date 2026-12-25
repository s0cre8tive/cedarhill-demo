'use client'

import React, { useEffect, useState, useTransition } from 'react'
import { submitForm, submitInterest } from '@/app/(frontend)/actions'
import { useT } from '@/lib/LangClient'

/**
 * The parts of Daybreak's pages that need the browser and are Daybreak's alone: the full menu, the menu bar
 * turning solid on scroll, the header's reel of clips and photos, the arrow buttons on the sideways rows, the featured
 * event and announcement close buttons, the grain that drifts behind the page, and a search carried over
 * from the menu to the sermon library. Pop-up forms, the menu button and the changing header photo come
 * from LanternClient.tsx; the sermon library's series buttons and search come from SummitClient.tsx.
 */
export function DaybreakBehaviors() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.db')
    const nav = root?.querySelector<HTMLElement>('.nav')
    if (!root || !nav) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const off: Array<() => void> = []
    const on = (el: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      el.addEventListener(type, fn, opts)
      off.push(() => el.removeEventListener(type, fn, opts))
    }

    // The menu bar turns solid after a little scrolling, and the grain drifts at half the scroll speed.
    let tick = 0
    const scrolled = () => {
      tick = 0
      nav.classList.toggle('solid', root.getBoundingClientRect().top < -30)
      if (!calm) root.style.setProperty('--gy', `${Math.round(window.scrollY * 0.5)}px`)
    }
    on(window, 'scroll', () => { if (!tick) tick = requestAnimationFrame(scrolled) }, { passive: true })
    scrolled()

    // The full menu: LanternClient opens it from the Menu button. It closes on its X, Escape, a click
    // outside it, or any link inside it. While it is open the page behind does not scroll.
    const mega = root.querySelector<HTMLElement>('.mega')
    const button = root.querySelector<HTMLElement>('.menu')
    const close = (focus = false) => {
      nav.classList.remove('open')
      button?.setAttribute('aria-expanded', 'false')
      if (focus) button?.focus()
    }
    const watcher = new MutationObserver(() => {
      const open = nav.classList.contains('open')
      document.documentElement.style.overflow = open ? 'hidden' : ''
      if (open && mega) {
        // On a phone the menu fills the screen from the bar's top edge down (the demo's package bar can sit above it).
        mega.style.setProperty('--mega-top', `${Math.max(0, Math.round(nav.getBoundingClientRect().top))}px`)
        mega.style.setProperty('--mega-h', `${Math.max(260, window.innerHeight - nav.getBoundingClientRect().bottom - 40)}px`)
        const sc = mega.querySelector('.mega__sc')
        if (sc) sc.scrollTop = 0
      }
    })
    watcher.observe(nav, { attributes: true, attributeFilter: ['class'] })
    off.push(() => {
      watcher.disconnect()
      document.documentElement.style.overflow = ''
    })
    on(nav, 'click', (e) => {
      const el = e.target as HTMLElement
      if (el === nav || el.closest('.mega a') || el.closest('.js-mega-x')) close(Boolean(el.closest('.js-mega-x')))
    })
    on(window, 'keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Escape' && nav.classList.contains('open')) close(true)
    })

    // Small buttons: the featured event and the announcement can be closed, "Discover" scrolls to the first section.
    on(root, 'click', (e) => {
      const el = e.target as HTMLElement
      if (el.closest('.js-feat-x')) root.querySelector<HTMLElement>('.js-feat')?.setAttribute('hidden', '')
      if (el.closest('.js-annc-x')) root.querySelector<HTMLElement>('.js-annc')?.setAttribute('hidden', '')
      if (el.closest('.js-discover')) root.querySelector('#week')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
      const arrow = el.closest<HTMLButtonElement>('.arrows button')
      const row = arrow && document.getElementById(arrow.parentElement?.dataset.for ?? '')
      if (arrow && row) row.scrollBy({ left: (arrow.previousElementSibling ? 1 : -1) * row.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' })
    })

    // The header reel: each clip plays through and each photo holds for a few seconds, then the next one
    // fades in over it. Something that will not load is skipped. Visitors who ask for reduced motion see
    // the first one, still.
    const reel = Array.from(root.querySelectorAll<HTMLElement>('.js-reel .clip'))
    let hold: ReturnType<typeof setTimeout> | undefined
    if (reel.length) {
      let at = 0
      let misses = 0
      const mark = (el: HTMLElement) => reel.forEach((o) => o.classList.toggle('on', o === el))
      const show = (k: number) => {
        at = k
        const el = reel[k]
        clearTimeout(hold)
        if (el instanceof HTMLVideoElement) {
          if (calm) return mark(el)
          el.currentTime = 0
          el.play().catch(() => {})
        } else {
          mark(el)
          misses = 0
          if (!calm && reel.length > 1) hold = setTimeout(next, 6000)
        }
      }
      const next = () => show((at + 1) % reel.length)
      reel.forEach((el, k) => {
        on(el, 'playing', () => {
          misses = 0
          mark(el)
        })
        on(el, 'ended', () => {
          if (k === at) next()
        })
        on(el, 'error', () => {
          if (k === at && ++misses < reel.length) next()
        })
      })
      show(0)
    }

    // A search typed in the menu arrives on the Sermons page as ?q=. Put it in the library's search box.
    const q = new URLSearchParams(window.location.search).get('q')
    const box = root.querySelector<HTMLInputElement>('.js-lib-q')
    let later: ReturnType<typeof setTimeout> | undefined
    if (q && box) {
      later = setTimeout(() => {
        box.value = q
        box.dispatchEvent(new Event('input', { bubbles: true }))
        root.querySelector('.js-lib')?.scrollIntoView({ block: 'center' })
      }, 60)
    }

    return () => {
      cancelAnimationFrame(tick)
      clearTimeout(later)
      clearTimeout(hold)
      off.forEach((f) => f())
    }
  }, [])
  return null
}

/**
 * Daybreak's newsletter box. It saves the same way as the "Stay connected" pop-up: the person lands in the
 * inbox and, when an email service is connected, on the church's email list.
 */
export function DaybreakNewsletter() {
  const t = useT()
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(0)
  const [pending, start] = useTransition()
  useEffect(() => setStarted(Date.now()), [])

  if (done)
    return (
      <p className="ok" role="status">
        {t('You’re on the list. Watch your inbox this week.')}
      </p>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setError('')
        const fd = new FormData(e.currentTarget)
        start(async () => {
          const res = await submitForm('connect', fd)
          if (res.ok) setDone(true)
          else setError(res.error)
        })
      }}
    >
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <input type="hidden" name="_started" value={started || ''} />
      <input type="hidden" name="signup_from" value="Website newsletter box" />
      <label>
        {t('First name')}
        <input name="first_name" autoComplete="given-name" required maxLength={80} />
      </label>
      <label>
        {t('Last name')}
        <input name="last_name" autoComplete="family-name" maxLength={80} />
      </label>
      <label className="wide">
        {t('Email address')}
        <input name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} />
      </label>
      <button className="btn" type="submit" disabled={pending}>
        {pending ? t('Sending…') : t('Subscribe')}
      </button>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

/**
 * The sign-up on a spotlight page (prayer leaders for a night, the guide for a fast). It lands in the
 * inbox as a sign-up tagged with what the person signed up for, the same as a ministry pop-up.
 */
export function DaybreakSignUp({ what, button, done }: { what: string; button: string; done: string }) {
  const t = useT()
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(0)
  const [pending, start] = useTransition()
  useEffect(() => setStarted(Date.now()), [])

  if (first !== null)
    return (
      <div className="form">
        <p className="ok" role="status">
          {first ? `${t('Thank you')}, ${first}. ` : ''}
          {t(done)}
        </p>
      </div>
    )
  return (
    <form
      className="form"
      aria-label={t(what)}
      onSubmit={(e) => {
        e.preventDefault()
        setError('')
        const fd = new FormData(e.currentTarget)
        start(async () => {
          const res = await submitInterest(fd)
          if (res.ok) setFirst(res.first)
          else setError(t(res.error))
        })
      }}
    >
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <input type="hidden" name="_started" value={started || ''} />
      <input type="hidden" name="what" value={what} />
      <div className="two">
        <label>
          {t('First name')}
          <input name="first_name" autoComplete="given-name" required maxLength={80} />
        </label>
        <label>
          {t('Last name')}
          <input name="last_name" autoComplete="family-name" maxLength={80} />
        </label>
      </div>
      <label>
        {t('Email')}
        <input name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} />
      </label>
      <label>
        {t('Phone')}
        <input name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={40} />
      </label>
      <label>
        {t('Anything we should know?')}
        <textarea name="notes" rows={3} maxLength={1000} />
      </label>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? t('Sending…') : t(button)}
      </button>
    </form>
  )
}
