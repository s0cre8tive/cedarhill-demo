import React from 'react'
import './shared.css'

/** What every shared page (a form, an event, a sermon, an article) hands to the design it is shown in. */
export type SharedParts = { kicker: string; title: React.ReactNode; lede: string; extra?: React.ReactNode; aside: React.ReactNode; children: React.ReactNode; wide?: 'wide' | 'cards' }

/**
 * The middle of a shared page: a page header and the form or content beside its side cards. It sits inside
 * a design's own menu and footer, and each design dresses it in shared.css (header shape, card corners,
 * fields and buttons), so the page reads as part of that design.
 */
export function SharedBody({ kicker, title, lede, extra, aside, children, wide }: SharedParts) {
  return (
    <main className={`sh fp sh-fp${wide ? ` sh--open sh--${wide}` : ''}`}>
      <section className="sh-head">
        <div className="sh-head__in">
          <p className="sh-kick">{kicker}</p>
          <h1 className="sh-title">{title}</h1>
          <p className="sh-lede">{lede}</p>
          {extra && <div className="sh-extra">{extra}</div>}
        </div>
      </section>
      {wide ? (
        <div className="sh-open">{children}</div>
      ) : (
        <div className="body">
          <div className="card">{children}</div>
          <div className="aside">{aside}</div>
        </div>
      )}
    </main>
  )
}
