'use client'
import React, { useState } from 'react'

/** The buttons on one planned post: copy its words, approve it (office), mark it posted. */
export function PlannerActions({ id, caption, status, canApprove }: { id: string; caption: string; status: string; canApprove: boolean }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const set = async (next: string) => {
    setBusy(true)
    setNote('')
    try {
      const r = await fetch(`/api/social-posts/${id}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) })
      if (!r.ok) throw new Error()
      window.location.reload()
    } catch {
      setNote('That did not save. Try again.')
      setBusy(false)
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(caption)
      setNote('Copied. Paste it into your post.')
    } catch {
      setNote('Could not copy. Open the post and copy it from there.')
    }
  }
  return (
    <div className="ch-plan__act">
      <button type="button" onClick={copy}>
        Copy the words
      </button>
      {status === 'pending' && canApprove && (
        <button type="button" className="is-main" disabled={busy} onClick={() => set('approved')}>
          Approve
        </button>
      )}
      {status === 'scheduled' && (
        <button type="button" disabled={busy} onClick={() => set('draft')}>
          Don’t post it
        </button>
      )}
      {status === 'approved' && (
        <button type="button" className="is-main" disabled={busy} onClick={() => set('posted')}>
          Mark as posted
        </button>
      )}
      {note && (
        <span role="status" className="ch-plan__note">
          {note}
        </span>
      )}
    </div>
  )
}
