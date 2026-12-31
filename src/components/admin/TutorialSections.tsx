'use client'
import React, { useEffect, useState } from 'react'
import { TUTORIAL_SECTIONS } from '../../lib/tutorials'
import { TutorialPlayer } from './TutorialPlayer'

/**
 * The tutorials, grouped into sections that open and close (Veronica, Dec 31, 2026: "make the sections clear
 * in the tutorial space, allow them to be collapsable"). The first section starts open. A link to a section or
 * to one tutorial (#section-website, #the-details) opens the section it is in.
 */
export function TutorialSections() {
  const sections = TUTORIAL_SECTIONS.filter((s) => s.tutorials.length > 0)
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(sections.map((s, i) => [s.id, i === 0])))
  const show = (id: string) => {
    setOpen((o) => ({ ...o, [id]: true }))
    // Wait for the section to open before scrolling to it.
    window.setTimeout(() => document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40)
  }
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''))
    if (!hash) return
    const hit = sections.find((s) => `section-${s.id}` === hash || s.tutorials.some((t) => t.slug === hash))
    if (!hit) return
    setOpen((o) => ({ ...o, [hit.id]: true }))
    window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ block: 'start' }), 60)
    // Runs once, for the address the page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const allOpen = sections.every((s) => open[s.id])
  return (
    <>
      {sections.length > 1 && (
        <div className="ch-tuts__bar">
          <nav className="ch-tuts__nav" aria-label="Tutorial sections">
            {sections.map((s) => (
              <button key={s.id} type="button" onClick={() => show(s.id)}>
                {s.title} <span>{s.tutorials.length}</span>
              </button>
            ))}
          </nav>
          <button type="button" className="ch-tuts__all" onClick={() => setOpen(Object.fromEntries(sections.map((s) => [s.id, !allOpen])))}>
            {allOpen ? 'Close all' : 'Open all'}
          </button>
        </div>
      )}
      {sections.map((s) => {
        const isOpen = Boolean(open[s.id])
        return (
          <section key={s.id} className={`ch-tuts__section${isOpen ? ' is-open' : ''}`} id={`section-${s.id}`} aria-label={s.title}>
            <h2>
              <button type="button" aria-expanded={isOpen} aria-controls={`tutorials-${s.id}`} onClick={() => setOpen((o) => ({ ...o, [s.id]: !isOpen }))}>
                <span className="ch-tuts__title">
                  <b>{s.title}</b>
                  <small>{s.about}</small>
                </span>
                <span className="ch-tuts__count">
                  {s.tutorials.length} {s.tutorials.length === 1 ? 'tutorial' : 'tutorials'}
                </span>
                <i aria-hidden="true" />
                <span className="ch-sr">{isOpen ? 'Close this section' : 'Open this section'}</span>
              </button>
            </h2>
            <div id={`tutorials-${s.id}`} hidden={!isOpen}>
              {s.tutorials.map((t) => (
                <TutorialPlayer key={t.slug} t={t} />
              ))}
            </div>
          </section>
        )
      })}
    </>
  )
}
