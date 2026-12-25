'use client'

import React, { useEffect, useState, useTransition } from 'react'
import { submitForm } from '@/app/(frontend)/actions'
import { useT } from '@/lib/LangClient'

/**
 * The parts of Bloom's pages (and Overflow's, which shares them) that need the browser: the header's reel of photos
 * and video clips, the countdown to the next service, and the Give page's section bar that locks under
 * the menu bar. Pop-up forms and the phone menu come from LanternClient.tsx; the sermon library's
 * series buttons and search come from SummitClient.tsx.
 */
export function BloomBehaviors({ root: rootSel = '.bl' }: { root?: string }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(rootSel)
    const nav = root?.querySelector<HTMLElement>('.nav')
    if (!root || !nav) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const off: Array<() => void> = []
    const on = (el: EventTarget, type: string, fn: EventListener) => {
      el.addEventListener(type, fn)
      off.push(() => el.removeEventListener(type, fn))
    }

    // The Give page's section bar sticks directly under the menu bar, however tall that is.
    const fit = () => root.style.setProperty('--navh', `${nav.offsetHeight}px`)
    fit()
    on(window, 'resize', fit)
    on(window, 'load', fit)

    // The header reel: each clip plays through and each photo holds for a few seconds, then the next one
    // fades in over it. Something that will not load is skipped. Visitors who ask for reduced motion see
    // the first one, still.
    const reel = Array.from(root.querySelectorAll<HTMLElement>('.js-reel .reel'))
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

    // The countdown to the next service, in the visitor's own time.
    const count = root.querySelector<HTMLElement>('.js-count')
    let timer: ReturnType<typeof setInterval> | undefined
    if (count) {
      const day = Number(count.dataset.day)
      const [h, m] = (count.dataset.time ?? '').split(':').map(Number)
      const cells = Array.from(count.querySelectorAll('li > span'))
      const target = () => {
        const now = new Date()
        const d = new Date(now)
        d.setHours(h, m || 0, 0, 0)
        d.setDate(now.getDate() + ((day - now.getDay() + 7) % 7))
        if (d <= now) d.setDate(d.getDate() + 7)
        return d
      }
      const tick = () => {
        const s = Math.max(0, Math.floor((target().getTime() - Date.now()) / 1000))
        const v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60]
        cells.forEach((el, i) => (el.textContent = i ? String(v[i]).padStart(2, '0') : String(v[i])))
      }
      if (Number.isFinite(day) && Number.isFinite(h)) {
        tick()
        timer = setInterval(tick, 1000)
      }
    }

    // Overflow's header highlights: slides take turns, and the dots pick one.
    const slides = Array.from(root.querySelectorAll<HTMLElement>('.js-slider .slide'))
    const dots = Array.from(root.querySelectorAll<HTMLElement>('.js-slider .dots button'))
    let turn: ReturnType<typeof setInterval> | undefined
    if (slides.length > 1) {
      let now = 0
      const pick = (k: number) => {
        now = k
        slides.forEach((el, i) => el.classList.toggle('on', i === k))
        dots.forEach((el, i) => el.setAttribute('aria-selected', String(i === k)))
      }
      const run = () => {
        clearInterval(turn)
        if (!calm) turn = setInterval(() => pick((now + 1) % slides.length), 6500)
      }
      dots.forEach((el, i) =>
        on(el, 'click', () => {
          pick(i)
          run()
        }),
      )
      run()
    }

    // Anthem's verse of the week: copies a ready-made caption and says so.
    root.querySelectorAll<HTMLElement>('.js-copy').forEach((btn) =>
      on(btn, 'click', () => {
        const note = btn.parentElement?.querySelector<HTMLElement>('.js-copied')
        const done = () => {
          if (note) {
            note.textContent = btn.dataset.done ?? ''
            note.hidden = false
          }
        }
        navigator.clipboard?.writeText(btn.dataset.cap ?? '').then(done, done) ?? done()
      }),
    )

    return () => {
      off.forEach((f) => f())
      clearTimeout(hold)
      clearInterval(timer)
      clearInterval(turn)
    }
  }, [rootSel])
  return null
}

/** The form on Bloom's Prayer request page. It lands in the prayer inbox, marked with who may see it. */
export function BloomPrayerForm() {
  const t = useT()
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(0)
  const [pending, start] = useTransition()
  useEffect(() => setStarted(Date.now()), [])

  if (done !== null)
    return (
      <div className="form">
        <p className="ok" role="status">
          {done ? `${t('Thank you')}, ${done}. ` : ''}
          {t('Our prayer team has your request and will be praying this week.')}
        </p>
      </div>
    )
  return (
    <form
      className="form"
      aria-label={t('Prayer request')}
      onSubmit={(e) => {
        e.preventDefault()
        setError('')
        const fd = new FormData(e.currentTarget)
        start(async () => {
          const res = await submitForm('prayer', fd)
          if (res.ok) setDone(res.first)
          else setError(t(res.error))
        })
      }}
    >
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <input type="hidden" name="_started" value={started || ''} />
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
        {t('Email or phone')}
        <input name="contact" autoComplete="email" maxLength={200} />
      </label>
      <label>
        {t('Your request')}
        <textarea name="request" rows={5} required />
      </label>
      <label>
        {t('Who can see this?')}
        <select name="visibility" defaultValue="">
          <option value="">{t('Pastors and prayer team')}</option>
          <option value="pastors">{t('Pastors only')}</option>
        </select>
      </label>
      <label>
        {t('Would you like someone to reach out?')}
        <select name="contact_pref" defaultValue="No, just pray">
          {['No, just pray', 'Yes, by text', 'Yes, by phone call', 'Yes, by email'].map((o) => (
            <option key={o} value={o}>
              {t(o)}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? t('Sending…') : t('Send my request')}
      </button>
    </form>
  )
}
