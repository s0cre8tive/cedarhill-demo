'use client'

import React, { useState } from 'react'
import { useT } from '@/lib/LangClient'

/** The "About you" part of the prayer form — hides contact fields when anonymous. */
export function PrayerAbout() {
  const t = useT()
  const [anon, setAnon] = useState(false)
  return (
    <>
      <label className="anon">
        <div>
          <b>{t('Keep my request anonymous')}</b>
          <span>{t('We’ll pray without your name attached.')}</span>
        </div>
        <span className="sw">
          <input type="checkbox" name="anonymous" onChange={(e) => setAnon(e.target.checked)} aria-label={t('Keep my request anonymous')} />
          <i />
        </span>
      </label>
      {!anon && (
        <>
          <div className="row2">
            <label className="field">
              <span className="lab">
                {t('Name')}<small>{t('optional')}</small>
              </span>
              <input className="inp" type="text" name="name" autoComplete="name" />
            </label>
            <label className="field">
              <span className="lab">
                {t('Email or phone')}<small>{t('optional')}</small>
              </span>
              <input className="inp" type="text" name="contact" autoComplete="email" />
            </label>
          </div>
          <label className="check">
            <input type="checkbox" name="callback" />
            <span>{t('I’d like someone from the prayer team to reach out to me.')}</span>
          </label>
        </>
      )}
    </>
  )
}
