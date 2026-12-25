'use client'

import React, { useEffect, useState } from 'react'

/**
 * A church's header video (Growth and Embark), laid over the header photos. It is silent, loops, and sits
 * under the same shading as the photos, so the headline reads the same.
 * The video is only fetched on a wide screen and only when the visitor has not asked for less motion: phones
 * and reduced-motion visitors keep the header photo and never download the file.
 */
export function HeroVideo({ src }: { src: string }) {
  const [play, setPlay] = useState(false)
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 761px)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const decide = () => setPlay(wide.matches && !calm.matches)
    decide()
    wide.addEventListener('change', decide)
    calm.addEventListener('change', decide)
    return () => {
      wide.removeEventListener('change', decide)
      calm.removeEventListener('change', decide)
    }
  }, [])
  if (!play) return null
  return (
    <video
      className="kk-herovid"
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
    />
  )
}
