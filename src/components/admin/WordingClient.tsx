'use client'

import React, { useMemo, useState } from 'react'

export type WordingSection = {
  id: string
  /** "Your website" or "Forms": the two halves of the page. */
  area: string
  label: string
  items: Array<{ text: string; quiet?: boolean }>
  links: Array<{ label: string; href: string }>
}
type Names = { church: string; short: string; town: string }
type Version = { id: string | number; updatedAt: string; version: { overrides?: Record<string, string> | null; blocks?: unknown[] | null; editedBy?: string | null } }

const fill = (s: string, n: Names) => s.replace(/\{(church|short|town)\}/g, (_, k: keyof Names) => n[k] || `{${k}}`)
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

async function call(url: string, method: string, data?: unknown) {
  const res = await fetch(url, { method, credentials: 'include', headers: data ? { 'Content-Type': 'application/json' } : undefined, body: data ? JSON.stringify(data) : undefined })
  const j = await res.json().catch(() => null)
  if (!res.ok) throw new Error(j?.errors?.[0]?.message || `That did not work (${res.status}).`)
  return j
}

export function WordingClient({ sections, saved, base, names, design, admin }: { sections: WordingSection[]; saved: Record<string, string>; base?: Record<string, string>; names: Names; design: string; admin: string }) {
  // `kept` is what is saved; `own` is what is on screen. A line is "changed" when it differs from the design's original.
  const [kept, setKept] = useState(saved)
  const [own, setOwn] = useState(saved)
  const [find, setFind] = useState('')
  const [onlyMine, setOnlyMine] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [history, setHistory] = useState<Version[] | null>(null)

  const known = useMemo(() => new Set(sections.flatMap((s) => s.items.map((i) => i.text))), [sections])
  // What a line says before the church touches it: its tradition's wording where that differs, otherwise the design's.
  const start = (text: string) => base?.[text] ?? text
  const value = (text: string) => own[text] ?? start(text)
  const changed = (text: string) => own[text] != null && own[text] !== start(text)
  const mine = useMemo(() => [...known].filter(changed).length, [known, own]) // eslint-disable-line react-hooks/exhaustive-deps
  const unsaved = useMemo(() => {
    const keys = new Set([...Object.keys(kept), ...Object.keys(own)])
    return [...keys].filter((k) => (kept[k] ?? start(k)) !== (own[k] ?? start(k))).length
  }, [kept, own])

  const edit = (text: string, v: string) => {
    setNote('')
    setOwn((p) => {
      const next = { ...p }
      // Typing the original back, or clearing the box, puts the line back to the design's wording.
      if (v === start(text)) delete next[text]
      else next[text] = v
      return next
    })
  }

  async function save() {
    setBusy(true)
    setError('')
    setNote('')
    try {
      // Empty boxes go back to the original; lines from another design the church used earlier are kept untouched.
      const overrides = Object.fromEntries(Object.entries(own).filter(([k, v]) => v.trim() && v !== k))
      await call('/api/globals/wording', 'POST', { overrides })
      setKept(overrides)
      setOwn(overrides)
      setHistory(null)
      setNote('Saved. Your website shows the new wording now.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function openHistory() {
    setError('')
    if (history) return setHistory(null)
    try {
      const j = await call('/api/globals/wording/versions?limit=20&depth=0&sort=-updatedAt', 'GET')
      setHistory(j?.docs ?? [])
    } catch (e) {
      setError((e as Error).message)
    }
  }
  async function restore(v: Version) {
    setBusy(true)
    setError('')
    setNote('')
    try {
      await call(`/api/globals/wording/versions/${v.id}`, 'POST')
      const back = v.version.overrides && typeof v.version.overrides === 'object' ? v.version.overrides : {}
      setKept(back)
      setOwn(back)
      setHistory(null)
      setNote(`Restored the wording from ${when(v.updatedAt)}.`)
      window.scrollTo({ top: 0 })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const q = find.trim().toLowerCase()
  const shown = sections
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => (quiet || !i.quiet) && (!onlyMine || changed(i.text)) && (!q || i.text.toLowerCase().includes(q) || value(i.text).toLowerCase().includes(q))),
    }))
    .filter((s) => s.items.length)
  const areas = [...new Set(shown.map((s) => s.area))]
  const usesNames = (t: string) => /\{(church|short|town)\}/.test(t)

  return (
    <div className="ch-setup__in">
      <header className="ch-setup__head">
        <p className="ch-setup__kicker">Website</p>
        <h1>Website wording</h1>
        <p className="ch-setup__lead">
          Every heading, button and message that came with your {design} design, in the order it appears on your site. Change any line to say it your way. Nothing here can break the design, and you can always put a line back.
        </p>
        <div className="ch-words__tools">
          <label className="ch-words__find">
            <span className="ch-setup__sr">Find a line</span>
            <input type="search" placeholder="Find a line, like “Plan your visit”" value={find} onChange={(e) => setFind(e.target.value)} />
          </label>
          <label className="ch-words__tick">
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Only lines we changed ({mine})
          </label>
          <label className="ch-words__tick">
            <input type="checkbox" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} /> Include labels read aloud by screen readers
          </label>
          <button type="button" className="ch-btn ch-btn--line" onClick={openHistory} aria-expanded={Boolean(history)}>
            {history ? 'Close history' : 'History and undo'}
          </button>
        </div>
      </header>

      {history && (
        <section className="ch-words__history" aria-label="History">
          <h2 className="ch-setup__h2">Earlier saves</h2>
          {history.length === 0 ? (
            <p className="ch-setup__fine">Nothing saved yet. Each time you press Save, a copy is kept here so you can go back to it.</p>
          ) : (
            <ul>
              {history.map((v, i) => {
                const n = Object.keys(v.version.overrides ?? {}).length
                return (
                  <li key={v.id}>
                    <div>
                      <b>{when(v.updatedAt)}</b>
                      <span>
                        {v.version.editedBy ? `Saved by ${v.version.editedBy}. ` : ''}
                        {n === 0 ? 'All original wording.' : `${n} ${n === 1 ? 'line' : 'lines'} rewritten.`}
                        {Array.isArray(v.version.blocks) && v.version.blocks.length > 0 ? ` ${v.version.blocks.length} added ${v.version.blocks.length === 1 ? 'section' : 'sections'}.` : ''}
                        {i === 0 ? ' This is what is on your site now.' : ''}
                      </span>
                    </div>
                    {i > 0 && (
                      <button type="button" className="ch-btn ch-btn--line" disabled={busy} onClick={() => restore(v)}>
                        Restore this
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {note && (
        <p className="ch-words__ok" role="status">
          {note}{' '}
          <a href="/?look=site" target="_blank" rel="noopener">
            See your website
          </a>
        </p>
      )}
      {error && (
        <p className="ch-setup__error" role="alert">
          {error}
        </p>
      )}

      {shown.length === 0 && <p className="ch-setup__fine">No lines match. Clear the search box or the tick boxes to see everything.</p>}
      {areas.map((area) => (
        <div key={area} className="ch-words__area">
          <h2 className="ch-words__areah">{area}</h2>
          {shown
            .filter((s) => s.area === area)
            .map((s) => {
              const n = s.items.filter((i) => changed(i.text)).length
              return (
                <details key={s.id} className="ch-words__sec" open={Boolean(q) || onlyMine || undefined}>
                  <summary>
                    <b>{s.label}</b>
                    <span>
                      {s.items.length} {s.items.length === 1 ? 'line' : 'lines'}
                      {n > 0 && <em> · {n} changed</em>}
                    </span>
                  </summary>
                  {s.links.length > 0 && (
                    <p className="ch-words__links">
                      Also in this section:{' '}
                      {s.links.map((l, i) => (
                        <React.Fragment key={l.href + l.label}>
                          {i > 0 && ' · '}
                          <a href={l.href}>{l.label}</a>
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                  {s.items.map((i) => {
                    const v = value(i.text)
                    const long = i.text.length > 70 || v.length > 70
                    const props = { value: v, 'aria-label': `Wording for: ${i.text}`, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit(i.text, e.target.value) }
                    return (
                      <div key={i.text} className={`ch-words__line${changed(i.text) ? ' is-mine' : ''}`}>
                        {long ? <textarea rows={Math.min(5, Math.ceil(Math.max(i.text.length, v.length) / 70))} {...props} /> : <input type="text" {...props} />}
                        <div className="ch-words__meta">
                          {changed(i.text) ? (
                            <>
                              <span>Original: {start(i.text)}</span>
                              <button type="button" onClick={() => edit(i.text, start(i.text))}>
                                Put the original back
                              </button>
                            </>
                          ) : (
                            <span>{i.quiet ? 'Read aloud by screen readers; not shown on the page.' : usesNames(start(i.text)) ? `Shows as: ${fill(start(i.text), names)}` : ''}</span>
                          )}
                          {changed(i.text) && usesNames(v) && <span>Shows as: {fill(v, names)}</span>}
                        </div>
                      </div>
                    )
                  })}
                </details>
              )
            })}
        </div>
      ))}

      <p className="ch-setup__fine">
        Tip: <code>{'{church}'}</code>, <code>{'{short}'}</code> and <code>{'{town}'}</code> fill in with your church’s name, short name and town, so you never retype them. Your headline, About text, events, sermons and pastors are edited where they live; each section above links to them. Change your name, logo and colors under <a href={`${admin}/globals/brand`}>Brand &amp; Church Details</a>.
      </p>

      <footer className={`ch-words__bar${unsaved ? ' is-on' : ''}`}>
        <span role="status">{unsaved ? `${unsaved} unsaved ${unsaved === 1 ? 'change' : 'changes'}` : 'Everything is saved.'}</span>
        <div className="ch-setup__row">
          <button type="button" className="ch-btn ch-btn--line" disabled={busy || !unsaved} onClick={() => (setOwn(kept), setNote(''))}>
            Discard
          </button>
          <button type="button" className="ch-btn" disabled={busy || !unsaved} onClick={save}>
            {busy ? 'Saving…' : 'Save wording'}
          </button>
        </div>
      </footer>
    </div>
  )
}
