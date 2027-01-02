'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EditorProps } from '../lib/siteEditorServer'
import { Writer } from './Writer'
import { LOOKS } from '../looks/looks'
import { BLOCK_KINDS, MAX_BLOCKS, MAX_GALLERY, MAX_PEOPLE, MAX_QUESTIONS, blockKey, cleanBlocks, cleanPages, labelOf, safeLink, slugify, videoEmbed, PAGE_LAYOUTS, RESERVED, type Block, type BlockType, type SitePage } from '../lib/blocks'

/**
 * "Edit this page": signed-in staff edit their real site in place.
 *  - Click any heading, button or message to rewrite it (saved to Website Wording, so history and undo apply).
 *  - Drag a section by its handle, or use the arrows, to move it; switch a section off.
 *  - Click a photo to replace it.
 *  - Add a section between any two (text, photo with text, gallery, video, button banner, questions), then
 *    edit, copy or remove it. Added sections save right away, together with any other unsaved changes.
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
  // Names for sections of the newer layouts. These come first so a more general rule below does not take them.
  [/^promos?$/, 'Featured tiles'],
  [/^week$/, 'This week'],
  [/^who$/, 'About'],
  [/^(start|how)$/, 'Ways to start'],
  [/^ages$/, 'Kids and students'],
  [/^next$/, 'Where to next'],
  [/^(share|bio)$/, 'Link in bio'],
  [/^poster$/, 'Poster band'],
  [/^banner$/, 'Photo banner'],
  [/^belong$/, 'Find your people'],
  [/^(vision|r-out)$/, 'Outreach'],
  [/^(upcoming|r-ev|m-ev|evsec)$/, 'Calendar'],
  [/^campuses$/, 'Times and locations'],
  [/^(newband|signup)$/, 'New here'],
  [/^(subscribe|subs)$/, 'Newsletter'],
  [/^giveband$/, 'Giving'],
  [/^m-about$/, 'About'],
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
const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0')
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

export function SiteEditor({ ready, look, design, lines, plan, blocks: homeBlocks, pages, canPages, pageLimit, canAI, band, admin }: EditorProps) {
  const [on, setOn] = useState(false)
  /** The added page being looked at, if this is one. On a page, the sections are the page's own and their order is the page's. */
  const [here, setHere] = useState<SitePage | null>(null)
  const [managing, setManaging] = useState(false)
  // "Words": every line on this page as a list of boxes down the side, for people who would rather not click around the page.
  const [panel, setPanel] = useState(false)
  useEffect(() => {
    if (!on) return
    try {
      if (localStorage.getItem('kk-words') === 'open') setPanel(true)
    } catch {
      /* not remembered */
    }
  }, [on])
  const openPanel = (open: boolean) => {
    setPanel(open)
    try {
      localStorage.setItem('kk-words', open ? 'open' : 'closed')
    } catch {
      /* not remembered */
    }
  }
  /** The line being rewritten that "Help me write" is offered for (Embark). */
  const [aiLine, setAiLine] = useState<{ el: HTMLElement; top: number; left: number } | null>(null)
  const blocks = here ? here.blocks : homeBlocks
  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, '')
    setHere(pages.find((p) => `/${p.slug}` === path) ?? null)
    // A page just added opens straight into editing: /missions?edit=1
    const q = new URLSearchParams(window.location.search)
    if (ready && q.get('edit') === '1') {
      q.delete('edit')
      window.history.replaceState(null, '', window.location.pathname + (q.toString() ? `?${q}` : ''))
      setOn(true)
    }
  }, [pages, ready])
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
  /** The boundary where the "add a section" list is open (the key of the section above it). */
  const [adding, setAdding] = useState<string | null>(null)
  /** The added section being filled in or changed. */
  const [form, setForm] = useState<{ block: Block; isNew: boolean; after?: string } | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const blockOf = (key: string) => blocks.find((b) => blockKey(b.id) === key)
  const title = (key: string) => {
    const b = blockOf(key)
    return b ? `${labelOf(b.type)}${b.heading ? `: ${b.heading.length > 24 ? b.heading.slice(0, 24) + '…' : b.heading}` : ''}` : nameOf(key)
  }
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
        // Some designs lay a shade or the title over the picture, so also look for a picture under the pointer.
        ?? (target.closest('a, button, input, textarea, select, label, summary, video, iframe') ? null : ((document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.tagName === 'IMG' && !x.closest('.kk-ed')) as HTMLImageElement | undefined) ?? null))
      if (img && !img.closest('header a, .kk-ed')) {
        e.preventDefault()
        e.stopPropagation()
        choosePhoto(img as HTMLImageElement)
      } else {
        setPic(null)
        setAiLine(null)
      }
    }
    // Embark: a line being rewritten gets "Help me write" just under it.
    const focusin = (e: FocusEvent) => {
      const el = lineOf(e)
      if (!el || !canAI) return
      const r = el.getBoundingClientRect()
      setAiLine({ el, top: r.bottom + window.scrollY + 10, left: Math.max(12, Math.min(r.left, window.innerWidth - 352)) })
    }
    document.addEventListener('focusin', focusin, true)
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
      document.removeEventListener('focusin', focusin, true)
      setAiLine(null)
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
  async function allMedia(): Promise<MediaDoc[]> {
    if (!media.current) {
      const j = await fetch('/api/media?limit=400&depth=0', { credentials: 'include' }).then((x) => x.json())
      media.current = j.docs ?? []
    }
    return media.current!
  }
  async function choosePhoto(img: HTMLImageElement) {
    const r = img.getBoundingClientRect()
    const at = { el: img, top: r.top + window.scrollY + 12, left: Math.max(12, Math.min(r.left + 12, window.innerWidth - 300)) }
    setPic({ ...at, state: 'looking' })
    try {
      await allMedia()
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

  const [bannerOpen, setBannerOpen] = useState(false)

  /* ---------- save ---------- */
  /** The scrolling band is one switch for the whole church, kept with its brand so it follows the church to another design. */
  async function setBand(show: boolean) {
    setBusy(true)
    setError('')
    try {
      const r = await fetch('/api/globals/brand', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ movingBand: show }) })
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.errors?.[0]?.message || 'That could not be saved. Please try again.')
      reload()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  async function save(next?: { blocks?: Block[]; order?: string[]; hidden?: string[] }) {
    setBusy(true)
    setError('')
    try {
      const now = await fetch('/api/globals/wording?depth=0', { credentials: 'include' }).then((r) => r.json())
      const overrides = { ...(now?.overrides && typeof now.overrides === 'object' ? now.overrides : {}), ...edits }
      const all = now?.sections && typeof now.sections === 'object' ? now.sections : {}
      const sectionsNext = { ...all, [look]: { order: next?.order ?? order ?? plan.order, hidden: next?.hidden ?? hidden } }
      if (here) {
        // On an added page the sections belong to the page, in the order they sit on it.
        const ord = next?.order ?? order
        const list = [...(next?.blocks ?? blocks)]
        if (ord) list.sort((a, b) => (ord.indexOf(blockKey(a.id)) + 1 || 999) - (ord.indexOf(blockKey(b.id)) + 1 || 999))
        const pagesNext = cleanPages(pages.map((p) => (p.id === here.id ? { ...p, blocks: list } : p)))
        if (typeof pagesNext === 'string') throw new Error(pagesNext)
        const r = await fetch('/api/globals/wording', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ overrides, pages: pagesNext }) })
        if (!r.ok) throw new Error((await r.json().catch(() => null))?.errors?.[0]?.message || 'That could not be saved. Please try again.')
        return reload()
      }
      const res = await fetch('/api/globals/wording', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ overrides, sections: sectionsNext, ...(next?.blocks ? { blocks: next.blocks } : {}) }) })
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.errors?.[0]?.message || 'That could not be saved. Please try again.')
      reload()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  /* ---------- added sections ---------- */
  /** The order on the page now, by section key (the header stays out of it). */
  const orderNow = () => movable().map((s) => s.dataset.kkSec || '').filter(Boolean)
  const startAdd = (type: BlockType, after: string) => {
    setAdding(null)
    setForm({ isNew: true, after, block: { id: newId(), type, tone: type === 'banner' ? 'tint' : 'plain', side: 'left', photos: [], items: type === 'faq' ? [{ q: '', a: '' }] : [], people: type === 'people' ? [{ name: '', role: '', photo: null }] : [] } })
  }
  async function saveBlock(b: Block) {
    if (!form) return
    const list = form.isNew ? [...blocks, b] : blocks.map((x) => (x.id === b.id ? b : x))
    const checked = cleanBlocks(list)
    if (typeof checked === 'string') return setError(checked)
    let ord = orderNow()
    if (form.isNew) {
      const at = form.after ? ord.indexOf(form.after) : -1
      ord = [...ord.slice(0, at + 1), blockKey(b.id), ...ord.slice(at + 1)]
    }
    await save({ blocks: checked, order: ord })
  }
  async function copyBlock(key: string) {
    const b = blockOf(key)
    if (!b || blocks.length >= MAX_BLOCKS) return
    const twin = { ...b, id: newId() }
    const ord = orderNow()
    const at = ord.indexOf(key)
    await save({ blocks: [...blocks, twin], order: [...ord.slice(0, at + 1), blockKey(twin.id), ...ord.slice(at + 1)] })
  }
  async function removeBlock(key: string) {
    await save({ blocks: blocks.filter((b) => blockKey(b.id) !== key), order: orderNow().filter((k) => k !== key), hidden: hidden.filter((k) => k !== key) })
  }

  /* ---------- pages ---------- */
  async function savePages(nextPages: SitePage[], goTo?: string) {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/globals/wording', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pages: nextPages }) })
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.errors?.[0]?.message || 'That could not be saved. Please try again.')
      leaving.current = true
      if (goTo) window.location.href = goTo
      else window.location.reload()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const css = useMemo(
    () => `
.kk-ed,.kk-ed *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:0;text-transform:none;line-height:1.3}
.kk-ed button,.kk-ed a{font:inherit;cursor:pointer}
.kk-ed-pill{position:fixed;left:16px;bottom:16px;z-index:2147483000;display:inline-flex;align-items:center;gap:8px;padding:14px 22px;border-radius:999px;border:2px solid #fff;background:#5b3fd9;color:#fff;font-size:16px;font-weight:800;text-decoration:none;cursor:pointer;box-shadow:0 0 0 3px rgba(28,22,51,.55),0 12px 32px rgba(0,0,0,.4);transition:background-color .18s ease,transform .18s ease,box-shadow .18s ease;animation:kk-ed-in .5s cubic-bezier(.2,.8,.2,1) both}
.kk-ed-pill:hover{background:#4a31c4;transform:translateY(-2px);box-shadow:0 0 0 3px rgba(28,22,51,.55),0 16px 36px rgba(0,0,0,.45)}
.kk-ed-pill:focus-visible{outline:3px solid #ffb08a;outline-offset:3px}
/* The edit button and the way back to the dashboard sit together, bottom left, on every page of the site. */
.kk-ed-dock{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;display:flex;flex-wrap:wrap-reverse;align-items:center;gap:10px;pointer-events:none}
.kk-ed-dock>*{pointer-events:auto}
.kk-ed-dock .kk-ed-pill{position:static}
.kk-ed-back{display:inline-flex;align-items:center;gap:8px;padding:14px 20px;border-radius:999px;border:2px solid #1c1633;background:#fff;color:#1c1633;font-size:16px;font-weight:800;text-decoration:none;box-shadow:0 0 0 3px rgba(255,255,255,.7),0 12px 32px rgba(0,0,0,.4);transition:background-color .18s ease,transform .18s ease;animation:kk-ed-in .5s cubic-bezier(.2,.8,.2,1) .06s both}
.kk-ed-back:hover{background:#f1eeff;transform:translateY(-2px)}
.kk-ed-design{position:relative}
.kk-ed-design__menu{position:absolute;left:0;bottom:calc(100% + 10px);width:min(380px,calc(100vw - 32px));max-height:min(520px,calc(100vh - 120px));overflow:auto;display:flex;flex-direction:column;gap:2px;padding:10px;border-radius:18px;border:2px solid #1c1633;background:#fff;color:#1c1633;box-shadow:0 18px 48px rgba(0,0,0,.4);font-size:15px;animation:kk-ed-in .25s cubic-bezier(.2,.8,.2,1) both}
.kk-ed-design__menu p{margin:4px 8px 8px;font-size:13.5px;line-height:1.4;color:#4a4468}
.kk-ed-design__menu p[role=alert]{color:#a4161a;font-weight:700}
.kk-ed-design__menu button{display:block;width:100%;text-align:left;padding:9px 12px;border:0;border-radius:12px;background:none;color:inherit;font:inherit;cursor:pointer}
.kk-ed-design__menu button:hover:not(:disabled),.kk-ed-design__menu button:focus-visible{background:#f1eeff;outline:none}
.kk-ed-design__menu button[aria-current=true]{background:#1c1633;color:#fff}
.kk-ed-design__menu button:disabled{opacity:.6;cursor:default}
.kk-ed-design__menu b{display:block;font-weight:800}
.kk-ed-design__menu small{display:block;font-size:13px;opacity:.8;line-height:1.35}
@media (prefers-reduced-motion:reduce){.kk-ed-design__menu{animation:none}}
.kk-ed-back:focus-visible{outline:3px solid #ffb08a;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.kk-ed-back{animation:none;transition:none}.kk-ed-back:hover{transform:none}}
@keyframes kk-ed-in{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.kk-ed-pill{animation:none;transition:none}.kk-ed-pill:hover{transform:none}}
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
  .kk-ed-plus{position:absolute;left:50%;z-index:2147482100;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:999px;border:2px solid #fff;background:#7c5cff;color:#fff;font-size:13.5px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.28);white-space:nowrap}
.kk-ed-plus:hover,.kk-ed-plus[aria-expanded=true]{background:#5b3fd9}
.kk-ed-menu{position:absolute;left:50%;z-index:2147482700;transform:translateX(-50%);width:min(340px,calc(100vw - 24px));padding:8px;border-radius:14px;background:#1c1633;color:#fff;box-shadow:0 12px 34px rgba(0,0,0,.4);display:grid;gap:2px}
.kk-ed-menu button{display:grid;gap:2px;text-align:left;padding:10px 12px;border:0;border-radius:9px;background:transparent;color:#fff;font-size:14.5px}
.kk-ed-menu button:hover,.kk-ed-menu button:focus-visible{background:rgba(255,255,255,.14);outline:0}
.kk-ed-menu button b{font-size:15px}
.kk-ed-menu button span{color:#cfc8e8;font-size:13px}
.kk-ed-menu p{margin:0;padding:8px 12px;color:#cfc8e8;font-size:13.5px}
.kk-ed-tool .kk-ed-sep{width:1px;height:22px;background:rgba(255,255,255,.25);margin:0 4px;padding:0}
.kk-ed-tool .kk-ed-danger{color:#ffb4a6}
.kk-ed-shade{position:fixed;inset:0;z-index:2147483100;background:rgba(18,14,36,.45)}
.kk-ed-form{position:fixed;top:0;right:0;bottom:0;z-index:2147483200;width:min(440px,100vw);display:flex;flex-direction:column;background:#fff;color:#1c1633;box-shadow:-12px 0 40px rgba(0,0,0,.3);font-size:15px}
.kk-ed-form header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid #e2dcf3}
.kk-ed-form header h2{margin:0;font-size:19px;font-weight:800;color:#1c1633}
.kk-ed-form .kk-ed-x{border:0;background:transparent;font-size:24px;line-height:1;padding:6px 10px;border-radius:8px;color:#1c1633}
.kk-ed-form .kk-ed-x:hover{background:#f3f0fb}
.kk-ed-form .kk-ed-fields{flex:1;overflow:auto;padding:18px 20px;display:grid;gap:16px;align-content:start}
.kk-ed-form label,.kk-ed-form fieldset{display:grid;gap:6px;font-weight:700;font-size:14.5px;border:0;padding:0;margin:0;min-width:0}
.kk-ed-form legend{padding:0;margin-bottom:6px;font-weight:700}
.kk-ed-form small{font-weight:400;color:#5d5876;font-size:13.5px}
.kk-ed-form input[type=text],.kk-ed-form input[type=url],.kk-ed-form textarea,.kk-ed-form select{width:100%;padding:11px 12px;border:1.5px solid #cfc8e8;border-radius:10px;font-size:16px;font-weight:400;color:#1c1633;background:#fff}
.kk-ed-form textarea{min-height:120px;resize:vertical;line-height:1.5}
.kk-ed-form input:focus-visible,.kk-ed-form textarea:focus-visible,.kk-ed-form select:focus-visible{outline:3px solid #7c5cff;outline-offset:1px;border-color:#7c5cff}
.kk-ed-form .kk-ed-row{display:flex;flex-wrap:wrap;gap:8px}
.kk-ed-form .kk-ed-opt{padding:9px 14px;border-radius:999px;border:1.5px solid #cfc8e8;background:#fff;color:#1c1633;font-weight:700;font-size:14px}
.kk-ed-form .kk-ed-opt[aria-pressed=true]{background:#1c1633;border-color:#1c1633;color:#fff}
.kk-ed-form .kk-ed-photo{display:grid;grid-template-columns:84px 1fr auto;gap:10px;align-items:center;padding:8px;border:1.5px solid #e2dcf3;border-radius:12px}
.kk-ed-form .kk-ed-photo img{width:84px;height:63px;object-fit:cover;border-radius:8px;background:#f3f0fb;cursor:default;outline:0}
.kk-ed-form .kk-ed-qa{display:grid;gap:8px;padding:12px;border:1.5px solid #e2dcf3;border-radius:12px}
.kk-ed-form .kk-ed-link{border:0;background:transparent;color:#5b3fd9;font-weight:700;padding:4px 0;justify-self:start;text-decoration:underline}
.kk-ed-form .kk-ed-link--red{color:#b42318}
.kk-ed-form .kk-ed-page{display:grid;gap:8px;padding:12px;border:1.5px solid #e2dcf3;border-radius:12px}
.kk-ed-form .kk-ed-page[data-here=true]{border-color:#7c5cff;background:#f7f5ff}
.kk-ed-form .kk-ed-page b{font-size:16px}
.kk-ed-form .kk-ed-page code{font:500 13.5px/1.3 ui-monospace,Menlo,monospace;color:#5d5876}
.kk-ed-form .kk-ed-mini{padding:7px 12px;border-radius:999px;border:1.5px solid #cfc8e8;background:#fff;color:#1c1633;font-weight:700;font-size:13.5px;text-decoration:none}
.kk-ed-form .kk-ed-mini:disabled{opacity:.4;cursor:default}
.kk-ed-form .kk-ed-mini--red{color:#b42318;border-color:#f0c4be}
.kk-ed-lineai{position:absolute;z-index:2147482800;width:340px;max-width:calc(100vw - 24px)}
.kk-ed-lineai .kk-ed-ai{margin-top:0;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.kk-ed-lineai .kk-ed-aibox{margin-top:0;box-shadow:0 10px 30px rgba(0,0,0,.3)}
.kk-ed-form footer{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:14px 20px;border-top:1px solid #e2dcf3}
.kk-ed-form .kk-ed-save{padding:12px 22px;border-radius:999px;border:0;background:#1c1633;color:#fff;font-weight:700;font-size:15px}
.kk-ed-form .kk-ed-save:disabled{opacity:.5;cursor:default}
.kk-ed-form .kk-ed-cancel{padding:12px 18px;border-radius:999px;border:1.5px solid #cfc8e8;background:#fff;color:#1c1633;font-weight:700;font-size:15px}
.kk-ed-form .kk-ed-msg{flex-basis:100%;margin:0;color:#b42318;font-weight:700;font-size:14px}
html.kk-editing body{padding-bottom:120px}
html.kk-editing [data-kk-line]{outline:1.5px dashed rgba(124,92,255,.55);outline-offset:3px;border-radius:3px;cursor:text;min-width:1ch}
html.kk-editing [data-kk-line]:hover{outline:2px solid #7c5cff;background:rgba(124,92,255,.10)}
html.kk-editing [data-kk-line]:focus{outline:3px solid #7c5cff;background:rgba(255,255,255,.92);color:#1c1633;-webkit-text-fill-color:#1c1633;text-shadow:none}
html.kk-editing [data-kk-line].kk-changed{outline-color:#1f9d61}
html.kk-editing img{cursor:pointer}
html.kk-editing img:hover{outline:3px solid #7c5cff;outline-offset:-3px}
@media (max-width:640px){.kk-ed-tool span{display:none}.kk-ed-bar{padding:10px 12px}.kk-ed-bar .kk-ed-grow{flex-basis:100%}}
/* Words panel: the page's lines as a list of boxes down the right side. */
.kk-ed-words{position:fixed;top:0;right:0;bottom:0;z-index:2147482950;width:min(400px,100vw);display:flex;flex-direction:column;background:#fff;color:#1c1633;box-shadow:-12px 0 40px rgba(18,14,36,.28);font-size:15px;animation:kk-ed-slide .34s cubic-bezier(.2,.8,.2,1) both}
.kk-ed-words header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 18px 12px;border-bottom:1px solid #e2dcf3}
.kk-ed-words h2{margin:0;font-size:20px;font-weight:800;color:#1c1633;letter-spacing:-.01em;text-transform:none}
.kk-ed-words header p{margin:4px 0 0;font-size:14px;line-height:1.4;color:#5d5876}
.kk-ed-words .kk-ed-x{flex:none;border:0;background:#f3f0fb;font-size:22px;line-height:1;width:40px;height:40px;border-radius:50%;color:#1c1633;cursor:pointer;transition:background-color .18s ease}
.kk-ed-words .kk-ed-x:hover{background:#e2dcf3}
.kk-ed-words__find{padding:12px 18px;border-bottom:1px solid #efecf7}
.kk-ed-words__find input{width:100%;padding:11px 14px;border:1.5px solid #cfc8e8;border-radius:10px;font-size:16px;color:#1c1633;background:#fff}
.kk-ed-words__find input:focus,.kk-ed-words textarea:focus{outline:0;border-color:#5b3fd9;box-shadow:0 0 0 3px rgba(124,92,255,.22)}
.kk-ed-words__list{flex:1;overflow:auto;padding:6px 18px 170px}
.kk-ed-words__list h3{position:sticky;top:0;margin:0 -18px;padding:12px 18px 8px;background:#fff;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#4a31c4;z-index:1}
.kk-ed-words label{display:grid;gap:5px;margin:0 0 14px;padding-left:10px;border-left:3px solid transparent}
.kk-ed-words label.is-changed{border-left-color:#1f9d61}
.kk-ed-words label>span{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:700;color:#5d5876}
.kk-ed-words label>span button{border:0;background:none;padding:0;font:inherit;font-weight:800;color:#4a31c4;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.kk-ed-words textarea{width:100%;min-height:44px;padding:10px 12px;border:1.5px solid #cfc8e8;border-radius:10px;font:inherit;font-size:16px;line-height:1.4;color:#1c1633;background:#fff;resize:vertical}
.kk-ed-words__none{margin:18px 0;color:#5d5876}
html.kk-editing [data-kk-line].kk-pointed{outline:3px solid #ff8a5b!important;outline-offset:4px;background:rgba(255,138,91,.16)}
@media (min-width:1000px){html.kk-words-open body{margin-right:400px}html.kk-words-open .kk-ed-bar{right:400px}}
@media (prefers-reduced-motion:reduce){.kk-ed-words{animation:none}}
/* The editor moves into place so it is clear what just opened: the bar rises, side panels slide in, menus ease in. */
.kk-ed-bar{animation:kk-ed-rise .32s cubic-bezier(.2,.8,.2,1) both}
.kk-ed-form{animation:kk-ed-slide .34s cubic-bezier(.2,.8,.2,1) both}
.kk-ed-shade{animation:kk-ed-fade .25s ease both}
.kk-ed-pic,.kk-ed-tool{animation:kk-ed-fade .2s ease both}
.kk-ed-btn,.kk-ed-chip,.kk-ed-tool button,.kk-ed-menu button,.kk-ed-form .kk-ed-x,.kk-ed-form .kk-ed-cancel{transition:background-color .18s ease,border-color .18s ease,color .18s ease,transform .18s ease}
.kk-ed-btn:hover:not(:disabled){transform:translateY(-1px)}
.kk-ed-btn:active:not(:disabled){transform:scale(.97)}
@keyframes kk-ed-rise{from{transform:translateY(100%)}to{transform:none}}
@keyframes kk-ed-slide{from{transform:translateX(100%)}to{transform:none}}
@keyframes kk-ed-fade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.kk-ed-bar,.kk-ed-form,.kk-ed-shade,.kk-ed-pic,.kk-ed-tool{animation:none}.kk-ed-btn,.kk-ed-chip,.kk-ed-tool button,.kk-ed-menu button{transition:none}.kk-ed-btn:hover:not(:disabled),.kk-ed-btn:active:not(:disabled){transform:none}}
`,
    [],
  )

  if (!on)
    return (
      <div className="kk-ed">
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <div className="kk-ed-dock">
          <a className="kk-ed-back" href={admin}>
            <span aria-hidden="true">←</span> Back to dashboard
          </a>
          {ready && (
            <button
              type="button"
              className="kk-ed-back"
              onClick={() => {
                openPanel(true)
                setOn(true)
              }}
            >
              <span aria-hidden="true">☰</span> Text editor
            </button>
          )}
          {ready && <DesignSwitch design={design} />}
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
            <div className="kk-ed-tool" style={{ top: r.top + 10 }} role="group" aria-label={`${title(r.key)} section`}>
              {r.first ? (
                <span style={{ paddingLeft: 10 }}>{here ? 'Page heading' : title(r.key)} · stays first</span>
              ) : (
                <>
                  <button
                    type="button"
                    className="kk-ed-grip"
                    draggable
                    aria-label={`Drag to move the ${title(r.key)} section`}
                    title="Drag to move"
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', r.key)
                      setDrag({ key: r.key, at: null, before: null })
                    }}
                  >
                    ⠿
                  </button>
                  <span>{title(r.key)}</span>
                  <button type="button" aria-label={`Move ${title(r.key)} up`} title="Move up" disabled={i <= 0} onClick={() => move(r.key, -1)}>
                    ↑
                  </button>
                  <button type="button" aria-label={`Move ${title(r.key)} down`} title="Move down" disabled={i === live.length - 1} onClick={() => move(r.key, 1)}>
                    ↓
                  </button>
                  {!here && (
                    <button type="button" aria-label={`Hide the ${title(r.key)} section`} onClick={() => hide(r.key)}>
                      Hide
                    </button>
                  )}
                  {blockOf(r.key) && (
                    <>
                      <i className="kk-ed-sep" aria-hidden="true" />
                      <button type="button" disabled={busy} onClick={() => (setError(''), setForm({ block: blockOf(r.key)!, isNew: false }))}>
                        Edit
                      </button>
                      <button type="button" disabled={busy || blocks.length >= MAX_BLOCKS} title="Make a copy below this one" onClick={() => copyBlock(r.key)}>
                        Copy
                      </button>
                      {removing === r.key ? (
                        <>
                          <button type="button" className="kk-ed-danger" disabled={busy} onClick={() => removeBlock(r.key)}>
                            Yes, remove
                          </button>
                          <button type="button" onClick={() => setRemoving(null)}>
                            Keep
                          </button>
                        </>
                      ) : (
                        <button type="button" className="kk-ed-danger" disabled={busy} onClick={() => setRemoving(r.key)}>
                          Remove
                        </button>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
            <button type="button" className="kk-ed-plus" style={{ top: r.top + r.height }} aria-expanded={adding === r.key} onClick={() => setAdding(adding === r.key ? null : r.key)}>
              <span aria-hidden="true">+</span> Add a section
            </button>
            {adding === r.key && (
              <div className="kk-ed-menu" style={{ top: r.top + r.height + 24 }} role="menu" aria-label="Kinds of section">
                {blocks.length >= MAX_BLOCKS ? (
                  <p>This page has {MAX_BLOCKS} added sections, which is the most it can hold. Remove one to add another.</p>
                ) : (
                  BLOCK_KINDS.map((k) => (
                    <button key={k.type} type="button" role="menuitem" onClick={() => (setError(''), startAdd(k.type, r.first ? '' : r.key))}>
                      <b>{k.label}</b>
                      <span>{k.hint}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </React.Fragment>
        )
      })}
      {aiLine && (
        <div className="kk-ed-lineai" style={{ top: aiLine.top, left: aiLine.left }}>
          <Writer
            key={aiLine.el.dataset.kkLine}
            kind="line"
            getText={() => squash(aiLine.el.innerText)}
            onUse={(t) => {
              aiLine.el.textContent = squash(t)
              aiLine.el.dispatchEvent(new Event('input', { bubbles: true }))
              setAiLine(null)
              measure()
            }}
            onClose={() => setAiLine(null)}
          />
        </div>
      )}
      {panel && <WordsPanel onClose={() => openPanel(false)} nameOf={title} />}
      {managing && (
        <>
          <div className="kk-ed-shade" onClick={() => !busy && setManaging(false)} />
          <PagesPanel pages={pages} here={here} ai={canAI} canPages={canPages} limit={pageLimit} busy={busy} error={error} onSave={savePages} onClose={() => (setError(''), setManaging(false))} />
        </>
      )}
      {form && (
        <>
          <div className="kk-ed-shade" onClick={() => !busy && setForm(null)} />
          <BlockForm key={form.block.id} start={form.block} isNew={form.isNew} ai={canAI} busy={busy} error={error} count={count} loadMedia={allMedia} onSave={saveBlock} onCancel={() => (setError(''), setForm(null))} />
        </>
      )}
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
          {pic.state === 'sample' && pic.el.src.startsWith('data:image/svg') && (
            <span>
              There is no photo here yet, so the name shows in your colors instead. To add one, open this item in your dashboard (<a href={`${admin}/collections/events`}>Events</a>, <a href={`${admin}/collections/ministries`}>Ministries</a> or <a href={`${admin}/collections/articles`}>Articles</a>) and upload a photo there.
            </span>
          )}
          {pic.state === 'sample' && !pic.el.src.startsWith('data:image/svg') && (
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
        <a className="kk-ed-btn" href={admin} title="Leave the editor and go back to your dashboard">
          <span aria-hidden="true">←</span> Back to dashboard
        </a>
        <b>Editing</b>
        <span className="kk-ed-grow">
          {count
            ? `${count} unsaved ${count === 1 ? 'change' : 'changes'}.`
            : photoChanged
              ? 'Photo replaced. Press Done to see it everywhere it is used.'
              : here
                ? `Editing the page “${here.title}”. Use “Add a section” to build it, and Pages to rename it or change the menu.`
                : 'Click any line to rewrite it. Drag ⠿ to move a section. Click a photo to replace it.'}
        </span>
        {(canPages || pages.length > 0) && (
          <button type="button" className="kk-ed-btn" onClick={() => (count ? setError('Save or discard your changes before managing pages.') : (setError(''), setManaging(true)))}>
            Pages{pages.length ? ` (${pages.length})` : ''}
          </button>
        )}
        {bannerOpen && <BannerPanel onClose={() => setBannerOpen(false)} onSaved={reload} />}
        {!here && (
          <button type="button" className="kk-ed-btn" aria-expanded={bannerOpen} onClick={() => setBannerOpen((o) => !o)} title="The announcement across the top of your site, and the day it should turn itself off.">
            Top banner
          </button>
        )}
        {band !== null && !here && (
          <button type="button" className="kk-ed-btn" aria-pressed={band} disabled={busy} title="The band of words that scrolls across this design. Off leaves a still page." onClick={() => (count ? setError('Save or discard your changes before switching the scrolling band.') : setBand(!band))}>
            Scrolling band: {band ? 'On' : 'Off'}
          </button>
        )}
        <button type="button" className="kk-ed-btn" aria-pressed={panel} onClick={() => openPanel(!panel)} title="Every line on this page as a list of boxes down the side">
          {panel ? 'Close the text editor' : 'Text editor'}
        </button>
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
        <button type="button" className="kk-ed-btn kk-ed-btn--go" disabled={busy || !count} onClick={() => save()}>
          {busy ? 'Saving…' : 'Save'}
        </button>
        {hidden.length > 0 && (
          <div className="kk-ed-hid">
            Switched off:
            {hidden.map((k) => (
              <button key={k} type="button" className="kk-ed-chip" onClick={() => show(k)}>
                {title(k)} · show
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

/* ---------- the form for one added section ---------- */
type Shot = { url: string; alt: string; was: string }
const TONES: Array<[NonNullable<Block['tone']>, string]> = [
  ['plain', 'Page color'],
  ['tint', 'Soft tint'],
  ['dark', 'Dark'],
]

function BlockForm({
  start,
  isNew,
  ai,
  busy,
  error,
  count,
  loadMedia,
  onSave,
  onCancel,
}: {
  start: Block
  isNew: boolean
  /** Embark: offer "Help me write" under each piece of text. */
  ai: boolean
  busy: boolean
  error: string
  count: number
  loadMedia: () => Promise<MediaDoc[]>
  onSave: (b: Block) => Promise<void>
  onCancel: () => void
}) {
  const [b, setB] = useState<Block>(start)
  const [shots, setShots] = useState<Record<string, Shot>>({})
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')
  const firstBox = useRef<HTMLInputElement>(null)
  const one = useRef<HTMLInputElement>(null)
  const many = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Block>) => (setMsg(''), setB((p) => ({ ...p, ...patch })))
  const kind = labelOf(b.type)

  useEffect(() => {
    firstBox.current?.focus()
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', esc)
    // Photos already in this section: look up their pictures.
    const ids = [start.photo, ...(start.photos ?? []), ...(start.people ?? []).map((p) => p.photo)].filter((id) => id != null && id !== '').map(String)
    if (ids.length)
      loadMedia()
        .then((docs) => {
          const found: Record<string, Shot> = {}
          for (const d of docs) if (ids.includes(String(d.id))) found[String(d.id)] = { url: d.sizes?.card?.url || d.url || '', alt: d.alt ?? '', was: d.alt ?? '' }
          setShots((p) => ({ ...found, ...p }))
        })
        .catch(() => null)
    return () => document.removeEventListener('keydown', esc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function upload(files: FileList | null, single: boolean) {
    const room = single ? 1 : MAX_GALLERY - (b.photos ?? []).length
    const picked = [...(files ?? [])].slice(0, Math.max(0, room))
    if (!picked.length) return
    setUploading(true)
    setMsg('')
    try {
      for (const f of picked) {
        const body = new FormData()
        body.append('file', await shrink(f))
        body.append('_payload', JSON.stringify({ alt: 'Photo', spot: 'library' }))
        const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
        const j = await res.json().catch(() => null)
        if (!res.ok || !j?.doc?.id) throw new Error()
        const d = j.doc as MediaDoc
        setShots((p) => ({ ...p, [String(d.id)]: { url: d.sizes?.card?.url || d.url || '', alt: '', was: 'Photo' } }))
        if (single) setB((p) => ({ ...p, photo: d.id }))
        else setB((p) => ({ ...p, photos: [...(p.photos ?? []), d.id].slice(0, MAX_GALLERY) }))
      }
    } catch {
      setMsg('That photo could not be uploaded. Try a JPG or PNG.')
    } finally {
      setUploading(false)
    }
  }

  /** One person's photo. */
  async function uploadFace(i: number, file: File | undefined) {
    if (!file) return
    setUploading(true)
    setMsg('')
    try {
      const body = new FormData()
      body.append('file', await shrink(file))
      body.append('_payload', JSON.stringify({ alt: (b.people ?? [])[i]?.name?.trim() || 'Photo', spot: 'library' }))
      const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
      const j = await res.json().catch(() => null)
      if (!res.ok || !j?.doc?.id) throw new Error()
      const d = j.doc as MediaDoc
      setShots((p) => ({ ...p, [String(d.id)]: { url: d.sizes?.card?.url || d.url || '', alt: d.alt ?? '', was: d.alt ?? '' } }))
      setB((p) => ({ ...p, people: (p.people ?? []).map((x, n) => (n === i ? { ...x, photo: d.id } : x)) }))
    } catch {
      setMsg('That photo could not be uploaded. Try a JPG or PNG.')
    } finally {
      setUploading(false)
    }
  }
  const setPerson = (i: number, patch: { name?: string; role?: string; photo?: string | number | null }) => set({ people: (b.people ?? []).map((x, n) => (n === i ? { ...x, ...patch } : x)) })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const items = (b.items ?? []).filter((i) => i.q.trim() && i.a.trim())
    if (b.type === 'text' && !b.heading?.trim() && !b.body?.trim()) return setMsg('Add a heading or some text.')
    if (b.type === 'photoText' && !b.heading?.trim() && !b.body?.trim() && !b.photo) return setMsg('Add a photo, a heading or some text.')
    if (b.type === 'banner' && !b.heading?.trim()) return setMsg('Add the line people should read.')
    if ((b.type === 'banner' || b.type === 'photoText') && b.label?.trim() && !safeLink(b.link)) return setMsg('Add where the button goes: a web address, or a page on your site like /give.')
    if (b.type === 'banner' && !b.label?.trim()) return setMsg('Add the words for the button.')
    if (b.type === 'gallery' && !(b.photos ?? []).length) return setMsg('Add at least one photo.')
    if (b.type === 'video' && !videoEmbed(b.url)) return setMsg('Paste the link to a YouTube or Vimeo video.')
    if (b.type === 'faq' && !items.length) return setMsg('Add at least one question with its answer.')
    const people = (b.people ?? []).filter((x) => x.name.trim() || x.photo)
    if (b.type === 'people' && !people.length) return setMsg('Add at least one person: a name, a photo, or both.')
    // Photo descriptions are kept with the photo, so they follow it wherever it is used.
    const used = [b.photo, ...(b.photos ?? [])].filter((id) => id != null && id !== '').map(String)
    // A person's photo is described by their name.
    for (const x of people) if (x.photo && x.name.trim()) await fetch(`/api/media/${x.photo}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alt: x.name.trim() }) }).catch(() => null)
    for (const id of used) {
      const s = shots[id]
      const alt = s?.alt.trim() || ''
      if (s && alt !== s.was && (alt || s.was === 'Photo'))
        await fetch(`/api/media/${id}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alt: alt || b.heading?.trim() || 'Photo' }) }).catch(() => null)
    }
    await onSave({ ...b, items, people })
  }

  const photoRow = (id: string | number, drop: () => void) => {
    const s = shots[String(id)]
    return (
      <div className="kk-ed-photo" key={String(id)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {s?.url ? <img src={s.url} alt="" /> : <span />}
        <label>
          <small>What is in this photo? (read aloud to people who cannot see it)</small>
          <input type="text" value={s?.alt ?? ''} maxLength={200} onChange={(e) => setShots((p) => ({ ...p, [String(id)]: { url: s?.url ?? '', was: s?.was ?? '', alt: e.target.value } }))} />
        </label>
        <button type="button" className="kk-ed-link kk-ed-link--red" onClick={drop}>
          Take out
        </button>
      </div>
    )
  }

  return (
    <form className="kk-ed-form" role="dialog" aria-modal="true" aria-label={`${isNew ? 'Add' : 'Edit'}: ${kind}`} onSubmit={submit}>
      <header>
        <h2>{isNew ? `Add: ${kind}` : `Edit: ${kind}`}</h2>
        <button type="button" className="kk-ed-x" aria-label="Close without saving" onClick={onCancel}>
          ×
        </button>
      </header>
      <div className="kk-ed-fields">
        <label>
          {b.type === 'banner' ? 'The line people read' : 'Heading'}
          {b.type !== 'banner' && <small>Optional.</small>}
          <input ref={firstBox} type="text" value={b.heading ?? ''} maxLength={160} onChange={(e) => set({ heading: e.target.value })} />
        </label>
        {ai && <Writer kind="heading" getText={() => b.heading ?? ''} onUse={(t) => set({ heading: squash(t).slice(0, 160) })} />}

        {(b.type === 'text' || b.type === 'photoText' || b.type === 'banner') && (
          <>
            <label>
              {b.type === 'banner' ? 'A second, smaller line' : 'Text'}
            <small>{b.type === 'banner' ? 'Optional.' : 'Leave an empty line between paragraphs.'}</small>
            <textarea value={b.body ?? ''} maxLength={4000} style={b.type === 'banner' ? { minHeight: 70 } : undefined} onChange={(e) => set({ body: e.target.value })} />
            </label>
            {ai && <Writer kind="text" getText={() => b.body ?? ''} onUse={(t) => set({ body: t.slice(0, 4000) })} />}
          </>
        )}

        {b.type === 'photoText' && (
          <fieldset>
            <legend>Photo</legend>
            {b.photo ? photoRow(b.photo, () => set({ photo: null })) : <small>No photo yet. The text fills the section until you add one.</small>}
            <button type="button" className="kk-ed-cancel" style={{ justifySelf: 'start' }} disabled={uploading} onClick={() => one.current?.click()}>
              {uploading ? 'Uploading…' : b.photo ? 'Choose a different photo' : 'Choose a photo'}
            </button>
            <input ref={one} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (upload(e.target.files, true), (e.target.value = ''))} />
            <div className="kk-ed-row" role="group" aria-label="Which side the photo sits on">
              {(['left', 'right'] as const).map((side) => (
                <button key={side} type="button" className="kk-ed-opt" aria-pressed={(b.side ?? 'left') === side} onClick={() => set({ side })}>
                  Photo on the {side}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {b.type === 'gallery' && (
          <fieldset>
            <legend>
              Photos ({(b.photos ?? []).length} of {MAX_GALLERY})
            </legend>
            {(b.photos ?? []).map((id) => photoRow(id, () => set({ photos: (b.photos ?? []).filter((x) => x !== id) })))}
            {(b.photos ?? []).length < MAX_GALLERY && (
              <button type="button" className="kk-ed-cancel" style={{ justifySelf: 'start' }} disabled={uploading} onClick={() => many.current?.click()}>
                {uploading ? 'Uploading…' : 'Add photos'}
              </button>
            )}
            <input ref={many} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => (upload(e.target.files, false), (e.target.value = ''))} />
          </fieldset>
        )}

        {b.type === 'people' && (
          <fieldset>
            <legend>
              People ({(b.people ?? []).length} of {MAX_PEOPLE})
            </legend>
            {(b.people ?? []).map((person, i) => {
              const s = person.photo != null ? shots[String(person.photo)] : undefined
              return (
                <div className="kk-ed-qa" key={i}>
                  <div className="kk-ed-photo" style={{ gridTemplateColumns: '84px 1fr' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {s?.url ? <img src={s.url} alt="" style={{ height: 105 }} /> : <span style={{ width: 84, height: 105, borderRadius: 8, background: '#f3f0fb', display: 'block' }} />}
                    <div style={{ display: 'grid', gap: 8 }}>
                      <label>
                        Name
                        <input type="text" value={person.name} maxLength={80} onChange={(e) => setPerson(i, { name: e.target.value })} />
                      </label>
                      <label>
                        Role
                        <input type="text" value={person.role ?? ''} maxLength={80} placeholder="e.g. Youth Pastor" onChange={(e) => setPerson(i, { role: e.target.value })} />
                      </label>
                    </div>
                  </div>
                  <div className="kk-ed-row">
                    <label className="kk-ed-mini" style={{ cursor: 'pointer', display: 'inline-block' }}>
                      {uploading ? 'Uploading…' : person.photo ? 'Change photo' : 'Add a photo'}
                      <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploading} onChange={(e) => (uploadFace(i, e.target.files?.[0]), (e.target.value = ''))} />
                    </label>
                    {person.photo && (
                      <button type="button" className="kk-ed-mini" onClick={() => setPerson(i, { photo: null })}>
                        Take out photo
                      </button>
                    )}
                    {(b.people ?? []).length > 1 && (
                      <button type="button" className="kk-ed-mini kk-ed-mini--red" onClick={() => set({ people: (b.people ?? []).filter((_, n) => n !== i) })}>
                        Remove person
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
            {(b.people ?? []).length < MAX_PEOPLE && (
              <button type="button" className="kk-ed-link" onClick={() => set({ people: [...(b.people ?? []), { name: '', role: '', photo: null }] })}>
                + Add another person
              </button>
            )}
            <small>Upright photos of faces work best. Without a photo, a person shows their initials.</small>
          </fieldset>
        )}

        {b.type === 'video' && (
          <label>
            Video link
            <small>Copy the address of a YouTube or Vimeo video and paste it here.</small>
            <input type="url" inputMode="url" value={b.url ?? ''} maxLength={500} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set({ url: e.target.value })} />
          </label>
        )}

        {(b.type === 'photoText' || b.type === 'banner') && (
          <>
            <label>
              Button words
              {b.type === 'photoText' && <small>Optional. Leave empty for no button.</small>}
              <input type="text" value={b.label ?? ''} maxLength={60} placeholder="e.g. Sign up" onChange={(e) => set({ label: e.target.value })} />
            </label>
            <label>
              Where the button goes
              <small>A web address, or a page on your site such as /give.</small>
              <input type="text" inputMode="url" value={b.link ?? ''} maxLength={500} placeholder="https://… or /give" onChange={(e) => set({ link: e.target.value })} />
            </label>
          </>
        )}

        {b.type === 'faq' && (
          <fieldset>
            <legend>Questions</legend>
            {(b.items ?? []).map((item, i) => (
              <div className="kk-ed-qa" key={i}>
                <label>
                  Question {i + 1}
                  <input type="text" value={item.q} maxLength={240} onChange={(e) => set({ items: (b.items ?? []).map((x, n) => (n === i ? { ...x, q: e.target.value } : x)) })} />
                </label>
                <label>
                  Answer
                  <textarea value={item.a} maxLength={2000} style={{ minHeight: 80 }} onChange={(e) => set({ items: (b.items ?? []).map((x, n) => (n === i ? { ...x, a: e.target.value } : x)) })} />
                </label>
                {ai && <Writer kind="answer" getText={() => item.a} onUse={(t) => set({ items: (b.items ?? []).map((x, n) => (n === i ? { ...x, a: t.slice(0, 2000) } : x)) })} />}
                {(b.items ?? []).length > 1 && (
                  <button type="button" className="kk-ed-link kk-ed-link--red" onClick={() => set({ items: (b.items ?? []).filter((_, n) => n !== i) })}>
                    Take out this question
                  </button>
                )}
              </div>
            ))}
            {(b.items ?? []).length < MAX_QUESTIONS && (
              <button type="button" className="kk-ed-link" onClick={() => set({ items: [...(b.items ?? []), { q: '', a: '' }] })}>
                + Add another question
              </button>
            )}
          </fieldset>
        )}

        <fieldset>
          <legend>Background</legend>
          <div className="kk-ed-row">
            {TONES.map(([tone, label]) => (
              <button key={tone} type="button" className="kk-ed-opt" aria-pressed={(b.tone ?? 'plain') === tone} onClick={() => set({ tone })}>
                {label}
              </button>
            ))}
          </div>
          <small>Colors and fonts come from your design, so the section matches the rest of your site.</small>
        </fieldset>
      </div>
      <footer>
        {(msg || error) && (
          <p className="kk-ed-msg" role="alert">
            {msg || error}
          </p>
        )}
        <button type="submit" className="kk-ed-save" disabled={busy || uploading}>
          {busy ? 'Saving…' : isNew ? 'Add to my page' : 'Save section'}
        </button>
        <button type="button" className="kk-ed-cancel" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <small style={{ flexBasis: '100%', color: '#5d5876' }}>
          Saves right away{count ? `, along with your ${count} other unsaved ${count === 1 ? 'change' : 'changes'}` : ''}. You can undo it from History.
        </small>
      </footer>
    </form>
  )
}

/* ---------- pages: add, rename, order in the menu, remove ---------- */
function PagesPanel({
  pages,
  here,
  ai,
  canPages,
  limit,
  busy,
  error,
  onSave,
  onClose,
}: {
  pages: SitePage[]
  here: SitePage | null
  /** Embark: offer "Help me write". */
  ai: boolean
  canPages: boolean
  limit: number | null
  busy: boolean
  error: string
  onSave: (pages: SitePage[], goTo?: string) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState('')
  /** The ready-made layout picked for a new page. */
  const [pick, setPick] = useState('blank')
  const layout = PAGE_LAYOUTS.find((l) => l.key === pick) ?? PAGE_LAYOUTS[0]
  const [edit, setEdit] = useState<{ id: string; title: string; slug: string; intro: string } | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const full = limit !== null && pages.length >= limit
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** An address nobody else has: /missions, then /missions-2. */
  const freeSlug = (want: string, mine?: string) => {
    const base = slugify(want) || 'page'
    const taken = (s: string) => RESERVED.has(s) || pages.some((p) => p.slug === s && p.id !== mine)
    let slug = base
    for (let n = 2; taken(slug); n++) slug = `${base.slice(0, 56)}-${n}`
    return slug
  }
  const addressProblem = (slug: string, mine: string) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return 'Use lowercase letters, numbers and dashes for the address, like our-story.'
    if (RESERVED.has(slug)) return `Your site already uses /${slug}. Pick a different address.`
    if (pages.some((p) => p.slug === slug && p.id !== mine)) return `Another page already uses /${slug}.`
    return ''
  }
  async function add(e: React.FormEvent) {
    e.preventDefault()
    const title = name.trim() || layout.title
    if (!title) return setMsg('Give the page a name.')
    // A page made from a layout holds wording to replace, so it stays out of the menu until the church puts it there.
    const page: SitePage = { id: newId(), title, slug: freeSlug(title), intro: layout.intro, menu: layout.key === 'blank', blocks: layout.blocks.map((b) => ({ ...b, id: newId() })) }
    await onSave([...pages, page], `/${page.slug}?edit=1`)
  }
  async function saveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!edit) return
    const title = edit.title.trim()
    const slug = edit.slug.trim().toLowerCase()
    if (!title) return setMsg('Give the page a name.')
    const problem = addressProblem(slug, edit.id)
    if (problem) return setMsg(problem)
    const next = pages.map((p) => (p.id === edit.id ? { ...p, title, slug, intro: edit.intro.trim() } : p))
    await onSave(next, here?.id === edit.id && here.slug !== slug ? `/${slug}` : undefined)
  }
  const move = (i: number, dir: -1 | 1) => {
    const next = [...pages]
    const [p] = next.splice(i, 1)
    next.splice(i + dir, 0, p)
    return onSave(next)
  }

  return (
    <div className="kk-ed-form" role="dialog" aria-modal="true" aria-label="Pages">
      <header>
        <h2>Pages</h2>
        <button type="button" className="kk-ed-x" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </header>
      <div className="kk-ed-fields">
        <small style={{ fontSize: 14.5 }}>
          {!canPages
            ? 'Adding pages comes with the Growth and Embark plans.'
            : limit === null
              ? `${pages.length} ${pages.length === 1 ? 'page' : 'pages'} added. Your plan has no limit.`
              : `${pages.length} of ${limit} pages used.`}{' '}
          Your home page and the pages that came with your design are not counted.
        </small>

        {pages.map((p, i) =>
          edit?.id === p.id ? (
            <form className="kk-ed-page" key={p.id} data-here={here?.id === p.id} onSubmit={saveEdit}>
              <label>
                Page name
                <small>Shown at the top of the page and in the menu.</small>
                <input type="text" value={edit.title} maxLength={80} autoFocus onChange={(e) => (setMsg(''), setEdit({ ...edit, title: e.target.value }))} />
              </label>
              <label>
                Address
                <small>What comes after your site’s address. Changing it breaks links people already have.</small>
                <input type="text" value={edit.slug} maxLength={60} onChange={(e) => (setMsg(''), setEdit({ ...edit, slug: e.target.value }))} />
              </label>
              <label>
                One line under the name
                <small>Optional.</small>
                <input type="text" value={edit.intro} maxLength={240} onChange={(e) => setEdit({ ...edit, intro: e.target.value })} />
              </label>
              {ai && <Writer kind="lede" about={`a page called “${edit.title}” on a church website`} getText={() => edit.intro} onUse={(t) => setEdit({ ...edit, intro: t.replace(/\s+/g, ' ').slice(0, 240) })} />}
              <div className="kk-ed-row">
                <button type="submit" className="kk-ed-save" disabled={busy}>
                  {busy ? 'Saving…' : 'Save'}
                </button>
                <button type="button" className="kk-ed-cancel" disabled={busy} onClick={() => (setMsg(''), setEdit(null))}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="kk-ed-page" key={p.id} data-here={here?.id === p.id}>
              <div>
                <b>{p.title}</b> {here?.id === p.id && <small>(you are here)</small>}
                <br />
                <code>/{p.slug}</code> <small>· {p.blocks.length} {p.blocks.length === 1 ? 'section' : 'sections'} · {p.menu ? 'in the menu' : 'not in the menu'}</small>
              </div>
              <div className="kk-ed-row">
                {here?.id !== p.id && (
                  <a className="kk-ed-mini" href={`/${p.slug}?edit=1`}>
                    Open
                  </a>
                )}
                <button type="button" className="kk-ed-mini" disabled={busy} onClick={() => (setMsg(''), setRemoving(null), setEdit({ id: p.id, title: p.title, slug: p.slug, intro: p.intro ?? '' }))}>
                  Rename
                </button>
                <button type="button" className="kk-ed-mini" disabled={busy} aria-pressed={p.menu} onClick={() => onSave(pages.map((x) => (x.id === p.id ? { ...x, menu: !x.menu } : x)))}>
                  {p.menu ? 'Take out of menu' : 'Put in menu'}
                </button>
                <button type="button" className="kk-ed-mini" disabled={busy || i === 0} aria-label={`Move ${p.title} earlier in the menu`} onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button type="button" className="kk-ed-mini" disabled={busy || i === pages.length - 1} aria-label={`Move ${p.title} later in the menu`} onClick={() => move(i, 1)}>
                  ↓
                </button>
                {removing === p.id ? (
                  <>
                    <button type="button" className="kk-ed-mini kk-ed-mini--red" disabled={busy} onClick={() => onSave(pages.filter((x) => x.id !== p.id), here?.id === p.id ? '/' : undefined)}>
                      Yes, delete the page
                    </button>
                    <button type="button" className="kk-ed-mini" onClick={() => setRemoving(null)}>
                      Keep
                    </button>
                  </>
                ) : (
                  <button type="button" className="kk-ed-mini kk-ed-mini--red" disabled={busy} onClick={() => setRemoving(p.id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          ),
        )}

        {canPages &&
          (full ? (
            <small style={{ fontSize: 14.5 }}>You have used all {limit} pages in the Growth plan. Delete one to add another, or move to Embark for as many as you need.</small>
          ) : (
            <form className="kk-ed-page" onSubmit={add}>
              <b>Add a page</b>
              <fieldset>
                <legend>Start from</legend>
                <div className="kk-ed-row">
                  {PAGE_LAYOUTS.map((l) => (
                    <button key={l.key} type="button" className="kk-ed-opt" aria-pressed={pick === l.key} onClick={() => (setMsg(''), setPick(l.key))}>
                      {l.label}
                    </button>
                  ))}
                </div>
                <small>
                  {layout.hint}
                  {layout.key !== 'blank' && ' It comes filled with wording to replace: lines in [square brackets] say what to write. It stays out of your menu until you put it there.'}
                </small>
              </fieldset>
              <label>
                Page name
                <input type="text" value={name} maxLength={80} placeholder={layout.title || 'Page name'} onChange={(e) => (setMsg(''), setName(e.target.value))} />
              </label>
              {(name.trim() || layout.title) && (
                <small>
                  Its address will be <code>/{freeSlug(name.trim() || layout.title)}</code>
                </small>
              )}
              <button type="submit" className="kk-ed-save" style={{ justifySelf: 'start' }} disabled={busy}>
                {busy ? 'Adding…' : 'Add page'}
              </button>
            </form>
          ))}
      </div>
      <footer>
        {(msg || error) && (
          <p className="kk-ed-msg" role="alert">
            {msg || error}
          </p>
        )}
        <button type="button" className="kk-ed-cancel" onClick={onClose}>
          Close
        </button>
        <small style={{ flex: '1 1 200px', color: '#5d5876' }}>Each change here saves right away. You can undo it from History.</small>
      </footer>
    </div>
  )
}


/**
 * The top banner, edited from the page itself: what it says, where its link goes, and the day it turns
 * itself off. A Christmas banner set to end on Dec 26 comes down on its own, even if nobody signs in.
 */
function BannerPanel({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<{ show: boolean; message: string; linkText: string; linkUrl: string; hideAfter: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => {
    fetch('/api/globals/announcement?depth=0', { credentials: 'include' })
      .then((r) => r.json())
      .then((a) => setF({ show: Boolean(a.show), message: a.message ?? '', linkText: a.linkText ?? '', linkUrl: a.linkUrl ?? '', hideAfter: a.hideAfter ? String(a.hideAfter).slice(0, 10) : '' }))
      .catch(() => setErr('The banner could not be opened. Please try again.'))
  }, [])
  const today = new Date().toISOString().slice(0, 10)
  const ended = Boolean(f?.hideAfter && f.hideAfter < today)
  async function save() {
    if (!f) return
    if (f.show && !f.message.trim()) return setErr('Type what the banner should say, or switch it off.')
    if (f.linkUrl.trim() && !/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(f.linkUrl.trim())) return setErr('The link should start with https:// or /.')
    setBusy(true)
    setErr('')
    try {
      const r = await fetch('/api/globals/announcement', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ show: f.show, message: f.message.trim(), linkText: f.linkText.trim(), linkUrl: f.linkUrl.trim(), hideAfter: f.hideAfter ? `${f.hideAfter}T12:00:00.000Z` : null }),
      })
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.errors?.[0]?.message || 'That could not be saved. Please try again.')
      onSaved()
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }
  const box: React.CSSProperties = { position: 'fixed', right: 16, bottom: 76, zIndex: 2147483600, width: 'min(380px, calc(100vw - 32px))', background: '#fff', color: '#1c1633', borderRadius: 16, boxShadow: '0 18px 50px rgba(0,0,0,.35)', padding: 18, font: '500 15px/1.4 system-ui, sans-serif', display: 'grid', gap: 10, textAlign: 'left' }
  const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', minHeight: 42, padding: '8px 12px', borderRadius: 10, border: '1px solid #c9c5d6', font: 'inherit', color: 'inherit', background: '#fff' }
  const lab: React.CSSProperties = { display: 'grid', gap: 4, fontWeight: 700, fontSize: 13 }
  return (
    <div role="dialog" aria-label="Top banner" style={box}>
      <b style={{ fontSize: 17 }}>Top banner</b>
      {!f ? (
        <span>{err || 'Opening…'}</span>
      ) : (
        <>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700 }}>
            <input type="checkbox" checked={f.show} onChange={(e) => setF({ ...f, show: e.target.checked })} /> Show the banner
          </label>
          <label style={lab}>
            What it says
            <textarea style={{ ...inp, minHeight: 64 }} maxLength={160} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Christmas Eve services at 4:00 and 6:00 PM." />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={lab}>
              Link words
              <input style={inp} value={f.linkText} onChange={(e) => setF({ ...f, linkText: e.target.value })} placeholder="Details" />
            </label>
            <label style={lab}>
              Link goes to
              <input style={inp} value={f.linkUrl} onChange={(e) => setF({ ...f, linkUrl: e.target.value })} placeholder="/#happening" />
            </label>
          </div>
          <label style={lab}>
            Turn itself off after
            <input style={inp} type="date" min={today} value={f.hideAfter} onChange={(e) => setF({ ...f, hideAfter: e.target.value })} />
            <span style={{ fontWeight: 500, color: '#5b5670' }}>
              {ended ? 'That day has passed, so the banner is hidden now. Pick a new day or clear the date to show it again.' : f.hideAfter ? 'The banner shows through that day, then comes down on its own.' : 'Optional. Leave empty to keep it up until you switch it off.'}
            </span>
          </label>
          {f.hideAfter && (
            <button type="button" onClick={() => setF({ ...f, hideAfter: '' })} style={{ justifySelf: 'start', background: 'none', border: 0, padding: 0, color: '#5b3fd9', font: 'inherit', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>
              Clear the date
            </button>
          )}
          {err && (
            <span role="alert" style={{ color: '#b42318', fontWeight: 700 }}>
              {err}
            </span>
          )}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} style={{ minHeight: 42, padding: '0 16px', borderRadius: 99, border: '1px solid #c9c5d6', background: '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer', color: 'inherit' }}>
              Close
            </button>
            <button type="button" disabled={busy} onClick={() => void save()} style={{ minHeight: 42, padding: '0 18px', borderRadius: 99, border: 0, background: '#5b3fd9', color: '#fff', font: 'inherit', fontWeight: 800, cursor: 'pointer' }}>
              {busy ? 'Saving…' : 'Save banner'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/** Signed-in staff looking at a page the editor is switched off for (the Spanish view): just the way back. */
/**
 * "Design": staff switch the whole site to another ready-made design without leaving it. The same setting as
 * Service Times & Contact, Website design, so the two always agree. Words, photos, events and sermons stay.
 */
function DesignSwitch({ design }: { design: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const now = LOOKS.find((l) => l.slug === design)
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const away = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', key)
    document.addEventListener('mousedown', away)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('mousedown', away)
    }
  }, [open])
  async function pick(slug: string) {
    if (slug === design) return setOpen(false)
    setBusy(slug)
    setError('')
    try {
      const r = await fetch('/api/globals/church-info', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ look: slug }) })
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.errors?.[0]?.message || 'The design could not be switched. Please try again.')
      // The homepage of the new design: page addresses differ from one design to the next.
      window.location.assign('/')
    } catch (e) {
      setError((e as Error).message)
      setBusy('')
    }
  }
  return (
    <div className="kk-ed-design" ref={box}>
      {open && (
        <div className="kk-ed-design__menu" id="kk-ed-designs" aria-label="Website design">
          <p>Pick any design. Your words, photos, events and sermons stay the same, and you can switch back any time.</p>
          {error && <p role="alert">{error}</p>}
          {LOOKS.map((l) => (
            <button key={l.slug} type="button" aria-current={l.slug === design ? 'true' : undefined} disabled={Boolean(busy)} onClick={() => pick(l.slug)}>
              <b>{busy === l.slug ? `Switching to ${l.name}…` : l.name}</b>
              <small>{l.blurb}</small>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="kk-ed-back" aria-expanded={open} aria-controls="kk-ed-designs" onClick={() => setOpen((o) => !o)}>
        <span aria-hidden="true">◐</span> Design{now ? `: ${now.name}` : ''}
      </button>
    </div>
  )
}

export function DashboardLink({ admin }: { admin: string }) {
  return (
    <a
      href={admin}
      style={{ position: 'fixed', left: 16, bottom: 16, zIndex: 2147483000, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 20px', borderRadius: 999, border: '2px solid #1c1633', background: '#fff', color: '#1c1633', fontSize: 16, fontWeight: 800, textDecoration: 'none', boxShadow: '0 0 0 3px rgba(255,255,255,.7), 0 12px 32px rgba(0,0,0,.4)' }}
    >
      <span aria-hidden="true">←</span> Back to dashboard
    </a>
  )
}

/**
 * "Text editor": every line on this page, top to bottom, as a box you can type in.
 * It is the same edit as clicking the line on the page: the page changes as you type, the change counts toward
 * Save, and Discard puts it back. For people who want to change the words without clicking around the page.
 */
type WordRow = { key: string; was: string; now: string; kind: string; group: string }

function WordsPanel({ onClose, nameOf }: { onClose: () => void; nameOf: (key: string) => string }) {
  const [rows, setRows] = useState<WordRow[]>([])
  const [find, setFind] = useState('')
  const typing = useRef<string | null>(null)

  const elOf = (key: string) => [...document.querySelectorAll<HTMLElement>('[data-kk-line]')].find((e) => e.dataset.kkLine === key && !e.closest('.kk-ed') && e.getClientRects().length > 0) ?? null

  const read = useCallback(() => {
    const seen = new Set<string>()
    const next: WordRow[] = []
    document.querySelectorAll<HTMLElement>('[data-kk-line]').forEach((el) => {
      const key = el.dataset.kkLine
      if (!key || seen.has(key) || el.closest('.kk-ed') || el.getClientRects().length === 0) return
      seen.add(key)
      const sec = el.closest<HTMLElement>('[data-kk-sec]')?.dataset.kkSec
      const group = sec ? nameOf(sec) : el.closest('footer') ? 'Footer' : el.closest('header, nav') ? 'Menu and top of the page' : 'Other words on this page'
      const kind = el.closest('h1, h2, h3, h4, h5, h6') ? 'Heading' : el.closest('a, button') ? 'Button or link' : 'Text'
      // textContent, not innerText: a heading styled in capitals should read the way it was typed.
      next.push({ key, was: el.dataset.kkWas ?? '', now: squash(el.textContent ?? ''), kind, group })
    })
    setRows((prev) => {
      // The box being typed in keeps exactly what was typed (the page trims spaces as you go).
      const keep = typing.current ? prev.find((r) => r.key === typing.current) : null
      return next.map((r) => (keep && r.key === keep.key ? { ...r, now: keep.now } : r))
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    document.documentElement.classList.add('kk-words-open')
    read()
    // Lines typed straight on the page, and lines that appear later (pop-ups, "load more"), show up in the list too.
    const t = window.setInterval(read, 1200)
    return () => {
      window.clearInterval(t)
      document.documentElement.classList.remove('kk-words-open')
      document.querySelectorAll('.kk-pointed').forEach((e) => e.classList.remove('kk-pointed'))
    }
  }, [read])

  const write = (key: string, value: string) => {
    const el = elOf(key)
    if (!el) return
    el.textContent = value
    // The editor listens for this, exactly as if the line had been typed on the page.
    el.dispatchEvent(new Event('input', { bubbles: true }))
    setRows((p) => p.map((r) => (r.key === key ? { ...r, now: value } : r)))
  }
  const point = (key: string, on: boolean) => {
    document.querySelectorAll('.kk-pointed').forEach((e) => e.classList.remove('kk-pointed'))
    const el = on ? elOf(key) : null
    if (!el) return
    el.classList.add('kk-pointed')
    el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const terms = find.toLowerCase().trim()
  const shown = terms ? rows.filter((r) => `${r.now} ${r.was} ${r.group}`.toLowerCase().includes(terms)) : rows
  const groups = [...new Set(shown.map((r) => r.group))]

  return (
    <aside className="kk-ed-words" aria-label="Text editor">
      <header>
        <div>
          <h2>Text editor</h2>
          <p>Every line on this page, top to bottom. Type in a box and the page changes as you type. Press Save at the bottom when you are done.</p>
        </div>
        <button type="button" className="kk-ed-x" onClick={onClose} aria-label="Close the text editor">
          ×
        </button>
      </header>
      <div className="kk-ed-words__find">
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a line, like “Plan your visit”" aria-label="Find a line" autoComplete="off" />
      </div>
      <div className="kk-ed-words__list">
        {shown.length === 0 && <p className="kk-ed-words__none">{rows.length ? 'No line matches that.' : 'No lines to edit on this page yet.'}</p>}
        {groups.map((g) => (
          <section key={g} aria-label={g}>
            <h3>{g}</h3>
            {shown
              .filter((r) => r.group === g)
              .map((r) => {
                const changed = squash(r.now) !== r.was && !!squash(r.now)
                return (
                  <label key={r.key} className={changed ? 'is-changed' : undefined}>
                    <span>
                      {r.kind}
                      {changed && (
                        <button type="button" onClick={() => write(r.key, r.was)}>
                          Put back
                        </button>
                      )}
                    </span>
                    <textarea
                      rows={r.now.length > 70 ? 3 : r.now.length > 34 ? 2 : 1}
                      value={r.now}
                      onFocus={() => {
                        typing.current = r.key
                        point(r.key, true)
                      }}
                      onBlur={() => {
                        typing.current = null
                        point(r.key, false)
                        // A line can't be left empty: it goes back to what it was.
                        if (!squash(r.now)) write(r.key, r.was)
                      }}
                      onChange={(e) => write(r.key, e.target.value.replace(/\n/g, ' '))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          ;(e.target as HTMLTextAreaElement).blur()
                        }
                      }}
                    />
                  </label>
                )
              })}
          </section>
        ))}
      </div>
    </aside>
  )
}
