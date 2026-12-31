'use client'
import React, { useState } from 'react'
import { uploadMedia } from '../../lib/uploadMedia'

const pad = (n: number) => String(n).padStart(2, '0')
const tomorrow = () => {
  const d = new Date(Date.now() + 864e5)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
type Kind = 'post' | 'carousel' | 'reel' | 'story'
const KINDS: { id: Kind; name: string; what: string }[] = [
  { id: 'post', name: 'Post', what: 'Words, with one photo if you like.' },
  { id: 'carousel', name: 'Carousel', what: '2 to 10 photos people swipe through.' },
  { id: 'reel', name: 'Reel', what: 'One short video.' },
  { id: 'story', name: 'Story', what: 'One photo or video. Gone after 24 hours.' },
]
const PHOTO = 'image/png,image/jpeg,image/webp'
const MB = 1024 * 1024

/** How long a video is, in seconds (0 when the browser cannot tell). */
const seconds = (file: File) =>
  new Promise<number>((done) => {
    const v = document.createElement('video')
    const url = URL.createObjectURL(file)
    v.preload = 'metadata'
    v.onloadedmetadata = () => (URL.revokeObjectURL(url), done(v.duration || 0))
    v.onerror = () => (URL.revokeObjectURL(url), done(0))
    v.src = url
  })

/** Write a post right on the planner: the kind, the words, photos or a video, the day and time, and where it goes. */
export function PlannerCompose({ staff, auto }: { staff: boolean; auto: boolean }) {
  const [kind, setKind] = useState<Kind>('post')
  const [caption, setCaption] = useState('')
  const [day, setDay] = useState(tomorrow)
  const [time, setTime] = useState('09:00')
  const [fb, setFb] = useState(true)
  const [ig, setIg] = useState(true)
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState('')
  const [step, setStep] = useState('')

  const pick = (k: Kind) => {
    setKind(k)
    setFiles([])
    setNote('')
  }
  const choose = async (list: FileList | null) => {
    setNote('')
    const got = Array.from(list ?? [])
    if (!got.length) return setFiles([])
    const isVideo = (f: File) => f.type.startsWith('video/')
    if (kind === 'carousel') {
      if (got.some(isVideo)) return setNote('A carousel here is photos only.')
      if (got.length > 10) setNote('A carousel holds 10 photos. The first 10 were kept.')
      return setFiles(got.slice(0, 10))
    }
    const f = got[0]
    if (isVideo(f)) {
      if (f.type !== 'video/mp4') return setNote('Choose an MP4 video. Most phones save MP4 (on an iPhone, set Camera → Formats to “Most Compatible”).')
      if (f.size > 100 * MB) return setNote(`That video is ${Math.round(f.size / MB)} MB. Keep it under 100 MB.`)
      const secs = await seconds(f)
      if (kind === 'story' && secs > 60) return setNote(`That video is ${Math.round(secs)} seconds. A story video can be 60 seconds at most.`)
    }
    setFiles([f])
  }

  const save = async (status: 'draft' | 'approved' | 'pending') => {
    if (!caption.trim()) return setNote(kind === 'story' ? 'Add a short note so your team knows what this story is.' : 'Write what the post should say first.')
    if (!fb && !ig) return setNote('Pick Facebook, Instagram or both.')
    const when = new Date(`${day}T${time || '09:00'}`)
    if (Number.isNaN(when.getTime())) return setNote('Pick a day and a time.')
    if (note && !files.length && kind !== 'post') return
    if (status !== 'draft') {
      if (kind === 'carousel' && files.length < 2) return setNote('A carousel needs at least 2 photos.')
      if (kind === 'reel' && !files.length) return setNote('A reel needs a video.')
      if (kind === 'story' && !files.length) return setNote('A story needs a photo or a video.')
    }
    setBusy(status)
    setNote('')
    try {
      const ids: (string | number)[] = []
      for (const [i, f] of files.entries()) {
        setStep(files.length > 1 ? `Uploading photo ${i + 1} of ${files.length}…` : f.type.startsWith('video/') ? 'Uploading your video. This can take a minute…' : 'Uploading your photo…')
        ids.push(await uploadMedia(f, caption.trim().slice(0, 110), f.type.startsWith('video/') ? 'social' : 'library'))
      }
      setStep('Saving…')
      const video = files[0]?.type.startsWith('video/')
      const body = {
        kind,
        caption: caption.trim(),
        date: when.toISOString(),
        onFacebook: fb,
        onInstagram: ig,
        onTikTok: false,
        onYouTube: false,
        status,
        image: kind === 'carousel' || video ? undefined : ids[0],
        images: kind === 'carousel' ? ids : undefined,
        video: video ? ids[0] : undefined,
      }
      const res = await fetch('/api/social-posts', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error('That did not save. Try again.')
      window.location.reload()
    } catch (e) {
      setNote((e as Error).message || 'That did not save. Try again.')
      setBusy('')
      setStep('')
    }
  }

  const fileLabel = kind === 'post' ? '3. Add a photo (optional)' : kind === 'carousel' ? '3. Add 2 to 10 photos' : kind === 'reel' ? '3. Add your video (MP4)' : '3. Add one photo or video'
  const accept = kind === 'reel' ? 'video/mp4' : kind === 'story' ? `${PHOTO},video/mp4` : PHOTO
  return (
    <section className="ch-plan__new" aria-label="Write a post">
      <h2>Write a post</h2>
      <fieldset className="ch-plan__field">
        <legend>1. What kind of post?</legend>
        <div className="ch-plan__kinds">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={kind === k.id ? 'is-on' : ''} aria-pressed={kind === k.id} onClick={() => pick(k.id)}>
              <b>{k.name}</b>
              <span>{k.what}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <label className="ch-plan__field">
        <span>{kind === 'story' ? '2. A note for your team' : '2. What do you want to say?'}</span>
        <textarea rows={kind === 'story' ? 2 : 3} value={caption} maxLength={2200} placeholder={kind === 'story' ? 'Sunday invite story' : 'This Sunday at 10:30, bring a friend…'} onChange={(e) => setCaption(e.target.value)} />
      </label>
      {kind === 'story' && <p className="ch-plan__hint">A story does not show these words. Put any words in the picture itself.</p>}
      <div className="ch-plan__grid">
        <label className="ch-plan__field">
          <span>{fileLabel}</span>
          <input key={kind} type="file" accept={accept} multiple={kind === 'carousel'} onChange={(e) => choose(e.target.files)} />
          {files.length > 0 && <small>{files.length > 1 ? `${files.length} photos chosen, in this order: ${files.map((f) => f.name).join(', ')}` : files[0].name}</small>}
        </label>
        <label className="ch-plan__field">
          <span>4. What day?</span>
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label className="ch-plan__field">
          <span>What time?</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <fieldset className="ch-plan__field ch-plan__where">
          <legend>5. Where?</legend>
          <label>
            <input type="checkbox" checked={fb} onChange={(e) => setFb(e.target.checked)} /> Facebook
          </label>
          <label>
            <input type="checkbox" checked={ig} onChange={(e) => setIg(e.target.checked)} /> Instagram
          </label>
        </fieldset>
      </div>
      {kind === 'post' && ig && !files.length && <p className="ch-plan__hint">Instagram only takes posts with a photo. Add one, or this will go to Facebook only.</p>}
      <div className="ch-plan__act">
        {staff ? (
          <>
            <button type="button" className="is-main" disabled={!!busy} onClick={() => save('approved')}>
              {busy === 'approved' ? step || 'Saving…' : auto ? 'Schedule it' : 'Approve and plan it'}
            </button>
            <button type="button" disabled={!!busy} onClick={() => save('draft')}>
              {busy === 'draft' ? step || 'Saving…' : 'Save as a draft'}
            </button>
          </>
        ) : (
          <button type="button" className="is-main" disabled={!!busy} onClick={() => save('pending')}>
            {busy === 'pending' ? step || 'Sending…' : 'Send to the office'}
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
