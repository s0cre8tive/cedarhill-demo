import React from 'react'
import type { CheckResult } from '../../lib/headStart'
import type { GainRow } from '../../lib/checkGains'
import { CheckAgain } from './CheckAgain'

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return u
  }
}

/**
 * "Your old site scored 52. Here is what your new site already fixes." The old site's weak spots come
 * from the free website check run during the head start; each one is either handled by every Kingdom
 * Kit site, or one setup step away.
 */
export function CheckGains({ before, after, rows, canRecheck }: { before: CheckResult; after?: CheckResult | null; rows: GainRow[]; canRecheck: boolean }) {
  const fixed = rows.filter((r) => r.state === 'fixed')
  const todo = rows.filter((r) => r.state === 'todo')
  return (
    <section className="ch-gains" aria-label="What your new site improves">
      <header>
        <div className="ch-gains__scores">
          <span>
            <b>{before.score}</b>
            <small>{host(before.url)}</small>
          </span>
          {after ? (
            <>
              <i aria-hidden="true">→</i>
              <span className="is-new">
                <b>{after.score}</b>
                <small>your new site</small>
              </span>
            </>
          ) : null}
        </div>
        <div>
          <b>
            {after
              ? after.score > before.score
                ? `Up ${after.score - before.score} points on the website check.`
                : 'Your new site has been checked.'
              : rows.length
                ? `Your old site scored ${before.score} out of 100. ${fixed.length} of its ${rows.length} gaps ${fixed.length === 1 ? 'is' : 'are'} already closed.`
                : `Your old site scored ${before.score} out of 100.`}
          </b>
          <span>{todo.length ? `${todo.length} more ${todo.length === 1 ? 'step closes' : 'steps close'} the rest. They are listed first below.` : 'Every gap the check found on your old site is handled on this one.'}</span>
        </div>
        {canRecheck && <CheckAgain label={after ? 'Check again' : 'Check my new site'} />}
      </header>
      {rows.length > 0 && (
        <ul>
          {rows.map((r) => (
            <li key={r.id} className={r.state === 'fixed' ? 'is-fixed' : ''}>
              <i aria-hidden="true">{r.state === 'fixed' ? '✓' : '•'}</i>
              <div>
                <b>{r.was}</b>
                <span>{r.text}</span>
              </div>
              {r.state === 'todo' && r.href ? <a href={r.href}>{r.action} →</a> : <em>{r.state === 'fixed' ? 'Fixed' : ''}</em>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
