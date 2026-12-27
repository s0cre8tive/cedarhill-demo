'use client'
import React, { useEffect, useState } from 'react'

/**
 * The side menu's two sizes. "Simple" shows the weekly jobs and hides the rest; "Everything" is the full menu.
 * Office staff and ministry leaders start on Simple, pastors on Everything. The choice is remembered on this device.
 */
export function SimpleMenu({ startSimple }: { startSimple: boolean }) {
  const [simple, setSimple] = useState(startSimple)
  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem('ch-menu')
    } catch {
      /* private browsing: use the default */
    }
    if (saved === 'simple' || saved === 'full') setSimple(saved === 'simple')
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('ch-simple', simple)
    return () => document.documentElement.classList.remove('ch-simple')
  }, [simple])
  const flip = () => {
    const next = !simple
    setSimple(next)
    try {
      localStorage.setItem('ch-menu', next ? 'simple' : 'full')
    } catch {
      /* not remembered, still switched */
    }
  }
  return (
    <button type="button" className="ch-menuswitch" onClick={flip} aria-pressed={!simple}>
      {simple ? 'More ▾' : 'Show the simple menu ▴'}
    </button>
  )
}
