'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EditorProps } from '../lib/siteEditorServer'

/**
 * "Edit this page": signed-in staff edit their real site in place.
 *  - Click any heading, button or message to rewrite it (saved to Website Wording, so history and undo apply).
 *  - Drag a section by its handle, or use the arrows, to move it; switch a section off.
 *  - Click a photo to replace it.
 * Visitors never receive this component. It touches the page as little as it can: lines are edited where they
 * are, section tools float above the page instead of being added inside it, and saving reloads the page so
 * what staff see afterward is exactly what visitors get.
 */

type Rect = { key: string; top: number; height: number; first: boolean }
type Pic = { el: HTMLImageElement; top: number; left: number; id?: string | number; alt?: string; state: 'looking' | 'own' | 'sample' | 'saving' | 'error' }
type MediaDoc = { id: string | number; filename?: string | null; alt?: string | null; url?: string | null; sizes?: Record<string, { filename?: string | null; url?: string | null } | undefined> | null }

const squash = (s: string) => s.replace(/\s+/g, ' ').trim()
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'SELECT', 'OPTION', 'INPUT', 'TITLE', 'SVG', 'CODE'])
const NAMES: Array<[RegExp, string]> = [
  [/^(top|hero|first)$/, 'Header'],
  [/^about/, 'About'],
  [/^(ministr|min$)/, 'Ministries'],
  [/^(cal|calendar|events?|coming)/, 'Calendar'],
  [/^(sermons?|watch|msg|message|library)/, 'Sermons'],
  [/^steps?/, 'Next steps'],
  [/^(pastors?|team|leaders?)/, 'Pastors'],
  [/^(visit|find)/, 'Plan your visit'],
  [/^(give|giving)/, 'Giving'],
  [/^(faq|questions)/, 'Questions'],
  [/^(stor|peach)/, 'Stories'],
  [/^(articles?|journal)/, 'Journal'],
  [/^times$/, 'Service times'],
  [/^(why|reasons)/, 'Why visit'],
  [/^tri$/, 'Quick links'],
  [/^live$/, 'Live countdown'],
  [/^social$/, 'Social posts'],
  [/^clips$/, 'Sermon clips'],
  [/^verse$/, 'Verse of the week'],
  [/^links$/, 'Link in bio'],
  [/^areas$/, 'Neighborhoods'],
  [/^(invite|open)$/, 'Invitation'],
  [/^tickwrap|^band|^marquee/, 'Scrolling band'],
  [/^newsletter|^news$|^panel$/, 'Newsletter'],
  [/^find$/, 'Find us'],
]
const nameOf = (key: string) => NAMES.find(([re]) => re.test(key.toLowerCase()))?.[1] ?? key.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase())

/** Big phone photos are scaled down in the browser, because the host refuses uploads over about 4 MB. */
async function shrink(file: File): Promise<File> {
  try {
    const img = await createImageBitmap(file)
    const scale = Math.min(1, 2400 / Math.max(img.width, img.height))
    if (scale === 1 && file.size < 1_500_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.86))
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}

export function SiteEditor({ ready, look, lines, plan, admin }: EditorProps) {
  const [on, setOn] = useState(false)
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [order, setOrder] = useState<string[] | null>(null)
  const [hidden, setHidden] = useState<string[]>(plan.hidden)
  const [rects, setRects] = useState<Rect[]>([])
  const [drag, setDrag] = useState<{ key: string; at: number | null; before: string | null } | null>(null)
  const [pic, setPic] = useState<Pic | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [photoChanged, setPhotoChanged] = useState(false)
  const media = useRef<MediaDoc[] | null>(null)
  const fileBox = useRef<HTMLInputElement>(null)
  /** Set just before the editor reloads the page itself, so the browser does not ask about unsaved work. */
  const leaving = useRef(false)
  const reload = () => {
    leaving.current = true
    window.location.reload()
  }

  const hiddenChanged = hidden.join('|') !== plan.hidden.join('|')
  const count = Object.keys(edits).length + (order ? 1 : 0) + (hiddenChanged ? 1 : 0)
  const sections = useCallback(() => [...document.querySelectorAll<HTMLElement>('[data-kk-sec]')], [])

  /* ---------- lines ---------- */
  const mark = useCallback(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const found: Text[] = []
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const p = (n as Text).parentElement
      if (!p || SKIP.has(p.tagName.toUpperCase()) || p.closest('.kk-ed, [data-kk-line], svg, [contenteditable]')) continue
      if (lines[squash(n.textContent ?? '')]) found.push(n as Text)
    }
    for (const n of found) {
      const p = n.parentElement!
      let el: HTMLElement = p
      // The line shares its element with other things (an icon, a second line): give it a wrapper of its own.
      if (p.childNodes.length !== 1) {
        el = document.createElement('span')
        p.replaceChild(el, n)
        el.appendChild(n)
      }
      const was = squash(n.textContent ?? '')
      el.dataset.kkLine = lines[was]
      el.dataset.kkWas = was
      el.setAttribute('contenteditable', 'plaintext-only')
      if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true')
      el.setAttribute('spellcheck', 'true')
      el.setAttribute('role', 'textbox')
      el.setAttribute('aria-label', `Edit: ${was}`)
    }
  }, [lines])

  const unmark = useCallback(() => {
    document.querySelectorAll<HTMLElement>('[data-kk-line]').forEach((el) => {
      for (const a of ['contenteditable', 'spellcheck', 'role', 'aria-label', 'data-kk-line', 'data-kk-was']) el.removeAttribute(a)
      el.classList.remove('kk-changed')
    })
  }, [])

  const measure = useCallback(() => {
    setRects(
      sections()
        .filter((s) => s.style.display !== 'none')
        .map((s) => {
          const r = s.getBoundingClientRect()
          return { key: s.dataset.kkSec || '', top: r.top + window.scrollY, height: r.height, first: s.hasAttribute('data-kk-first') }
        })
        .filter((r) => r.key),
    )
  }, [sections])

  useEffect(() => {
    if (!on) return
    document.documentElement.classList.add('kk-editing')
    mark()
    measure()
    // Pop-up forms and "load more" lists appear later: make their lines editable too, and keep the tools in place.
    let t = 0
    const again = () => {
      window.clearTimeout(t)
      t = window.setTimeout(() => (mark(), measure()), 250)
    }
    const mo = new MutationObserver((list) => {
      if (list.some((m) => !(m.target as Element).closest?.('.kk-ed') && m.type === 'childList')) again()
    })
    mo.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', again)
    window.addEventListener('load', again)

    const lineOf = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('[data-kk-line]') ?? null
    // A line inside a link or button is edited when clicked, not followed.
    const click = (e: MouseEvent) => {
      const target = e.target as Element
      if (target.closest('.kk-ed')) return
      const el = lineOf(e)
      if (el) {
        e.preventDefault()
        e.stopPropagation()
        if (document.activeElement !== el) el.focus()
        return
      }
      const img = target.closest('img') ?? (target.childElementCount === 1 && target.firstElementChild?.tagName === 'IMG' ? (target.firstElementChild as HTMLImageElement) : null)
      if (img && !img.closest('header a, .kk-ed')) {
        e.preventDefault()
        e.stopPropagation()
        choosePhoto(img as HTMLImageElement)
      } else setPic(null)
    }
    const input = (e: Event) => {
      const el = lineOf(e)
      if (!el) return
      const key = el.dataset.kkLine!
      const now = squash(el.innerText)
      const same = now === el.dataset.kkWas || !now
      el.classList.toggle('kk-changed', !same)
      setEdits((p) => {
        const next = { ...p }
        if (same) delete next[key]
        else next[key] = now
        return next
      })
      // The same line elsewhere on the page follows along.
      document.querySelectorAll<HTMLElement>('[data-kk-line]').forEach((o) => {
        if (o !== el && o.dataset.kkLine === key) {
          o.textContent = now || el.dataset.kkWas || ''
          o.classList.toggle('kk-changed', !same)
        }
      })
    }
    const key = (e: KeyboardEvent) => {
      const el = lineOf(e)
      if (!el) return
      e.stopPropagation()
      if (e.key === 'Enter') {
        e.preventDefault()
        el.blur()
      } else if (e.key === 'Escape') {
        el.textContent = el.dataset.kkWas ?? ''
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.blur()
      } else if (e.key === ' ' && el.closest('button')) {
        // A space inside a button would press it.
        e.preventDefault()
        document.execCommand('insertText', false, ' ')
      }
    }
    const blur = (e: FocusEvent) => {
      const el = lineOf(e)
      if (el && !squash(el.innerText)) el.textContent = el.dataset.kkWas ?? ''
      measure()
    }
    document.addEventListener('click', click, true)
    document.addEventListener('input', input, true)
    document.addEventListener('keydown', key, true)
    const keyup = (e: KeyboardEvent) => {
      if (lineOf(e)) e.stopPropagation()
    }
    document.addEventListener('keyup', keyup, true)
    document.addEventListener('focusout', blur, true)
    return () => {
      document.documentElement.classList.remove('kk-editing')
      mo.disconnect()
      window.clearTimeout(t)
      window.removeEventListener('resize', again)
      window.removeEventListener('load', again)
      document.removeEventListener('click', click, true)
      document.removeEventListener('input', input, true)
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('keyup', keyup, true)
      document.removeEventListener('focusout', blur, true)
      unmark()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on])

  // Leaving with unsaved work asks first (the browser's own prompt).
  useEffect(() => {
    if (!on || !count) return
    const warn = (e: BeforeUnloadEvent) => {
      if (!leaving.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [on, count])

  /* ---------- sections ---------- */
  const movable = () => sections().filter((s) => !s.hasAttribute('data-kk-first'))
  const commit = () => {
    setOrder(movable().map((s) => s.dataset.kkSec || '').filter(Boolean))
    measure()
  }
  const move = (key: string, dir: -1 | 1) => {
    const list = movable().filter((s) => s.style.display !== 'none')
    const i = list.findIndex((s) => s.dataset.kkSec === key)
    const other = list[i + dir]
    if (i < 0 || !other) return
    const el = list[i]
    if (dir < 0) other.before(el)
    else other.after(el)
    commit()
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  const hide = (key: string) => {
    const el = sections().find((s) => s.dataset.kkSec === key)
    if (el) el.style.display = 'none'
    setHidden((h) => [...new Set([...h, key])])
    measure()
  }
  const show = (key: string) => {
    const el = sections().find((s) => s.dataset.kkSec === key)
    if (el) el.style.display = ''
    setHidden((h) => h.filter((k) => k !== key))
    window.setTimeout(measure, 0)
  }
  const dragOver = (e: React.DragEvent | DragEvent) => {
    if (!drag) return
    e.preventDefault()
    const y = (e as DragEvent).clientY + window.scrollY
    const list = rects.filter((r) => !r.first && r.key !== drag.key)
    const next = list.find((r) => y < r.top + r.height / 2)
    const last = list[list.length - 1]
    setDrag({ key: drag.key, before: next?.key ?? null, at: next ? next.top : last ? last.top + last.height : null })
    // Keep the page moving while dragging near the edges.
    const cy = (e as DragEvent).clientY
    if (cy < 90) window.scrollBy(0, -18)
    else if (cy > window.innerHeight - 130) window.scrollBy(0, 18)
  }
  const drop = () => {
    if (!drag) return
    const list = sections()
    const el = list.find((s) => s.dataset.kkSec === drag.key)
    const before = drag.before ? list.find((s) => s.dataset.kkSec === drag.before) : null
    if (el && before) before.before(el)
    else if (el) {
      const tail = movable()
        .filter((s) => s !== el)
        .pop()
      tail?.after(el)
    }
    setDrag(null)
    commit()
  }
  useEffect(() => {
    if (!drag) return
    const over = (e: DragEvent) => dragOver(e)
    const end = () => setDrag(null)
    document.addEventListener('dragover', over)
    document.addEventListener('drop', drop)
    document.addEventListener('dragend', end)
    return () => {
      document.removeEventListener('dragover', over)
      document.removeEventListener('drop', drop)
      document.removeEventListener('dragend', end)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag, rects])

  /* ---------- photos ---------- */
  async function choosePhoto(img: HTMLImageElement) {
    const r = img.getBoundingClientRect()
    const at = { el: img, top: r.top + window.scrollY + 12, left: Math.max(12, Math.min(r.left + 12, window.innerWidth - 300)) }
    setPic({ ...at, state: 'looking' })
    try {
      if (!media.current) {
        const j = await fetch('/api/media?limit=400&depth=0', { credentials: 'include' }).then((x) => x.json())
        media.current = j.docs ?? []
      }
      const name = decodeURIComponent((img.currentSrc || img.src).split(/[?#]/)[0].split('/').pop() ?? '')
      const doc = media.current!.find((d) => d.filename === name || Object.values(d.sizes ?? {}).some((s) => s?.filename === name))
      setPic(doc ? { ...at, id: doc.id, alt: doc.alt ?? '', state: 'own' } : { ...at, state: 'sample' })
    } catch {
      setPic({ ...at, state: 'sample' })
    }
  }
  async function replacePhoto(file: File | undefined) {
    if (!file || !pic?.id) return
    setPic({ ...pic, state: 'saving' })
    try {
      const body = new FormData()
      body.append('file', await shrink(file))
      body.append('_payload', JSON.stringify({ alt: pic.alt || 'Photo' }))
      const res = await fetch(`/api/media/${pic.id}`, { method: 'PATCH', credentials: 'include', body })
      const j = await res.json().catch(() => null)
      if (!res.ok || !j?.doc) throw new Error()
      const d = j.doc as MediaDoc
      media.current = null
      // With nothing else unsaved, reload so the new photo shows everywhere it is used (rotating headers keep
      // their own list of photos). Otherwise swap this one in place and keep the unsaved work.
      if (!count) return reload()
      pic.el.removeAttribute('srcset')
      pic.el.src = `${d.sizes?.large?.url || d.url}?v=${Date.now()}`
      setPhotoChanged(true)
      setPic(null)
    } catch {
      setPic({ ...pic, state: 'error' })
    }
  }

  /* ---------- save ---------- */
  async function save() {
    setBusy(true)
    setError('')
    try {
      const now = await fetch('/api/globals/wording?depth=0', { credentials: 'include' }).then((r) => r.json())
      const overrides = { ...(now?.overrides && typeof now.overrides === 'object' ? now.overrides : {}), ...edits }
      const all = now?.sections && typeof now.sections === 'object' ? now.sections : {}
      const sectionsNext = { ...all, [look]: { order: order ?? plan.order, hidden } }
      const res = await fetch('/api/globals/wording', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ overrides, sections: sectionsNext }) })
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.errors?.[0]?.message || 'That could not be saved. Please try again.')
      reload()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const css = useMemo(
    () => `
.kk-ed,.kk-ed *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:0;text-transform:none;line-height:1.3}
.kk-ed button,.kk-ed a{font:inherit;cursor:pointer}
.kk-ed-pill{position:fixed;left:16px;bottom:16px;z-index:2147483000;display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border-radius:999px;border:0;background:#1c1633;color:#fff;font-size:15px;font-weight:700;text-decoration:none;box-shadow:0 8px 28px rgba(0,0,0,.28)}
.kk-ed-pill:hover{background:#2c2350}
.kk-ed-bar{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:12px 18px;background:#1c1633;color:#fff;font-size:14.5px;box-shadow:0 -8px 28px rgba(0,0,0,.25)}
.kk-ed-bar b{font-size:15px}
.kk-ed-bar .kk-ed-grow{flex:1 1 260px;min-width:0;color:#d9d3ee}
.kk-ed-bar .kk-ed-hid{flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:#d9d3ee;font-size:13.5px}
.kk-ed-btn{padding:10px 18px;border-radius:999px;border:1.5px solid rgba(255,255,255,.45);background:transparent;color:#fff;font-size:14.5px;font-weight:700;text-decoration:none}
.kk-ed-btn:disabled{opacity:.45;cursor:default}
.kk-ed-btn--go{background:#ffd166;border-color:#ffd166;color:#1c1633}
.kk-ed-chip{padding:5px 12px;border-radius:999px;border:1.5px solid rgba(255,255,255,.4);background:transparent;color:#fff;font-size:13px;font-weight:700}
.kk-ed-err{flex-basis:100%;color:#ffb4a6;font-weight:700}
.kk-ed-tool{position:absolute;right:12px;z-index:2147482000;display:flex;align-items:center;gap:2px;padding:4px;border-radius:12px;background:#1c1633;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.3);font-size:13.5px}
.kk-ed-tool span{padding:0 10px 0 6px;font-weight:700;white-space:nowrap}
.kk-ed-tool button{display:grid;place-items:center;min-width:36px;height:36px;padding:0 9px;border:0;border-radius:9px;background:transparent;color:#fff;font-size:15px;font-weight:700}
.kk-ed-tool button:hover:not(:disabled){background:rgba(255,255,255,.16)}
.kk-ed-tool button:disabled{opacity:.35;cursor:default}
.kk-ed-tool .kk-ed-grip{cursor:grab;font-size:18px}
.kk-ed-frame{position:absolute;left:0;right:0;z-index:2147481000;pointer-events:none;border-top:2px dashed rgba(28,22,51,.35)}
.kk-ed-line{position:absolute;left:0;right:0;z-index:2147482500;height:6px;margin-top:-3px;background:#ffd166;box-shadow:0 0 0 2px #1c1633;pointer-events:none}
.kk-ed-pic{position:absolute;z-index:2147482600;width:280px;padding:14px;border-radius:14px;background:#1c1633;color:#fff;font-size:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);display:grid;gap:10px}
.kk-ed-pic a{color:#ffd166;font-weight:700}
html.kk-editing body{padding-bottom:120px}
html.kk-editing [data-kk-line]{outline:1.5px dashed rgba(124,92,255,.55);outline-offset:3px;border-radius:3px;cursor:text;min-width:1ch}
html.kk-editing [data-kk-line]:hover{outline:2px solid #7c5cff;background:rgba(124,92,255,.10)}
html.kk-editing [data-kk-line]:focus{outline:3px solid #7c5cff;background:rgba(255,255,255,.92);color:#1c1633;-webkit-text-fill-color:#1c1633;text-shadow:none}
html.kk-editing [data-kk-line].kk-changed{outline-color:#1f9d61}
html.kk-editing img{cursor:pointer}
html.kk-editing img:hover{outline:3px solid #7c5cff;outline-offset:-3px}
@media (max-width:640px){.kk-ed-tool span{display:none}.kk-ed-bar{padding:10px 12px}.kk-ed-bar .kk-ed-grow{flex-basis:100%}}
`,
    [],
  )

  if (!on)
    return (
      <div className="kk-ed">
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {ready ? (
          <button type="button" className="kk-ed-pill" onClick={() => setOn(true)}>
            <span aria-hidden="true">✎</span> Edit this page
          </button>
        ) : (
          <a className="kk-ed-pill" href={`${admin}/setup`}>
            <span aria-hidden="true">✎</span> Set up your church to edit this site
          </a>
        )}
      </div>
    )

  const live = rects.filter((r) => !r.first)
  return (
    <div className="kk-ed" onDragOver={dragOver} onDrop={drop}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {rects.map((r, n) => {
        const i = live.findIndex((x) => x.key === r.key)
        return (
          <React.Fragment key={r.key + n}>
            <div className="kk-ed-frame" style={{ top: r.top }} />
            <div className="kk-ed-tool" style={{ top: r.top + 10 }} role="group" aria-label={`${nameOf(r.key)} section`}>
              {r.first ? (
                <span style={{ paddingLeft: 10 }}>{nameOf(r.key)} · stays first</span>
              ) : (
                <>
                  <button
                    type="button"
                    className="kk-ed-grip"
                    draggable
                    aria-label={`Drag to move the ${nameOf(r.key)} section`}
                    title="Drag to move"
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', r.key)
                      setDrag({ key: r.key, at: null, before: null })
                    }}
                  >
                    ⠿
                  </button>
                  <span>{nameOf(r.key)}</span>
                  <button type="button" aria-label={`Move ${nameOf(r.key)} up`} title="Move up" disabled={i <= 0} onClick={() => move(r.key, -1)}>
                    ↑
                  </button>
                  <button type="button" aria-label={`Move ${nameOf(r.key)} down`} title="Move down" disabled={i === live.length - 1} onClick={() => move(r.key, 1)}>
                    ↓
                  </button>
                  <button type="button" aria-label={`Hide the ${nameOf(r.key)} section`} onClick={() => hide(r.key)}>
                    Hide
                  </button>
                </>
              )}
            </div>
          </React.Fragment>
        )
      })}
      {drag?.at != null && <div className="kk-ed-line" style={{ top: drag.at }} />}

      {pic && (
        <div className="kk-ed-pic" style={{ top: pic.top, left: pic.left }} role="dialog" aria-label="Photo">
          {pic.state === 'looking' && <span>Looking up this photo…</span>}
          {pic.state === 'saving' && <span>Uploading your photo…</span>}
          {(pic.state === 'own' || pic.state === 'error') && (
            <>
              {pic.state === 'error' && <span style={{ color: '#ffb4a6', fontWeight: 700 }}>That photo could not be uploaded. Try a JPG or PNG.</span>}
              <span>Replace this photo everywhere it appears. Photos change right away.</span>
              <button type="button" className="kk-ed-btn kk-ed-btn--go" onClick={() => fileBox.current?.click()}>
                Choose a photo
              </button>
            </>
          )}
          {pic.state === 'sample' && (
            <span>
              This is a sample photo that came with the design. Add your own in <a href={`${admin}/collections/media`}>Photos</a>, and it takes this spot.
            </span>
          )}
          <button type="button" className="kk-ed-chip" onClick={() => setPic(null)}>
            Close
          </button>
        </div>
      )}
      <input ref={fileBox} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (replacePhoto(e.target.files?.[0]), (e.target.value = ''))} />

      <div className="kk-ed-bar" role="region" aria-label="Page editor">
        <b>Editing</b>
        <span className="kk-ed-grow">
          {count
            ? `${count} unsaved ${count === 1 ? 'change' : 'changes'}.`
            : photoChanged
              ? 'Photo replaced. Press Done to see it everywhere it is used.'
              : 'Click any line to rewrite it. Drag ⠿ to move a section. Click a photo to replace it.'}
        </span>
        <a className="kk-ed-btn" href={`${admin}/wording`}>
          History
        </a>
        {count > 0 ? (
          <button type="button" className="kk-ed-btn" disabled={busy} onClick={reload}>
            Discard
          </button>
        ) : (
          <button type="button" className="kk-ed-btn" onClick={() => (photoChanged ? reload() : setOn(false))}>
            Done
          </button>
        )}
        <button type="button" className="kk-ed-btn kk-ed-btn--go" disabled={busy || !count} onClick={save}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        {hidden.length > 0 && (
          <div className="kk-ed-hid">
            Switched off:
            {hidden.map((k) => (
              <button key={k} type="button" className="kk-ed-chip" onClick={() => show(k)}>
                {nameOf(k)} · show
              </button>
            ))}
            {hidden.some((k) => !sections().some((s) => s.dataset.kkSec === k)) && <span>(shown again after you save)</span>}
          </div>
        )}
        {error && (
          <div className="kk-ed-err" role="alert">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}
