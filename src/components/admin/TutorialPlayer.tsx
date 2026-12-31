'use client'
import React, { useRef, useState } from 'react'
import type { Tutorial } from '../../lib/tutorials'

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** One tutorial: the video, and its parts as buttons that jump to that moment. The video only downloads on play. */
export function TutorialPlayer({ t }: { t: Tutorial }) {
  const video = useRef<HTMLVideoElement>(null)
  const [now, setNow] = useState(-1)
  const jump = (at: number) => {
    const v = video.current
    if (!v) return
    v.currentTime = at
    void v.play().catch(() => {})
    v.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }
  const current = t.chapters.reduce((hit, c, i) => (now >= c.at ? i : hit), -1)
  return (
    <article className="ch-tut" id={t.slug}>
      <div className="ch-tut__video">
        <video ref={video} controls playsInline preload="none" poster={t.poster} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} aria-label={`Tutorial ${t.number}: ${t.title}`}>
          <source src={t.video} type="video/mp4" />
        </video>
      </div>
      <div className="ch-tut__about">
        <p className="ch-tut__num">
          Tutorial {t.number} <span>{t.length}</span>
        </p>
        <h3>{t.title}</h3>
        <p>{t.about}</p>
        {t.chapters.length > 0 && (
          <>
            <h4>Jump to a part</h4>
            <ol>
              {t.chapters.map((c, i) => (
                <li key={c.at}>
                  <button type="button" className={i === current ? 'is-now' : ''} onClick={() => jump(c.at)} aria-current={i === current ? 'true' : undefined}>
                    <i>{clock(c.at)}</i>
                    <span>{c.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </article>
  )
}
