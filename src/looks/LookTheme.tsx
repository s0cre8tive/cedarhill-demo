import React from 'react'
import { LOOK_FONTS } from './css'
import { currentLook } from './current'
import { THEMES, themeCss } from './theme'
import { currentChurch } from '../churches/current'
import { FONTS, fontHref } from '../churches/fonts'
import { luminance, mix, readable } from '../churches/color'

/** The headings on the shared pages (kept in step with HEADINGS in theme.ts). */
const HEADINGS = '.fp .brand-mark,.fp .h1,.fp .info h3,.fp .trow span,.fp .sec-h,.fp .done h2,.fp .su-head h2,.fp .sv-day h2,.fp .wt-now h2,.fp .wt h3,.fp .wt-at'

/**
 * Dresses the shared pages (forms, articles, link page) in the colors and type of the design in use, and then
 * in the church's own colors and fonts on top, so a church's choices show on every page and stay with it when
 * it changes design.
 */
export async function LookTheme() {
  const [look, church] = await Promise.all([currentLook(), currentChurch()])
  const theme = THEMES[look]
  const site = church.site
  const base = { ink: theme?.ink ?? '#080D1F', paper: theme?.paper ?? '#F2F3F9' }
  const own: string[] = []
  let fonts = ''
  if (site) {
    // The page background keeps to the light side these pages are drawn on.
    const paper = site.bg && luminance(site.bg) >= 0.4 ? site.bg : base.paper
    // One dark color is the text and the header band: it has to carry white text.
    const dark = site.dark ?? site.ink
    const ink = dark ? readable(dark, '#FFFFFF', 7) : site.main ? readable(site.main, '#FFFFFF', 9) : null
    if (paper !== base.paper) own.push(`--paper:${paper}`)
    if (ink) own.push(`--ink:${ink}`, `--deep:${mix(ink, '#FFFFFF', 0.1)}`, `--on2:color-mix(in srgb,${paper} 82%,${ink})`)
    if (site.main) own.push(`--deep2:${readable(site.main, paper, 4.5)}`)
    const hi = site.accent ?? site.main
    if (hi) own.push(`--acc:${readable(hi, ink ?? base.ink, 4.5)}`)
    // The warm highlight (the small label over each heading) takes the accent, deepened until it reads on the page.
    if (hi) own.push(`--kick:${readable(hi, paper, 4.5)}`)
    const head = site.head && FONTS[site.head]?.css
    const body = site.body && FONTS[site.body]?.css
    if (body) fonts += `.fp{font-family:${body}}`
    if (head) fonts += `${HEADINGS}{font-family:${head}}`
  }
  const href = site ? fontHref(site) : ''
  if (!theme && !own.length && !fonts) return null
  return (
    <>
      {theme && <link rel="stylesheet" href={LOOK_FONTS[look]} precedence="default" />}
      {href && <link rel="stylesheet" href={href} precedence="default" />}
      <style dangerouslySetInnerHTML={{ __html: (theme ? themeCss(theme) : '') + (own.length ? `.fp{${own.join(';')}}` : '') + fonts }} />
    </>
  )
}
