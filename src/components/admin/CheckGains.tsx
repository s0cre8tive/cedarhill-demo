import React from 'react'
import type { CheckResult } from '../../lib/headStart'
import { scoreBand, scoreNow, type GainRow, type HoldRow } from '../../lib/checkGains'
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
export function CheckGains({ before, after, rows, canRecheck, holds = [], offers = false }: { before: CheckResult; after?: CheckResult | null; rows: GainRow[]; canRecheck: boolean; holds?: HoldRow[]; offers?: boolean }) {
  const fixed = rows.filter((r) => r.state === 'fixed')
  const todo = rows.filter((r) => r.state === 'todo')
  const est = after ? null : scoreNow(before, rows)
  return (
    <section className="ch-gains" aria-label="What your new site improves">
      <header>
        <div className="ch-gains__scores">
          <span className={`is-${scoreBand(before.score).tone}`}>
            <b>{before.score}</b>
            <small>{host(before.url)}</small>
            <em>{scoreBand(before.score).word}</em>
          </span>
          {after ? (
            <>
              <i aria-hidden="true">→</i>
              <span className={`is-${scoreBand(after.score).tone}`}>
                <b>{after.score}</b>
                <small>your new site</small>
                <em>{scoreBand(after.score).word}</em>
              </span>
            </>
          ) : est ? (
            <>
              <i aria-hidden="true">→</i>
              <span className={`is-${scoreBand(est.now).tone}`}>
                <b>{est.now}</b>
                <small>your new site now</small>
                <em>{scoreBand(est.now).word}</em>
              </span>
              {est.left > 0 && (
                <>
                  <i aria-hidden="true">→</i>
                  <span className={`is-goal is-${scoreBand(est.full).tone}`}>
                    <b>{est.full}</b>
                    <small>
                      with {est.left} more {est.left === 1 ? 'step' : 'steps'}
                    </small>
                  </span>
                </>
              )}
            </>
          ) : null}
        </div>
        <div>
          <b>
            {after
              ? after.score > before.score
                ? `Up ${after.score - before.score} points on the website check.`
                : 'Your new site has been checked.'
              : est
                ? `Your new site is at about ${est.now} out of 100, up from ${est.before} on your old site.`
                : rows.length
                ? `Your old site scored ${before.score} out of 100. ${fixed.length} of its ${rows.length} gaps ${fixed.length === 1 ? 'is' : 'are'} already closed.`
                : `Your old site scored ${before.score} out of 100.`}
          </b>
          <span>
            {est && todo.length
              ? `${fixed.length} of ${rows.length} gaps are closed. ${todo.length} more ${todo.length === 1 ? 'step takes' : 'steps take'} it to about ${est.full}. The score goes up as you finish each one.`
              : todo.length
                ? `${todo.length} more ${todo.length === 1 ? 'step closes' : 'steps close'} the rest. They are listed first below.`
                : 'Every gap the check found on your old site is handled on this one.'}
          </span>
        </div>
        {canRecheck && <CheckAgain label={after ? 'Check again' : 'Check my new site'} />}
      </header>
      {est && (
        <div className="ch-gains__bar" role="img" aria-label={`Old site ${est.before}. New site now about ${est.now}. With every step done, about ${est.full}.`}>
          <i className={`is-${scoreBand(est.before).tone}`} style={{ width: `${est.before}%` }} />
          <i className={`is-${scoreBand(est.now).tone} is-gain`} style={{ width: `${est.now - est.before}%` }} />
          <i className="is-goal" style={{ width: `${est.full - est.now}%` }} />
        </div>
      )}
      {rows.length > 0 && (
        <ul>
          {rows.map((r) => (
            <li key={r.id} className={r.state === 'fixed' ? 'is-fixed' : ''}>
              <i aria-hidden="true">{r.state === 'fixed' ? '✓' : '•'}</i>
              <div>
                <b>{r.was}</b>
                <span>{r.text}</span>
              </div>
              {!after && r.points > 0 && <u className={r.state === 'fixed' ? 'is-in' : ''}>{r.state === 'fixed' ? `+${r.points}` : `+${r.points} when done`}</u>}
              {r.state === 'todo' && r.href ? <a href={r.href}>{r.action} →</a> : <em>{r.state === 'fixed' ? 'Fixed' : ''}</em>}
            </li>
          ))}
        </ul>
      )}
      {after && holds.length > 0 && (
        <div className="ch-holds">
          <b>
            Your new site scored {after.score}. {holds.length === 1 ? 'One thing is' : `${holds.length} things are`} keeping it under 100.
          </b>
          <span>Most of what is left comes from what was added to the site, not from the site itself. Here is what the check saw and what to do about each one.</span>
          <ul>
            {holds.map((h) => (
              <li key={h.id}>
                <div>
                  <b>{h.saw}</b>
                  <span>{h.todo}</span>
                  {offers && h.addon && (
                    <p className="ch-holds__offer">
                      <strong>Rather have us do it? {h.addon.name}.</strong> {h.addon.does}{' '}
                      <a href={`mailto:getstarted@kingdomkit.co?subject=${encodeURIComponent(`Tell me about ${h.addon.name}`)}`}>Ask about {h.addon.name} →</a>
                    </p>
                  )}
                  {h.ours && (
                    <p className="ch-holds__offer">
                      <a href={`mailto:getstarted@kingdomkit.co?subject=${encodeURIComponent(`Website check: ${h.saw}`)}`}>Tell Kingdom Kit →</a>
                    </p>
                  )}
                </div>
                {h.href && h.action ? <a href={h.href}>{h.action} →</a> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
      {est && <p className="ch-gains__fine">These scores are an estimate, worked out from what the check found on your old site. Once you publish, check your new site here for its measured score.</p>}
    </section>
  )
}
