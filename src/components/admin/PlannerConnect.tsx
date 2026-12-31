'use client'
import React, { useState } from 'react'

type Linked = { on: boolean; demo: boolean; hasProfile: boolean; facebook: boolean; instagram: boolean; unknown?: boolean }

/** Connect Facebook and Instagram: one button that opens the posting service's sign-in page for this church. */
export function PlannerConnect({ linked, staff }: { linked: Linked; staff: boolean }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [opened, setOpened] = useState(false)
  const both = linked.facebook && linked.instagram
  const any = linked.facebook || linked.instagram
  const go = async () => {
    setBusy(true)
    setNote('')
    try {
      const r = await fetch('/api/social-connect', { method: 'POST', credentials: 'include' })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.url) throw new Error(j?.error || 'That did not work. Try again.')
      if (String(j.url).startsWith('/')) window.location.href = j.url
      else {
        window.open(j.url, '_blank', 'noopener')
        setOpened(true)
      }
    } catch (e) {
      setNote((e as Error).message)
    }
    setBusy(false)
  }
  const tick = (ok: boolean, name: string) => (
    <li className={ok ? 'is-on' : ''}>
      <span aria-hidden="true">{ok ? '✓' : '○'}</span> {name} {ok ? 'is connected' : 'is not connected yet'}
    </li>
  )
  return (
    <section className={`ch-plan__link${both ? ' is-done' : ''}`} aria-label="Connect Facebook and Instagram">
      <div>
        <h2>{both ? 'Facebook and Instagram are connected' : 'Connect Facebook and Instagram'}</h2>
        <p>{both ? 'Approved posts go out by themselves at their time.' : 'Do this once. You sign in to Facebook, pick your church’s page and its Instagram, and Kingdom Kit can post for you. Kingdom Kit never sees your password.'}</p>
        {linked.on && linked.hasProfile && !linked.unknown && (
          <ul className="ch-plan__ticks">
            {tick(linked.facebook, 'Facebook')}
            {tick(linked.instagram, 'Instagram')}
          </ul>
        )}
        {linked.unknown && <p className="ch-plan__fine">Could not check the connection just now. Refresh this page in a minute.</p>}
        {opened && <p className="ch-plan__hint">The connect page opened in a new tab. When you finish there, come back and press “I’m done, check again”.</p>}
        {note && (
          <p role="alert" className="ch-plan__hint">
            {note}
          </p>
        )}
      </div>
      {staff ? (
        <div className="ch-plan__act">
          <button type="button" className={both ? '' : 'is-main'} disabled={busy} onClick={go}>
            {busy ? 'Opening…' : any ? 'Change what is connected' : 'Connect Facebook and Instagram'}
          </button>
          {opened && (
            <button type="button" onClick={() => window.location.reload()}>
              I’m done, check again
            </button>
          )}
        </div>
      ) : (
        <p className="ch-plan__fine">The church office connects the accounts.</p>
      )}
    </section>
  )
}
