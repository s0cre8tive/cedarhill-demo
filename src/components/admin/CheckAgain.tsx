'use client'

import React, { useState } from 'react'

/** Scores the church's new, published site with the same check its old site was given. */
export function CheckAgain({ label }: { label: string }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function go() {
    setBusy(true)
    setMsg('Checking your site. This takes up to a minute.')
    try {
      const res = await fetch('/api/setup-check', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ which: 'after' }) })
      const j = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) setMsg(j.error || 'The check did not finish. Try again in a few minutes.')
      else window.location.reload()
    } catch {
      setMsg('The check did not finish. Try again in a few minutes.')
    }
    setBusy(false)
  }
  return (
    <span className="ch-gains__again">
      <button type="button" className="ch-publish__quiet" disabled={busy} onClick={go}>
        {busy ? 'Checking…' : label}
      </button>
      {msg && <small role="status">{msg}</small>}
    </span>
  )
}
