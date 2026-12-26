import React from 'react'
import { siteFacts } from '@/lib/seo'

const NAMES: Array<[RegExp, string]> = [
  [/facebook\.com/i, 'Facebook'],
  [/instagram\.com/i, 'Instagram'],
  [/youtube\.com|youtu\.be/i, 'YouTube'],
  [/tiktok\.com/i, 'TikTok'],
]

/**
 * The church's social pages, as a quiet row of links at the bottom of every design's footer. It takes the
 * footer's own text color and font, so it sits in any design. Nothing shows until the church adds a link.
 */
export async function FooterSocial() {
  const { socials, church } = await siteFacts()
  // A current year tells visitors (and search engines) the site is looked after. Designs that print their
  // own copyright line on a real church's site are left alone; sample churches and the rest get this one.
  const ownLine = ['anthem', 'bloom', 'daybreak', 'hearth', 'mosaic', 'overflow', 'renew'].includes(church.slug) && church.fromSetup
  const year = ownLine ? null : `© ${new Date().getFullYear()} ${church.name}`
  if (!socials.length && !year) return null
  return (
    <nav className="kk-social" aria-label="Social media">
      <style>{`.kk-social{box-sizing:border-box;display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:center;width:100%;grid-column:1/-1;flex-basis:100%;margin:18px 0 0;padding:14px 16px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent);font-size:14px;line-height:1.4}
.kk-social a{color:inherit;text-decoration:underline;text-underline-offset:3px;opacity:.85;padding:6px 2px}.kk-social a:hover{opacity:1}.kk-social__year{flex-basis:100%;text-align:center;opacity:.75;font-size:13px}`}</style>
      {socials.map((url) => (
        <a key={url} href={url} target="_blank" rel="noopener">
          {NAMES.find(([re]) => re.test(url))?.[1] ?? 'Follow us'}
        </a>
      ))}
      {year && <span className="kk-social__year">{year}</span>}
    </nav>
  )
}
