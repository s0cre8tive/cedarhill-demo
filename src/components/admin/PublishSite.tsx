'use client'

import React, { useState } from 'react'

type Item = { label: string; note?: string; href: string; action: string }

/**
 * The publish switch on the dashboard home page. A church's site is a private draft until someone on
 * staff presses Publish; before it goes live, this lists what a visitor would still find missing.
 */
export function PublishSite({ published, blockers, reminders }: { published: boolean; blockers: Item[]; reminders: Item[] }) {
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
        setMsg(on ? 'Your site is live. Anyone with the address can see it now.' : 'Your site is a private draft again. Visitors see a “coming soon” page.')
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
          <ul className="ch-publish__list">
            <li className="ch-publish__h">Before you publish, these are not yours yet</li>
            {reminders.map((i) => (
              <li key={i.label}>
                <span>
                  {i.label}
                  {i.note ? <small>{i.note}</small> : null}
                </span>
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
