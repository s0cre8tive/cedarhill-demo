'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLang } from '@/lib/LangClient'

/**
 * On every design and every page:
 * 1. The menu follows the visitor. Designs whose menu already sticks are left alone. Where it would scroll away
 *    (a menu built into the header photo, or the menu on the visit, give and other shared pages), it is pinned to
 *    the top once it leaves the screen, on a solid strip in that page's own color, and put back when they return.
 * 2. Long pages get a "Back to top" button, colored like that design's own buttons.
 */

/** Reads a browser color ("rgb(…)", "rgba(…)" or "color(srgb …)") as red, green, blue (0 to 255) and how solid it is. */
const parse = (c: string): [number, number, number, number] => {
  const srgb = c.match(/color\(srgb\s+([^)]+)\)/)
  if (srgb) {
    const p = srgb[1].split(/[\s/]+/).filter(Boolean).map(Number)
    return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]
  }
  const m = c.match(/rgba?\(([^)]+)\)/)
  if (!m) return [0, 0, 0, c === 'transparent' ? 0 : 1]
  const p = m[1].split(/[,/\s]+/).filter(Boolean).map(Number)
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]
}
const alpha = (c: string) => parse(c)[3]
const light = (c: string) => {
  const [r, g, b] = parse(c)
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.6
}

export function StickyTop() {
  const path = usePathname()
  const lang = useLang()
  const [show, setShow] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const doc = document.documentElement
    const nav = document.querySelector<HTMLElement>('.nav') ?? document.querySelector<HTMLElement>('body header')
    let pinned = false
    let spacer: HTMLElement | null = null
    let naturalTop = 0
    let hadPadding = ''
    let frame = 0

    /** The lowest edge of the menu, counting its contents: some menus are a zero-height strip with the bar inside. */
    const bottomOf = (el: HTMLElement) => {
      let b = el.getBoundingClientRect().bottom
      for (const c of Array.from(el.children)) b = Math.max(b, c.getBoundingClientRect().bottom)
      return b
    }
    /** The color the menu is sitting on: its own, or the nearest solid one behind it. */
    const backdrop = (el: HTMLElement) => {
      for (let e: HTMLElement | null = el; e && e !== document.body; e = e.parentElement) {
        const c = getComputedStyle(e).backgroundColor
        if (alpha(c) > 0.9) return c
      }
      return light(getComputedStyle(el).color) ? '#111' : '#fff'
    }

    const pin = () => {
      if (!nav || pinned) return
      const cs = getComputedStyle(nav)
      // A menu that slides itself away on purpose is that design's own behavior.
      if (cs.transform !== 'none') return
      const rect = nav.getBoundingClientRect()
      naturalTop = rect.top + window.scrollY
      if (cs.position !== 'absolute' && cs.position !== 'fixed') {
        spacer = document.createElement('div')
        spacer.setAttribute('aria-hidden', 'true')
        spacer.style.cssText = `height:${nav.offsetHeight}px;margin:${cs.marginTop} 0 ${cs.marginBottom};flex:none`
        nav.before(spacer)
      }
      nav.style.setProperty('--kk-pin-bg', backdrop(nav))
      nav.classList.add('kk-pin')
      if (alpha(cs.backgroundColor) <= 0.9) nav.classList.add('kk-pin--bare')
      hadPadding = doc.style.scrollPaddingTop
      if (!hadPadding) doc.style.scrollPaddingTop = `${nav.offsetHeight + 12}px`
      pinned = true
    }
    const unpin = () => {
      if (!nav || !pinned) return
      nav.classList.remove('kk-pin', 'kk-pin--bare')
      nav.style.removeProperty('--kk-pin-bg')
      spacer?.remove()
      spacer = null
      doc.style.scrollPaddingTop = hadPadding
      pinned = false
    }

    const check = () => {
      frame = 0
      const y = window.scrollY
      if (nav) {
        if (!pinned && y > 0 && bottomOf(nav) <= 0) pin()
        else if (pinned && (spacer ? spacer.getBoundingClientRect().top >= 0 : y <= naturalTop)) unpin()
      }
      // Only long pages get the button, and only once the visitor is well down the page.
      const long = doc.scrollHeight > window.innerHeight * 2
      setShow(long && y > window.innerHeight * 0.9)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }

    // The button takes the color and corner shape of the design's own main button.
    const style = () => {
      const b = btn.current
      if (!b) return
      // Of the buttons on the page, the filled one that stands out most from the page is the design's main button.
      const tallest = Array.from(document.body.children).reduce<Element>((t, e) => ((e as HTMLElement).offsetHeight > (t as HTMLElement).offsetHeight ? e : t), document.body)
      const page = parse(getComputedStyle(tallest).backgroundColor)
      const base = page[3] > 0.9 ? page : [255, 255, 255, 1]
      let model: HTMLElement | undefined
      let best = 60
      Array.from(document.querySelectorAll<HTMLElement>('.btn, a[class*="btn"], button[class*="btn"]'))
        .slice(0, 60)
        .forEach((e) => {
          if (e.closest('.kk-top, .pkgbar, [class^="kk-ed"]') || e.offsetParent === null) return
          // Some designs color a pill inside the button rather than the button itself.
          const filled = alpha(getComputedStyle(e).backgroundColor) > 0.9 ? e : e.querySelector<HTMLElement>(':scope > b, :scope > i, :scope > span')
          if (!filled) return
          const [r, g, bl, al] = parse(getComputedStyle(filled).backgroundColor)
          if (al <= 0.9) return
          const apart = Math.hypot(r - base[0], g - base[1], bl - base[2]) + 0.5 * (Math.max(r, g, bl) - Math.min(r, g, bl))
          if (apart > best) {
            best = apart
            model = filled
          }
        })
      if (model) {
        const c = getComputedStyle(model)
        b.style.setProperty('--kk-top-bg', c.backgroundColor)
        b.style.setProperty('--kk-top-fg', c.color)
        b.style.setProperty('--kk-top-r', parseFloat(c.borderTopLeftRadius) >= 14 ? '999px' : c.borderTopLeftRadius)
      }
      // No filled button on this page: borrow the menu's own colors.
      if (!model && nav) {
        const text = getComputedStyle(nav).color
        b.style.setProperty('--kk-top-bg', light(text) ? '#111' : text)
        b.style.setProperty('--kk-top-fg', '#fff')
      }
      // Stay clear of anything already resting on the bottom edge (a notice bar, the staff editing bar).
      let lift = 0
      document.querySelectorAll<HTMLElement>('.annc, .kk-ed-bar').forEach((e) => {
        const c = getComputedStyle(e)
        if (c.position === 'fixed' && c.display !== 'none' && c.visibility !== 'hidden') lift = Math.max(lift, e.offsetHeight)
      })
      b.style.setProperty('--kk-top-lift', `${lift}px`)
    }

    const t = window.setTimeout(() => {
      style()
      check()
    }, 300)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.clearTimeout(t)
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      unpin()
    }
  }, [path])

  const label = lang === 'es' ? 'Volver arriba' : 'Back to top'
  const up = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <button ref={btn} type="button" className={`kk-top${show ? ' kk-top--on' : ''}`} aria-label={label} title={label} tabIndex={show ? 0 : -1} onClick={up}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
    </>
  )
}

const CSS = `
.kk-pin{position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:50!important;margin-top:0!important;margin-bottom:0!important;animation:kk-pin-in .24s ease-out}
.kk-pin::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:100vw;transform:translateX(-50%);background:var(--kk-pin-bg);box-shadow:0 8px 22px -14px rgba(0,0,0,.45);z-index:-1;pointer-events:none}
.kk-pin :is(.logo,.brand) img{max-height:54px!important;height:auto!important;width:auto!important}
.he .nav.kk-pin{padding:10px var(--pad)!important;align-items:center!important}
.he .nav.kk-pin nav{padding-top:0!important}
@keyframes kk-pin-in{from{transform:translateY(-100%)}}
.kk-top{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + var(--kk-top-lift,0px));z-index:55;width:50px;height:50px;display:grid;place-items:center;padding:0;border:0;border-radius:var(--kk-top-r,999px);background:var(--kk-top-bg,#111);color:var(--kk-top-fg,#fff);box-shadow:0 0 0 2px rgba(255,255,255,.75),0 12px 26px -8px rgba(0,0,0,.45);cursor:pointer;opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .25s,transform .25s,visibility .25s}
.kk-top--on{opacity:1;visibility:visible;transform:none}
.kk-top:hover{transform:translateY(-3px)}
.kk-top:focus-visible{outline:3px solid var(--kk-top-bg,#111);outline-offset:4px}
@media (prefers-reduced-motion:reduce){.kk-pin{animation:none}.kk-top{transition:none}}
@media print{.kk-top{display:none}}
`
