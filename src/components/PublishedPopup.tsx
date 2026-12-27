"use client"

import React, { useEffect, useRef, useState } from 'react'

type Item = { title: string; text: string; href?: string; action?: string; points: number; ours: boolean; addon?: { name: string; does: string } }
type Summary = { name: string; published: boolean; score: number | null; measured: boolean; band: { tone: 'low' | 'mid' | 'high'; word: string } | null; before: number | null; full: number | null; items: Item[]; canCheck: boolean; admin: string }

/**
 * The pop-up a church's staff see on their own site right after pressing Publish (the dashboard sends them
 * to /?published=1). It says the site is live, shows its score in red, yellow or green, and lists what
 * would raise it: what they can change themselves, and the add-on that would do it for them. On a church's
 * own site it also runs the website check on the live address, then shows the measured score.
 * Visitors never see it: the summary is only given to signed-in staff.
 */
export function PublishedPopup() {
  const [s, setS] = useState<Summary | null>(null)
  const [checking, setChecking] = useState(false)
  const [note, setNote] = useState('')
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    // The dashboard leaves a note in this browser tab when Publish is pressed; the address carries one too.
    let noted = false
    try { noted = window.sessionStorage.getItem('kk-published') === '1'; window.sessionStorage.removeItem('kk-published') } catch {}
    if (!noted && url.searchParams.get('published') !== '1') return
    if (url.searchParams.has('published')) {
      url.searchParams.delete('published')
      window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    }
    const load = () => fetch('/api/publish-summary', { credentials: 'include' }).then((r) => (r.ok ? (r.json() as Promise<Summary>) : null))
    load()
      .then(async (first) => {
        if (!first || !first.published) return
        setS(first)
        if (!first.canCheck) return
        // The measured score: the same check the old site was given, run on the live address.
        setChecking(true)
        try {
          const res = await fetch('/api/setup-check', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ which: 'after' }) })
          if (res.ok) { const next = await load(); if (next) setS(next) } else setNote('The check of your live site did not finish. You can run it again from your dashboard.')
        } catch {
          setNote('The check of your live site did not finish. You can run it again from your dashboard.')
        }
        setChecking(false)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!s) return
    box.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setS(null) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [s])

  if (!s) return null
  const tone = s.band?.tone ?? 'high'
  const left = s.items.filter((i) => !i.ours)
  return (
    <div className="kk-live" role="dialog" aria-modal="true" aria-labelledby="kk-live-h" onClick={(e) => { if (e.target === e.currentTarget) setS(null) }}>
      <style>{CSS}</style>
      <div className="kk-live__box" ref={box} tabIndex={-1}>
        <button type="button" className="kk-live__x" aria-label="Close" onClick={() => setS(null)}>×</button>
        <p className="kk-live__k">Published</p>
        <h2 id="kk-live-h">{s.name ? `${s.name} is live.` : 'Your site is live.'}</h2>
        <p className="kk-live__sub">Anyone with your address can see it now. This is your site as visitors see it.</p>

        {s.score != null && (
          <div className={`kk-live__score is-${tone}`}>
            <b>{s.score}</b>
            <div>
              <strong>
                {s.measured ? 'Your new site scored' : 'Your new site scores about'} {s.score} out of 100 ({s.band?.word.toLowerCase()}).
              </strong>
              <span>
                {s.before != null ? `Your old site scored ${s.before}. ` : ''}
                {s.measured ? 'This is the measured score from checking your live site.' : checking ? 'Checking your live site now for its measured score. This takes up to a minute.' : left.length && s.full ? `${left.length === 1 ? 'One more step takes' : `${left.length} more steps take`} it to about ${s.full}.` : 'Every gap the check found on your old site is closed.'}
              </span>
            </div>
          </div>
        )}
        {s.score == null && checking && <p className="kk-live__sub">Checking your live site now. This takes up to a minute.</p>}
        {note && <p className="kk-live__sub" role="status">{note}</p>}

        {s.items.length > 0 && (
          <>
            <h3>{s.measured ? 'What is keeping it under 100' : 'What would raise your score'}</h3>
            <ul>
              {s.items.map((i) => (
                <li key={i.title}>
                  <div className="kk-live__row">
                    <div>
                      <b>{i.title}</b>
                      <span>{i.text}</span>
                    </div>
                    {i.points > 0 && <u>+{i.points}</u>}
                  </div>
                  <div className="kk-live__acts">
                    {i.href && i.action && <a className="kk-live__do" href={i.href}>{i.action} →</a>}
                    {i.addon && (
                      <a className="kk-live__add" href={`mailto:getstarted@kingdomkit.co?subject=${encodeURIComponent(`Tell me about ${i.addon.name}`)}`} title={i.addon.does}>
                        Or have us do it: {i.addon.name}
                      </a>
                    )}
                    {i.ours && <a className="kk-live__add" href={`mailto:getstarted@kingdomkit.co?subject=${encodeURIComponent(`Website check: ${i.title}`)}`}>Tell Kingdom Kit</a>}
                  </div>
                  {i.addon && <small>{i.addon.does}</small>}
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="kk-live__foot">
          <button type="button" className="kk-live__go" onClick={() => setS(null)}>See my site</button>
          <a href={s.admin}>Back to my dashboard</a>
        </div>
      </div>
    </div>
  )
}

const CSS = `.kk-live{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:rgba(22,17,43,.62);font-family:Figtree Variable,Figtree,system-ui,sans-serif;color:#16112b;overflow:auto}
.kk-live,.kk-live *{box-sizing:border-box}
.kk-live__box{position:relative;width:min(640px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#fff;border-radius:22px;padding:28px 28px 22px;box-shadow:0 24px 70px rgba(0,0,0,.35);outline:0;text-align:left}
.kk-live__x{position:absolute;top:12px;right:14px;width:40px;height:40px;border:0;border-radius:50%;background:#f3f0fb;color:#16112b;font-size:24px;line-height:1;cursor:pointer}
.kk-live__k{margin:0 0 4px;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#047857}
.kk-live h2{margin:0 40px 6px 0;font-size:clamp(26px,5vw,34px);line-height:1.1;font-weight:800;letter-spacing:-.02em;color:#16112b;font-family:inherit;text-transform:none}
.kk-live__sub{margin:0 0 16px;font-size:15px;line-height:1.5;color:#5d5876}
.kk-live__score{display:flex;gap:16px;align-items:center;padding:16px 18px;border-radius:16px;margin:0 0 18px}
.kk-live__score>b{flex:none;font-size:54px;line-height:1;font-weight:800;letter-spacing:-.03em}
.kk-live__score strong{display:block;font-size:16px;line-height:1.35}.kk-live__score span{display:block;font-size:14px;line-height:1.45;margin-top:2px}
.kk-live__score.is-low{background:#fdecea;color:#a3261a}.kk-live__score.is-mid{background:#fff4d6;color:#7a5200}.kk-live__score.is-high{background:#e3f5ec;color:#14573a}
.kk-live h3{margin:0 0 4px;font-size:17px;font-weight:800;color:#16112b;font-family:inherit;text-transform:none;letter-spacing:0}
.kk-live ul{list-style:none;margin:0;padding:0}
.kk-live li{padding:12px 0;border-top:1px solid #ece8f6;display:grid;gap:8px}
.kk-live__row{display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
.kk-live li b{display:block;font-size:15px;font-weight:700}.kk-live li span{display:block;font-size:14px;line-height:1.45;color:#5d5876}
.kk-live li u{flex:none;text-decoration:none;font-size:13px;font-weight:800;padding:2px 9px;border-radius:99px;background:#fff1e6;color:#9a3412}
.kk-live li small{font-size:13px;line-height:1.4;color:#5d5876}
.kk-live__acts{display:flex;gap:8px;flex-wrap:wrap}
.kk-live__do,.kk-live__add{display:inline-block;font-size:14px;font-weight:800;text-decoration:none;border-radius:99px;padding:8px 14px}
.kk-live__do{background:#16112b;color:#fff}.kk-live__add{background:#f3f0fb;color:#4a31c2}
.kk-live__foot{display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:18px;padding-top:16px;border-top:1px solid #ece8f6}
.kk-live__go{border:0;border-radius:99px;background:#5b3fd9;color:#fff;font:inherit;font-weight:800;font-size:16px;padding:12px 24px;cursor:pointer}
.kk-live__foot a{font-size:14px;font-weight:700;color:#4a31c2}
@media (max-width:520px){.kk-live__box{padding:22px 18px 18px}.kk-live__score>b{font-size:42px}}`
