'use client'

import React, { useEffect, useState } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'

type Row = { guests?: number | null; heard?: string | null }

/** On an event with sign-ups: the headcount, and a tally of how people heard about it. */
export function HeardTotals() {
  const { id } = useDocumentInfo()
  const [rows, setRows] = useState<Row[] | null>(null)
  useEffect(() => {
    if (!id) return
    let live = true
    fetch(`/api/signups?where[event][equals]=${encodeURIComponent(String(id))}&limit=500&depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { docs?: Row[] } | null) => live && setRows(j?.docs ?? []))
      .catch(() => live && setRows([]))
    return () => {
      live = false
    }
  }, [id])
  if (!id || !rows || rows.length === 0) return null
  const coming = rows.reduce((n, r) => n + Math.max(1, Number(r.guests) || 1), 0)
  const tally = new Map<string, number>()
  for (const r of rows) {
    const k = (r.heard || '').trim() || 'Did not say'
    tally.set(k, (tally.get(k) ?? 0) + 1)
  }
  const list = [...tally.entries()].sort((a, b) => (a[0] === 'Did not say' ? 1 : b[0] === 'Did not say' ? -1 : b[1] - a[1]))
  return (
    <div className="ch-heard">
      <b>
        {coming} {coming === 1 ? 'person is' : 'people are'} coming, from {rows.length} {rows.length === 1 ? 'sign-up' : 'sign-ups'}
      </b>
      {list.some(([k]) => k !== 'Did not say') && (
        <ul aria-label="How they heard about it">
          {list.map(([k, n]) => (
            <li key={k}>
              {k}: {n}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
