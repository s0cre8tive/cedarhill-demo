'use client'
import React, { useState } from 'react'

const pad = (n: number) => String(n).padStart(2, '0')
const tomorrow = () => {
  const d = new Date(Date.now() + 864e5)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Write a post right on the planner: the words, an optional photo, the day and time, and where it goes. */
export function PlannerCompose({ staff, auto }: { staff: boolean; auto: boolean }) {
  const [caption, setCaption] = useState('')
  const [day, setDay] = useState(tomorrow)
  const [time, setTime] = useState('09:00')
  const [fb, setFb] = useState(true)
  const [ig, setIg] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState('')

  const save = async (status: 'draft' | 'approved' | 'pending') => {
    if (!caption.trim()) return setNote('Write what the post should say first.')
    if (!fb && !ig) return setNote('Pick Facebook, Instagram or both.')
    const when = new Date(`${day}T${time || '09:00'}`)
    if (Number.isNaN(when.getTime())) return setNote('Pick a day and a time.')
    setBusy(status)
    setNote('')
    try {
      let image: string | number | undefined
      if (file) {
        const body = new FormData()
        body.append('file', file)
        body.append('_payload', JSON.stringify({ alt: caption.trim().slice(0, 110), spot: 'library' }))
        const up = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
        const j = await up.json().catch(() => null)
        if (!up.ok || !j?.doc?.id) throw new Error('The photo could not be uploaded. Try a smaller one, or save without it.')
        image = j.doc.id
      }
      const res = await fetch('/api/social-posts', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caption: caption.trim(), date: when.toISOString(), onFacebook: fb, onInstagram: ig, onTikTok: false, onYouTube: false, status, image }) })
      if (!res.ok) throw new Error('That did not save. Try again.')
      window.location.reload()
    } catch (e) {
      setNote((e as Error).message || 'That did not save. Try again.')
      setBusy('')
    }
  }

  return (
    <section className="ch-plan__new" aria-label="Write a post">
      <h2>Write a post</h2>
      <label className="ch-plan__field">
        <span>1. What do you want to say?</span>
        <textarea rows={3} value={caption} maxLength={2200} placeholder="This Sunday at 10:30, bring a friend…" onChange={(e) => setCaption(e.target.value)} />
      </label>
      <div className="ch-plan__grid">
        <label className="ch-plan__field">
          <span>2. Add a photo (optional)</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <label className="ch-plan__field">
          <span>3. What day?</span>
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label className="ch-plan__field">
          <span>What time?</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <fieldset className="ch-plan__field ch-plan__where">
          <legend>4. Where?</legend>
          <label>
            <input type="checkbox" checked={fb} onChange={(e) => setFb(e.target.checked)} /> Facebook
          </label>
          <label>
            <input type="checkbox" checked={ig} onChange={(e) => setIg(e.target.checked)} /> Instagram
          </label>
        </fieldset>
      </div>
      {ig && !file && <p className="ch-plan__hint">Instagram only takes posts with a photo. Add one, or this will go to Facebook only.</p>}
      <div className="ch-plan__act">
        {staff ? (
          <>
            <button type="button" className="is-main" disabled={!!busy} onClick={() => save('approved')}>
              {busy === 'approved' ? 'Saving…' : auto ? 'Schedule it' : 'Approve and plan it'}
            </button>
            <button type="button" disabled={!!busy} onClick={() => save('draft')}>
              {busy === 'draft' ? 'Saving…' : 'Save as a draft'}
            </button>
          </>
        ) : (
          <button type="button" className="is-main" disabled={!!busy} onClick={() => save('pending')}>
            {busy === 'pending' ? 'Sending…' : 'Send to the office'}
          </button>
        )}
        {note && (
          <span role="alert" className="ch-plan__warn">
            {note}
          </span>
        )}
      </div>
      <p className="ch-plan__fine">{auto ? 'Once it is approved, Kingdom Kit posts it for you at that time.' : 'When its time comes it shows under “Post these now” for you to copy and post.'} TikTok, YouTube and more choices are in the full form.</p>
    </section>
  )
}
