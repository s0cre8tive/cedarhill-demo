'use client'

import React, { useRef, useState } from 'react'

/**
 * "Help me write" (Embark). Offers a rewrite of one piece of text, or a first draft when the box is empty.
 * The suggestion is shown beside what the person wrote, and nothing changes until they press "Use this".
 * The request goes to the site's own server, which asks Claude (lib/aiWriter.ts). Used by the page editor on
 * the site and by the setup in the dashboard, so it carries its own styles.
 */
const ASKS: Array<[string, string]> = [
  ['shorter', 'Shorter'],
  ['warmer', 'Warmer'],
  ['clearer', 'Clearer'],
  ['fix', 'Fix spelling and grammar'],
]
/** On Spanish text (the "Spanish wording" lines). */
const SPANISH_ASKS: Array<[string, string]> = [
  ['natural', 'More natural'],
  ['warmer', 'Warmer'],
  ['shorter', 'Shorter'],
  ['accents', 'Fix spelling and accents'],
]

const CSS = `
.kk-ed-ai,.kk-ed-aibox,.kk-ed-aibox *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:0;text-transform:none;line-height:1.35}
.kk-ed-ai{justify-self:start;align-self:start;display:inline-flex;align-items:center;gap:6px;margin-top:-8px;padding:6px 12px;border-radius:999px;border:1.5px solid #cfc8e8;background:#f7f5ff;color:#3b2a9c;font-size:13.5px;font-weight:700;cursor:pointer;width:auto}
.kk-ed-ai:hover{background:#ece8ff}
.kk-ed-aibox{display:grid;gap:10px;margin-top:-8px;padding:12px;border:1.5px solid #cfc8e8;border-radius:12px;background:#f7f5ff;color:#1c1633;font-size:14px;text-align:left}
.kk-ed-aibox b{font-size:14px;font-weight:700}
.kk-ed-aibox .kk-ed-row{display:flex;flex-wrap:wrap;gap:6px}
.kk-ed-aibox button{cursor:pointer;width:auto;margin:0}
.kk-ed-aibox .kk-ed-chipb{padding:7px 12px;border-radius:999px;border:1.5px solid #cfc8e8;background:#fff;color:#1c1633;font-size:13.5px;font-weight:700}
.kk-ed-aibox .kk-ed-chipb:hover:not(:disabled){border-color:#7c5cff}
.kk-ed-aibox .kk-ed-chipb:disabled{opacity:.5;cursor:default}
.kk-ed-aibox .kk-ed-chipb--go{background:#1c1633;border-color:#1c1633;color:#fff}
.kk-ed-aibox input[type=text]{flex:1 1 180px;min-width:0;width:auto;padding:8px 10px;border:1.5px solid #cfc8e8;border-radius:10px;font-size:15px;color:#1c1633;background:#fff}
.kk-ed-aibox input[type=text]:focus-visible{outline:3px solid #7c5cff;outline-offset:1px}
.kk-ed-aibox .kk-ed-sug{display:grid;gap:8px;padding:10px 12px;border-radius:10px;background:#fff;border:1.5px solid #7c5cff}
.kk-ed-aibox .kk-ed-sug p{margin:0;white-space:pre-wrap;font-size:15px;line-height:1.5;color:#1c1633}
.kk-ed-aibox small{color:#5d5876;font-size:13px;font-weight:400}
.kk-ed-aibox .kk-ed-aierr{color:#b42318;font-weight:700}
.kk-ed-aibox .kk-ed-ailink{border:0;background:transparent;color:#5b3fd9;font-weight:700;font-size:13.5px;justify-self:start;text-decoration:underline;padding:0}
`

export function Writer({
  kind,
  getText,
  onUse,
  onClose,
  about,
  source,
}: {
  /** What kind of text this is: heading, line, text, answer, lede, about, bio, tagline. */
  kind: string
  getText: () => string
  onUse: (text: string) => void
  onClose?: () => void
  /** Who or what the text is about, when the server cannot know it (a pastor's or ministry's name). */
  about?: string
  /** For Spanish wording: the English line this Spanish stands for. */
  source?: string
}) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [got, setGot] = useState<{ text: string; left: number; limit: number } | null>(null)
  const [err, setErr] = useState('')
  const last = useRef<{ ask?: string; note?: string }>({})
  /** Nothing written yet: the helper writes a first draft from a few facts instead of rewriting. */
  const spanish = kind === 'spanish'
  /** An empty Spanish line can be written straight from its English. */
  const fromEnglish = spanish && !getText().trim() && Boolean(source?.trim())
  const empty = !getText().trim() && !fromEnglish

  async function go(want: { ask?: string; note?: string }) {
    const text = getText().trim()
    if (!text && !fromEnglish && !want.note?.trim()) return setErr('Tell the helper a few facts first, and it will write a first draft from them.')
    if ((text || fromEnglish) && !want.ask && !want.note?.trim()) return setErr('Pick one above, or type what you would like.')
    last.current = want
    setBusy(true)
    setErr('')
    try {
      const res = await fetch('/api/ai-writer', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, kind, ask: text ? want.ask : undefined, note: want.note, about, source: spanish ? source : undefined }) })
      const j = (await res.json().catch(() => null)) as { text?: string; used?: number; limit?: number; error?: string } | null
      if (!res.ok || !j?.text) throw new Error(j?.error || 'The writing helper could not finish. Your text is unchanged.')
      setGot({ text: j.text, left: Math.max(0, (j.limit ?? 0) - (j.used ?? 0)), limit: j.limit ?? 0 })
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const close = () => {
    setOpen(false)
    setGot(null)
    setErr('')
    onClose?.()
  }

  if (!open)
    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <button type="button" className="kk-ed-ai" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(true)}>
          <span aria-hidden="true">✦</span> Help me write
        </button>
      </>
    )
  return (
    <div className="kk-ed-aibox" role="group" aria-label="Help me write">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <b>Help me write</b>
      {empty ? (
        <small>Nothing here yet. Tell the helper a few true things and it will write a first draft from them. It only uses what you tell it.</small>
      ) : (
        <div className="kk-ed-row">
          {fromEnglish ? (
            <button type="button" className="kk-ed-chipb" disabled={busy} onClick={() => go({ ask: 'natural' })}>
              Write the Spanish
            </button>
          ) : (
            (spanish ? SPANISH_ASKS : ASKS).map(([ask, label]) => (
              <button key={ask} type="button" className="kk-ed-chipb" disabled={busy} onClick={() => go({ ask })}>
                {label}
              </button>
            ))
          )}
        </div>
      )}
      <div className="kk-ed-row">
        <input
          type="text"
          value={note}
          maxLength={300}
          placeholder={empty ? 'e.g. started in 2010, lots of young families, lively worship' : spanish ? 'Or say it your way: “más alegre”' : 'Or say it your way: “sound more joyful”'}
          aria-label={empty ? 'A few facts for the first draft' : 'Tell the helper what you would like'}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              e.stopPropagation()
              go({ note })
            }
          }}
        />
        <button type="button" className="kk-ed-chipb kk-ed-chipb--go" disabled={busy || !note.trim()} onClick={() => go({ note })}>
          {empty ? 'Write a first draft' : 'Ask'}
        </button>
      </div>
      {!got && !busy && <small>You can write to the helper in English or en español.</small>}
      {busy && <small role="status">Writing a suggestion…</small>}
      {err && (
        <small className="kk-ed-aierr" role="alert">
          {err}
        </small>
      )}
      {got && !busy && (
        <div className="kk-ed-sug">
          <small>Suggestion</small>
          <p>{got.text}</p>
          <div className="kk-ed-row">
            <button
              type="button"
              className="kk-ed-chipb kk-ed-chipb--go"
              onClick={() => {
                onUse(got.text)
                close()
              }}
            >
              Use this
            </button>
            <button type="button" className="kk-ed-chipb" onClick={() => go(last.current)}>
              Try again
            </button>
            <button type="button" className="kk-ed-chipb" onClick={close}>
              Keep mine
            </button>
          </div>
          <small>
            Read it before you use it: the helper can get things wrong. {got.left} of {got.limit} left this month.
          </small>
        </div>
      )}
      {!got && (
        <button type="button" className="kk-ed-ailink" onClick={close}>
          Close
        </button>
      )}
    </div>
  )
}
