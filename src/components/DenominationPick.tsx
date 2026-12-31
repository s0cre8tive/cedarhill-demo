'use client'
import React from 'react'
import { TRADITIONS } from '../churches/traditions'

/**
 * Demo only: "Denomination" in the demo bars. Picking one shows the sample church, its sample content and the
 * back office the way a church of that denomination would see them. It is remembered in a cookie.
 */
export function DenominationPick({ value, cookie }: { value?: string; cookie: string }) {
  return (
    <label className="kk-denom">
      <span>Denomination</span>
      <select
        value={value || 'nondenom'}
        aria-label="See the samples as a denomination"
        onChange={(e) => {
          document.cookie = `${cookie}=${e.target.value}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`
          window.location.reload()
        }}
      >
        {TRADITIONS.filter((t) => t.key !== 'other').map((t) => (
          <option key={t.key} value={t.key}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  )
}
