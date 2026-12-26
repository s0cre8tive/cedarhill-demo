'use client'

import React, { useMemo, useState } from 'react'
import { useT } from '@/lib/LangClient'
import { SignUpForm } from '../SignUpForm'

export type Shift = { id: string; team: string; blurb: string; day: string; time: string; notes: string; spots: number; left: number }

/** Upcoming shifts by day. Tap one to sign up right there. */
export function ServeBoard({ shifts }: { shifts: Shift[] }) {
  const t = useT()
  const [team, setTeam] = useState('All')
  const [open, setOpen] = useState<string | null>(null)
  const teams = useMemo(() => ['All', ...Array.from(new Set(shifts.map((s) => s.team)))], [shifts])
  const list = shifts.filter((s) => team === 'All' || s.team === team)
  const days = list.reduce<Array<[string, Shift[]]>>((acc, s) => {
    const last = acc[acc.length - 1]
    if (last && last[0] === s.day) last[1].push(s)
    else acc.push([s.day, [s]])
    return acc
  }, [])

  if (!shifts.length) return <p className="sv-empty">{t('The next schedule is coming soon. Check back this week!')}</p>

  return (
    <div className="sv">
      <div className="chips" role="group" aria-label={t('Filter by team')}>
        {teams.map((tm) => (
          <label className="chip" key={tm}>
            <input type="radio" name="team" checked={team === tm} onChange={() => setTeam(tm)} />
            <span>{t(tm)}</span>
          </label>
        ))}
      </div>
      {days.map(([day, items]) => (
        <section className="sv-day" key={day}>
          <h2>{day}</h2>
          {items.map((s) => (
            <div className={`sv-shift${open === s.id ? ' is-open' : ''}`} key={s.id}>
              <div className="sv-row">
                <div className="sv-what">
                  <b>{t(s.team)}</b>
                  <span>{[s.time, s.notes].filter(Boolean).join(' · ') || s.blurb}</span>
                </div>
                <div className="sv-meter" aria-label={`${s.spots - s.left} of ${s.spots} filled`}>
                  {Array.from({ length: s.spots }, (_, i) => (
                    <i key={i} className={i < s.spots - s.left ? 'on' : ''} />
                  ))}
                  <small>{s.left ? `${s.left} ${t('open')}` : t('Full')}</small>
                </div>
                {s.left > 0 ? (
                  <button type="button" className="btn btn-line sv-btn" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}>
                    {open === s.id ? t('Close') : t('Sign up')}
                  </button>
                ) : (
                  <span className="sv-full">{t('Thank you!')}</span>
                )}
              </div>
              {open === s.id && (
                <div className="sv-form">
                  <SignUpForm kind="serve" id={s.id} submitLabel={`${t('Serve with')} ${t(s.team)}`} compact />
                </div>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
