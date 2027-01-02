import React from 'react'
import type { T } from '@/lib/lang'

/** The note under every Planning Center page on the demo, and the links between the three pages. */
export function PcAside({ current, sample, t }: { current: '/calendar' | '/signups' | '/groups'; sample: boolean; t: T }) {
  const pages = [
    ['/calendar', 'Calendar'],
    ['/signups', 'Sign-ups'],
    ['/groups', 'Groups'],
  ] as const
  return (
    <>
      <div className="info dark">
        <h3>{t('Always up to date')}</h3>
        <p>{t('This page fills itself in from Planning Center. When the church office adds or changes something there, it changes here. Nobody types it twice.')}</p>
      </div>
      <div className="info">
        <h3>{t('More to explore')}</h3>
        {pages
          .filter(([href]) => href !== current)
          .map(([href, name]) => (
            <a key={href} className="trow" href={href}>
              <b>{t(name)}</b>
              <span aria-hidden="true">→</span>
            </a>
          ))}
      </div>
      {sample && (
        <div className="info">
          <h3>{t('This is a sample')}</h3>
          <p>{t('These are made-up examples that show how the page looks. On a church’s own site, on Growth and up, the list comes from that church’s Planning Center.')}</p>
        </div>
      )}
    </>
  )
}

export function PcCard({ title, top, lines, about, action }: { title: string; top?: string; lines: Array<string | undefined>; about?: string; action?: React.ReactNode }) {
  return (
    <div className="info pc-card">
      {top && <p className="pc-top">{top}</p>}
      <h3>{title}</h3>
      <p className="pc-lines">{lines.filter(Boolean).join(' · ')}</p>
      {about && <p>{about}</p>}
      {action && <p className="pc-act">{action}</p>}
    </div>
  )
}

/** On the sample there is nowhere real to send people, so the button says so in place of opening anything. */
export function PcButton({ link, label, note }: { link?: string; label: string; note: string }) {
  return link ? (
    <a className="btn btn--violet" href={link} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  ) : (
    <span className="pc-pill">
      {label} · {note}
    </span>
  )
}
