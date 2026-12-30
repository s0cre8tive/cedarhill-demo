'use client'
import React, { useMemo, useState } from 'react'

export type HelpTask = { group: string; q: string; how: string; to: string; out?: boolean; words?: string }

/** The "How do I…?" list with a box to type what you are looking for. */
export function HelpSearch({ tasks }: { tasks: HelpTask[] }) {
  const [find, setFind] = useState('')
  const shown = useMemo(() => {
    const terms = find.toLowerCase().split(/\s+/).filter(Boolean)
    if (!terms.length) return tasks
    return tasks.filter((t) => {
      const hay = `${t.q} ${t.how} ${t.words ?? ''} ${t.group}`.toLowerCase()
      return terms.every((w) => hay.includes(w))
    })
  }, [find, tasks])
  const groups = [...new Set(shown.map((t) => t.group))]
  return (
    <div className="ch-help__body">
      <label className="ch-help__find">
        <span>What do you want to do?</span>
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Try “photo”, “event” or “service times”" autoComplete="off" />
      </label>
      <p className="ch-help__count" role="status">
        {shown.length === tasks.length ? `${tasks.length} things you can do` : shown.length ? `${shown.length} that match` : 'Nothing matches that. Try one word, like “photo”.'}
      </p>
      {groups.map((g) => (
        <section key={g} className="ch-help__group" aria-label={g}>
          <h2>{g}</h2>
          <ul>
            {shown
              .filter((t) => t.group === g)
              .map((t) => (
                <li key={t.q}>
                  <a href={t.to} target={t.out ? '_blank' : undefined} rel={t.out ? 'noopener' : undefined}>
                    <span>
                      <b>{t.q}</b>
                      <small>{t.how}</small>
                    </span>
                    <i aria-hidden="true">{t.out ? 'Open ↗' : 'Go →'}</i>
                  </a>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
