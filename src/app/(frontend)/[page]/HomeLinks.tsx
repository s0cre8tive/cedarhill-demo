'use client'

import { useEffect } from 'react'

/**
 * On a page the church added, the design's menu and footer still hold links to sections of the home page
 * ("#about"). Those sections are not on this page, so each such link is pointed at the home page instead.
 */
export function HomeLinks({ home }: { home: string }) {
  useEffect(() => {
    document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
      const hash = a.getAttribute('href') ?? ''
      if (hash.length < 2 || a.closest('.kk-ed')) return
      let there = false
      try {
        there = Boolean(document.getElementById(decodeURIComponent(hash.slice(1))))
      } catch {
        there = false
      }
      if (!there) a.setAttribute('href', `${home}${hash}`)
    })
  }, [home])
  return null
}
