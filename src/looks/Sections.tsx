import React from 'react'
import { Added, type ShownBlock } from './Added'
import { blockKey } from '../lib/blocks'

/** The order a church put its sections in, and the ones it switched off (Edit this page on the site). */
export type SitePlan = { order: string[]; hidden: string[]; /** Sections the church added, with their photos looked up. */ blocks?: ShownBlock[] }
export const NO_PLAN: SitePlan = { order: [], hidden: [] }

type El = React.ReactElement<{ id?: string; className?: string; children?: React.ReactNode }>

/** Class names that say how a section is painted, not what it is. */
const PAINT = new Set(['dark', 'tint', 'alt', 'panel', 'white', 'ink', 'pad', 'open', 'center', 'wrap', 'bio', 'light', 'slant', 'cream', 'gray', 'tight'])
/** A section is known by its id, or, without one, by the first class name that says what it is. */
const keyOf = (el: El) => {
  if (el.props.id) return el.props.id
  const classes = String(el.props.className ?? '').split(' ').filter(Boolean)
  return classes.find((c) => !PAINT.has(c)) ?? classes[0] ?? ''
}

/**
 * Some layouts write a section as a small function of its own (<Times />, <Steps alt />). The marker the
 * editor looks for has to land on the section's own element, so such a function is run here and its
 * result is used. Anything that cannot be run this way (a part that runs in the browser, or one that
 * loads data) is left exactly as it was.
 */
const unwrap = (el: El, depth = 0): El | null => {
  if (typeof el.type !== 'function' || depth > 3) return el
  try {
    const out = (el.type as (props: unknown) => unknown)(el.props)
    if (out === null || out === undefined || out === false) return null
    return React.isValidElement(out) ? unwrap(out as El, depth + 1) : el
  } catch {
    return el
  }
}

const flat = (children: React.ReactNode): El[] =>
  React.Children.toArray(children).flatMap((c) => {
    if (!React.isValidElement(c)) return []
    if (c.type === React.Fragment) return flat((c as El).props.children)
    const el = unwrap(c as El)
    if (!el) return []
    return el.type === React.Fragment ? flat(el.props.children) : [el]
  })

/**
 * Wraps the sections of a page (everything between the menu and the footer). With no plan it changes nothing.
 * With one, it puts the sections in the church's order in the page itself, so screen readers and the Tab key
 * follow the same order the eye does, and leaves out the ones switched off. A section the design added after
 * the church last arranged its page keeps its place after the section it follows in the design.
 * The first section (the header photo) always stays first, unless the layout keeps its header photo outside
 * this wrapper (pinFirst={false}).
 */
export function Sections({ plan, children, pinFirst = true }: { plan?: SitePlan | null; children: React.ReactNode; pinFirst?: boolean }) {
  const kids = flat(children)
  // Two sections of the same kind on one page get a number, so each can be moved on its own.
  const seen = new Map<string, number>()
  const tagged = kids.map((el) => {
    const base = keyOf(el) || 'section'
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return { el, key: n === 1 ? base : `${base}-${n}` }
  })
  // Sections the church added. Until it is placed in this design's order, an added section sits at the end.
  for (const b of plan?.blocks ?? []) tagged.push({ el: (<Added block={b} />) as El, key: blockKey(b.id) })
  const order = plan?.order ?? []
  const hidden = new Set(plan?.hidden ?? [])
  let out = tagged
  if (order.length) {
    const first = pinFirst ? tagged[0] : undefined
    const rest = pinFirst ? tagged.slice(1) : tagged
    const known = order.map((k) => rest.find((s) => s.key === k)).filter((s): s is (typeof rest)[number] => Boolean(s))
    const placed = new Set(known)
    const result = [...known]
    rest.forEach((s, i) => {
      if (placed.has(s)) return
      // Not in the saved order: goes right after the section it follows in the design.
      const before = rest
        .slice(0, i)
        .reverse()
        .find((p) => result.includes(p))
      result.splice(before ? result.indexOf(before) + 1 : 0, 0, s)
    })
    out = first ? [first, ...result] : result
  }
  return (
    <>
      {out
        .filter((s, i) => (pinFirst && i === 0) || !hidden.has(s.key))
        .map((s, i) => React.cloneElement(s.el as React.ReactElement<Record<string, unknown>>, { key: s.key || i, 'data-kk-sec': s.key || undefined, ...(pinFirst && i === 0 ? { 'data-kk-first': '' } : {}) }))}
    </>
  )
}
