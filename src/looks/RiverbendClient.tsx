'use client'

import React, { useEffect, useState, useTransition } from 'react'
import { submitForm } from '@/app/(frontend)/actions'
import { useT } from '@/lib/LangClient'

/**
 * Riverbend's newsletter box. It saves the same way as the "Stay connected" pop-up: the person lands in the
 * inbox and, when an email service is connected, on the church's email list.
 */
export function RiverbendNewsletter() {
  const t = useT()
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [started, setStarted] = useState(0)
  const [pending, start] = useTransition()
  useEffect(() => setStarted(Date.now()), [])

  if (done)
    return (
      <p className="ok" role="status">
        {t('You’re on the list. Watch your inbox this week.')}
      </p>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setError('')
        const fd = new FormData(e.currentTarget)
        start(async () => {
          const res = await submitForm('connect', fd)
          if (res.ok) setDone(true)
          else setError(res.error)
        })
      }}
    >
      <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <input type="hidden" name="_started" value={started || ''} />
      <input type="hidden" name="signup_from" value="Website newsletter box" />
      <label>
        {t('First name')}
        <input name="first_name" autoComplete="given-name" required maxLength={80} />
      </label>
      <label>
        {t('Email')}
        <input name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} />
      </label>
      <button className="btn" type="submit" disabled={pending}>
        <b>{pending ? t('Sending…') : t('Subscribe')}</b>
        <i aria-hidden="true">→</i>
      </button>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
