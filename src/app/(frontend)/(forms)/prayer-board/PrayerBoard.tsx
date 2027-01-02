'use client'
import React, { useEffect, useState } from 'react'
import { prayedFor } from '../../actions'
import type { BoardItem } from '@/lib/prayerBoard'

const KEY = 'kk-prayed'
const read = (): string[] => {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v.map(String) : []
  } catch {
    return []
  }
}
const ago = (iso: string) => {
  if (!iso) return ''
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 30 ? `${days} days ago` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** The cards on the prayer board. Each browser can press "I prayed" once per request. */
export function PrayerBoard({ items }: { items: BoardItem[] }) {
  const [counts, setCounts] = useState<Record<string, number>>(() => Object.fromEntries(items.map((i) => [i.id, i.prayed])))
  const [mine, setMine] = useState<string[]>([])
  useEffect(() => setMine(read()), [])

  const pray = async (i: BoardItem) => {
    if (mine.includes(i.id)) return
    const next = [...mine, i.id]
    setMine(next)
    setCounts((c) => ({ ...c, [i.id]: (c[i.id] ?? 0) + 1 }))
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next.slice(-200)))
    } catch {
      // Private browsing can refuse this. The count still goes up.
    }
    if (i.sample) return
    const res = await prayedFor(i.id)
    if (res.ok && typeof res.prayed === 'number') setCounts((c) => ({ ...c, [i.id]: res.prayed as number }))
  }

  if (!items.length)
    return (
      <div className="info">
        <h3>No shared requests yet</h3>
        <p>When someone chooses to share a request, it will show here.</p>
      </div>
    )
  return (
    <div className="pc-list">
      {items.some((i) => i.sample) && <p className="pb-note">These are made-up examples. Real requests replace them once people share.</p>}
      {items.map((i) => {
        const n = counts[i.id] ?? 0
        const done = mine.includes(i.id)
        return (
          <div className="info pc-card" key={i.id}>
            <p className="pc-top">{[i.name, ago(i.when)].filter(Boolean).join(' · ')}</p>
            <p className="pb-text">{i.text}</p>
            <p className="pc-act pb-act">
              <button type="button" className={`btn btn--violet${done ? ' is-done' : ''}`} onClick={() => pray(i)} disabled={done} aria-label={`I prayed for ${i.name}’s request`}>
                {done ? '✓ You prayed' : 'I prayed'}
              </button>
              <span aria-live="polite">{n === 0 ? 'Be the first to pray' : n === 1 ? '1 person prayed' : `${n} people prayed`}</span>
            </p>
          </div>
        )
      })}
    </div>
  )
}
