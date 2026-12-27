'use client'

import React, { useState } from 'react'

type Item = { label: string; note?: string; href: string; action: string; points?: number }
type Score = { before: number; now: number; full: number; left: number }
const band = (n: number) => (n >= 85 ? { tone: 'high', word: 'Strong' } : n >= 65 ? { tone: 'mid', word: 'Fair' } : { tone: 'low', word: 'Needs work' })

/**
 * The publish switch on the dashboard home page. A church's site is a private draft until someone on
 * staff presses Publish; before it goes live, this lists what a visitor would still find missing.
 */
export function PublishSite({ published, blockers, reminders, score }: { published: boolean; blockers: Item[]; reminders: Item[]; score?: Score | null }) {
  const [live, setLive] = useState(published)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [sure, setSure] = useState(false)

  async function set(on: boolean) {
    setBusy(true)
    setMsg('')
    try {
      const res = await fetch('/api/site-publish', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }) })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) setMsg(data.error || 'That did not save. Please try again.')
      else {
        setLive(on)
        setSure(false)
        setMsg(on ? 'Your site is live. Opening it now…' : 'Your site is a private draft again. Visitors see a “coming soon” page.')
        // Straight to the live site, where a pop-up shows the score and what would raise it.
        // The note travels in this browser tab, not in the address: a church on any design but the first is
        // forwarded from "/" to its design's address, and anything in the address is lost on the way.
        if (on) {
          try { window.sessionStorage.setItem('kk-published', '1') } catch {}
          window.location.href = '/?published=1'
          return
        }
      }
    } catch {
      setMsg('That did not save. Check your connection and try again.')
    }
    setBusy(false)
  }

  if (live) {
    return (
      <section className="ch-publish is-live" id="publish" aria-label="Your website is live">
        <div>
          <b>Your website is live.</b>
          <span>Everyone can see it. Changes you save show up right away.</span>
          {msg && <p role="status">{msg}</p>}
        </div>
        <button type="button" className="ch-publish__quiet" disabled={busy} onClick={() => set(false)}>
          Take it offline
        </button>
      </section>
    )
  }

  return (
    <section className="ch-publish" id="publish" aria-label="Publish your website">
      <div className="ch-publish__top">
        <div>
          <b>Your website is a private draft.</b>
          <span>Only your signed-in team can see it. Visitors see a short “coming soon” page until you publish.</span>
          {score && !sure && (
            <span className="ch-publish__score">
              Published as it is, it scores about <strong className={`ch-score is-${band(score.now).tone}`}>{score.now} out of 100</strong>
              {score.left > 0 ? `. ${score.left} more ${score.left === 1 ? 'step takes' : 'steps take'} it to about ${score.full}.` : '.'}
            </span>
          )}
        </div>
        {!sure && (
          <button type="button" className="ch-btn" disabled={blockers.length > 0} onClick={() => (reminders.length ? setSure(true) : set(true))}>
            Publish my site
          </button>
        )}
      </div>
      {blockers.length > 0 && (
        <ul className="ch-publish__list">
          <li className="ch-publish__h">Needed before you can publish</li>
          {blockers.map((i) => (
            <li key={i.label}>
              <span>{i.label}</span>
              <a href={i.href}>{i.action} →</a>
            </li>
          ))}
        </ul>
      )}
      {sure && (
        <div className="ch-publish__sure">
          {score && (
            <div className={`ch-publish__est is-${band(score.now).tone}`}>
              <b>{score.now}</b>
              <p>
                <strong>
                  Published as it is, your site scores about {score.now} out of 100 ({band(score.now).word.toLowerCase()}).
                </strong> Your old site scored {score.before}.
                {score.left > 0 ? ` Finish the ${score.left === 1 ? 'step' : `${score.left} steps`} marked with points below and it reaches about ${score.full}.` : ' Every gap the check found is closed.'}
              </p>
            </div>
          )}
          <ul className="ch-publish__list">
            <li className="ch-publish__h">{score && score.left > 0 ? 'Recommended before you publish' : 'Before you publish, these are not yours yet'}</li>
            {reminders.map((i) => (
              <li key={i.label}>
                <span>
                  {i.label}
                  {i.note ? <small>{i.note}</small> : null}
                </span>
                {i.points ? <u>+{i.points} {i.points === 1 ? 'point' : 'points'}</u> : null}
                <a href={i.href}>{i.action} →</a>
              </li>
            ))}
          </ul>
          <p>Anything still sample or empty stays hidden from visitors. You can publish now and add these later.</p>
          <div className="ch-publish__row">
            <button type="button" className="ch-btn" disabled={busy} onClick={() => set(true)}>
              {busy ? 'Publishing…' : 'Publish anyway'}
            </button>
            <button type="button" className="ch-publish__quiet" onClick={() => setSure(false)}>
              Not yet
            </button>
          </div>
        </div>
      )}
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}
