'use client'

import React, { useEffect, useRef, useState, useTransition } from 'react'
import { signUp, submitForm, submitInterest } from '@/app/(frontend)/actions'
import { useT } from '@/lib/LangClient'

/** Which pop-up a button opens. "kids" and "ministry" come from a ministry card, "event" from the calendar. */
type Kind = 'visit' | 'member' | 'salvation' | 'prayer' | 'kids' | 'ministry' | 'event'
type Pop = { kind: Kind; what: string; id: string; href: string }
type Video = { src: string; title: string; by: string }

const COPY: Record<Kind, { sub: string; title: string; lede: string; send: string; note?: string; done: string }> = {
  visit: { sub: 'Plan your visit', title: 'Save a seat', lede: 'Tell us you’re coming and someone will save you a seat and meet you at the door.', send: 'Save my seat', done: 'We’ll save you a seat. Someone from the welcome team will be in touch before Sunday.' },
  member: { sub: 'Membership', title: 'Make it home', lede: 'Ready to belong? Start membership and we’ll connect you with a ministry.', send: 'Start membership', note: 'Which ministries interest you?', done: 'Welcome home. We’ll be in touch about the next membership class.' },
  salvation: { sub: 'Next steps', title: 'I said yes', lede: 'Tell us about your decision so we can celebrate and help with what comes next.', send: 'Tell the pastors', note: 'Anything you’d like to share?', done: 'We’re celebrating with you. A pastor will reach out soon.' },
  prayer: { sub: 'Prayer team', title: 'Ask for prayer', lede: 'Share what’s on your heart. Our prayer team reads every request.', send: 'Send my request', note: 'How can we pray for you?', done: 'We’re praying with you. Thank you for trusting us with this.' },
  kids: { sub: 'Sign up', title: '', lede: 'Tell us who is coming and a leader will be in touch before your first week.', send: 'Sign up', note: 'Allergies or anything we should know?', done: 'You’re signed up. A leader will be in touch before your first week.' },
  ministry: { sub: 'Get involved', title: '', lede: 'Leave your details and the ministry leader will reach out this week.', send: 'I’m interested', note: 'Anything we should know?', done: 'The ministry leader will reach out this week.' },
  event: { sub: 'Sign up', title: '', lede: 'Save your spot and we’ll send a reminder the day before.', send: 'Sign me up', done: 'You’re in! We’ll send a reminder the day before.' },
}
const KIDS = ['No kids this time', 'Yes, birth to 5th grade', 'Yes, grades 6–12']

/** Hidden fields that stop most spam: a box real people never fill, and the time the form was opened. */
function Trap() {
  const [started, setStarted] = useState(0)
  useEffect(() => setStarted(Date.now()), [])
  return (
    <>
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <input type="hidden" name="_started" value={started || ''} />
    </>
  )
}

function PopForm({ pop, services, onClose }: { pop: Pop; services: string[]; onClose: () => void }) {
  const t = useT()
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()
  const c = COPY[pop.kind]
  const k = pop.kind
  // A prayer request can be sent without a name. Everything else needs a way to follow up.
  const needName = k !== 'prayer'
  const needEmail = k === 'visit' || k === 'member' || k === 'salvation'

  function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    const fd = new FormData(e.currentTarget)
    start(async () => {
      const res =
        k === 'event' ? await signUp('event', pop.id, fd) : k === 'kids' || k === 'ministry' ? await submitInterest(fd) : await submitForm(k, fd)
      if (res.ok) setDone(res.first)
      else setError(t(res.error))
    })
  }

  return (
    <form className="pop__in" onSubmit={send} aria-labelledby="ln-pop-title">
      <button className="pop__x" type="button" onClick={onClose} aria-label={t('Close')}>
        ×
      </button>
      <p className="sub">{t(c.sub)}</p>
      <h2 id="ln-pop-title">{c.title ? t(c.title) : t(pop.what)}</h2>
      {done !== null ? (
        <>
          <p className="ok" role="status">
            {done ? `${t('Thank you')}, ${done}. ` : ''}
            {t(c.done)}
          </p>
          <button className="btn" type="button" onClick={onClose}>
            {t('Close')}
          </button>
        </>
      ) : (
        <>
          <p className="lede">{t(c.lede)}</p>
          <Trap />
          {(k === 'kids' || k === 'ministry') && <input type="hidden" name="what" value={pop.what} />}
          <div className="two">
            <label>
              {t('First name')}
              <input name="first_name" autoComplete="given-name" required={needName} />
            </label>
            <label>
              {t('Last name')}
              <input name="last_name" autoComplete="family-name" required={needName && k !== 'kids' && k !== 'ministry'} />
            </label>
          </div>
          <div className="two">
            <label>
              {t('Email')}
              <input name="email" type="email" autoComplete="email" required={needEmail} />
            </label>
            <label>
              {needEmail ? t('Phone (optional)') : t('Phone')}
              <input name="phone" type="tel" autoComplete="tel" />
            </label>
          </div>
          {k === 'visit' && (
            <div className="two">
              <label>
                {t('Which service?')}
                <select name="visit_service">
                  {services.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                {t('Bringing kids?')}
                <select name="children">
                  {KIDS.map((o) => (
                    <option key={o} value={o}>
                      {t(o)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {k === 'member' && (
            <label>
              {t('How long have you been attending {short}?')}
              <select name="attending">
                {['Just getting started', 'A few months', 'A year or more'].map((o) => (
                  <option key={o} value={o}>
                    {t(o)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {k === 'salvation' && (
            <label>
              {t('When did you make this decision?')}
              <input name="decision_date" type="date" />
            </label>
          )}
          {k === 'kids' && (
            <div className="two">
              <label>
                {t('Child’s name')}
                <input name="child" />
              </label>
              <label>
                {t('Age or grade')}
                <input name="grade" />
              </label>
            </div>
          )}
          {k === 'event' && (
            <label>
              {t('How many are coming?')}
              <select name="guests" defaultValue="1">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          {c.note && (
            <label>
              {t(c.note)}
              <textarea name={k === 'prayer' ? 'request' : k === 'member' ? 'serve' : 'notes'} required={k === 'prayer'} />
            </label>
          )}
          {k === 'prayer' && (
            <label className="check">
              <input name="visibility" value="pastors" type="checkbox" />
              {t('Keep this between me and the pastors')}
            </label>
          )}
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <button className="btn" type="submit" disabled={pending}>
            {pending ? t('Sending…') : t(c.send)}
          </button>
          {pop.href && (
            <p className="full">
              <a href={pop.href}>{k === 'event' ? t('See the event details') : t('Open the full form')}</a>
            </p>
          )}
        </>
      )}
    </form>
  )
}

/**
 * Everything on the Lantern page that needs the browser: pop-up forms, the sermon video pop-up, the rotating
 * arch photo, the header that fills the window, the phone menu and the "All sermons" list.
 */
export function LanternBehaviors({ services, fullSermons, root: rootSel = '.ln' }: { services: string[]; fullSermons: boolean; root?: string }) {
  const t = useT()
  const [pop, setPop] = useState<Pop | null>(null)
  const [video, setVideo] = useState<Video | null>(null)
  const popRef = useRef<HTMLDialogElement>(null)
  const vidRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(rootSel)
    if (!root) return
    const onClick = (e: MouseEvent) => {
      // Let people open a link in a new tab the usual way.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      const el = e.target as HTMLElement
      const p = el.closest<HTMLElement>('[data-pop]')
      if (p) {
        e.preventDefault()
        setPop({ kind: p.dataset.pop as Kind, what: p.dataset.what ?? '', id: p.dataset.id ?? '', href: p.getAttribute('href') ?? '' })
        return
      }
      const v = el.closest<HTMLElement>('[data-video]')
      if (v) {
        e.preventDefault()
        setVideo({ src: v.dataset.video ?? '', title: v.dataset.title ?? '', by: v.dataset.by ?? '' })
        return
      }
      const nav = root.querySelector('.nav')
      const menu = el.closest('.menu')
      if (menu) menu.setAttribute('aria-expanded', String(Boolean(nav?.classList.toggle('open'))))
      else if (el.closest('.mobile a')) {
        nav?.classList.remove('open')
        root.querySelector('.menu')?.setAttribute('aria-expanded', 'false')
      }
      const more = el.closest<HTMLElement>('.js-more')
      if (more) {
        const open = more.getAttribute('aria-expanded') !== 'true'
        root.querySelectorAll<HTMLElement>('.js-sermons .more').forEach((li) => (li.hidden = !open))
        more.setAttribute('aria-expanded', String(open))
        more.textContent = (open ? more.dataset.less : more.dataset.more) ?? ''
      }
    }
    root.addEventListener('click', onClick)

    // The header fills the window: measure what sits above it so the scrolling band lands on the bottom edge.
    const hero = root.querySelector<HTMLElement>('.hero')
    // A menu bar that floats over the header (Meadow) also tells the header how tall it is.
    const bar = root.querySelector<HTMLElement>('.nav--float .nav__in')
    const fit = () => {
      if (bar) root.style.setProperty('--navh', `${bar.offsetHeight + 12}px`)
      if (hero) root.style.setProperty('--top', `${Math.round(hero.getBoundingClientRect().top + window.scrollY)}px`)
    }
    fit()
    window.addEventListener('resize', fit)
    window.addEventListener('load', fit)

    // The arch photo changes every few seconds (not for visitors who ask for reduced motion).
    const slides = Array.from(root.querySelectorAll('.js-slides img'))
    let timer: ReturnType<typeof setInterval> | undefined
    if (slides.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let at = 0
      timer = setInterval(() => {
        slides[at].classList.remove('on')
        at = (at + 1) % slides.length
        slides[at].classList.add('on')
      }, 5000)
    }
    // Meadow: several round photos take turns changing to the next photo from a shared set.
    const pebbles = Array.from(root.querySelectorAll<HTMLElement>('.js-pebble'))
    let pool: Array<[string, string, string]> = []
    try {
      pool = JSON.parse(root.querySelector<HTMLElement>('[data-pool]')?.dataset.pool ?? '[]')
    } catch {}
    let pebbleTimer: ReturnType<typeof setInterval> | undefined
    if (pebbles.length && pool.length > pebbles.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let turn = 0
      let next = 0
      pebbleTimer = setInterval(() => {
        const peb = pebbles[turn++ % pebbles.length]
        const showing = pebbles.map((p) => p.querySelector('img.on')?.getAttribute('src'))
        let pick = pool[next++ % pool.length]
        for (let i = 0; i < pool.length && showing.includes(pick[0]); i++) pick = pool[next++ % pool.length]
        const old = peb.querySelector('img.on')
        const img = new Image()
        img.alt = old?.getAttribute('alt') ? pick[2] : ''
        if (pick[1]) img.style.objectPosition = pick[1]
        img.onload = () => {
          peb.appendChild(img)
          requestAnimationFrame(() => {
            img.classList.add('on')
            old?.classList.remove('on')
            setTimeout(() => old?.remove(), 1200)
          })
        }
        img.src = pick[0]
      }, 2800)
    }
    return () => {
      clearInterval(pebbleTimer)
      root.removeEventListener('click', onClick)
      window.removeEventListener('resize', fit)
      window.removeEventListener('load', fit)
      clearInterval(timer)
    }
  }, [rootSel])

  useEffect(() => {
    if (!pop || !popRef.current || popRef.current.open) return
    popRef.current.showModal()
    // Start in the first box, not on the close button.
    popRef.current.querySelector<HTMLInputElement>('input[name=first_name]')?.focus()
  }, [pop])
  useEffect(() => {
    if (video && !vidRef.current?.open) vidRef.current?.showModal()
  }, [video])

  return (
    <>
      <dialog className="pop" ref={popRef} onClose={() => setPop(null)} onClick={(e) => e.target === popRef.current && popRef.current?.close()}>
        {pop && <PopForm key={`${pop.kind}-${pop.what}-${pop.id}`} pop={pop} services={services} onClose={() => popRef.current?.close()} />}
      </dialog>
      <dialog className="vid" ref={vidRef} aria-labelledby="ln-vid-title" onClose={() => setVideo(null)} onClick={(e) => e.target === vidRef.current && vidRef.current?.close()}>
        {video && (
          <>
            <div className="vid__player">
              <iframe src={video.src} title={video.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            </div>
            <div className="vid__tx">
              <div>
                <h2 id="ln-vid-title">{video.title}</h2>
                <p>
                  {video.by}
                  {fullSermons && (
                    <>
                      {' · '}
                      <a href="/watch">{t('All sermons')}</a>
                    </>
                  )}
                </p>
              </div>
              <button className="vid__x" type="button" onClick={() => vidRef.current?.close()}>
                {t('Close')}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}

/** The short "save my seat" form that stays on the page for people who scroll straight to the bottom. */
export function LanternVisitForm({ services }: { services: string[] }) {
  const t = useT()
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()

  if (done !== null) {
    return (
      <div className="form">
        <p className="ok" role="status">
          {done ? `${t('Thank you')}, ${done}. ` : ''}
          {t(COPY.visit.done)}
        </p>
      </div>
    )
  }
  return (
    <form
      className="form"
      aria-label={t('Plan your visit form')}
      onSubmit={(e) => {
        e.preventDefault()
        setError('')
        const fd = new FormData(e.currentTarget)
        start(async () => {
          const res = await submitForm('visit', fd)
          if (res.ok) setDone(res.first)
          else setError(t(res.error))
        })
      }}
    >
      <Trap />
      <div className="two">
        <label>
          {t('First name')}
          <input name="first_name" autoComplete="given-name" required />
        </label>
        <label>
          {t('Last name')}
          <input name="last_name" autoComplete="family-name" required />
        </label>
      </div>
      <label>
        {t('Email')}
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        {t('Which service?')}
        <select name="visit_service">
          {services.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        {t('Bringing kids?')}
        <select name="children">
          {KIDS.map((o) => (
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
        {pending ? t('Sending…') : t('Save my seat')}
      </button>
    </form>
  )
}
