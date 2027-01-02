import React from 'react'
import type { Church } from '../churches/churches'
import { anthemColorCss, bloomColorCss, cedarColorCss, daybreakColorCss, hearthColorCss, lanternColorCss, meadowColorCss, mosaicColorCss, overflowColorCss, renewColorCss, riverbendColorCss, roleColorCss, summitColorCss } from '../churches/color-css'
import { fontCss, fontHref } from '../churches/fonts'

const ROOT: Record<string, string> = { cedar: '.ch', lantern: '.ln', meadow: '.mw', summit: '.sm', riverbend: '.rb', hearth: '.he', daybreak: '.db', renew: '.rn', overflow: '.ov', bloom: '.bl', anthem: '.an', mosaic: '.mo' }
const COLORS: Record<string, (site: Church['site']) => string> = { cedar: cedarColorCss, lantern: lanternColorCss, meadow: meadowColorCss, summit: summitColorCss, riverbend: riverbendColorCss, hearth: hearthColorCss, daybreak: daybreakColorCss, renew: renewColorCss, overflow: overflowColorCss, bloom: bloomColorCss, anthem: anthemColorCss, mosaic: mosaicColorCss }

/**
 * A church's own colors and fonts, laid over its design (Brand & Church Details). Goes first inside a
 * layout's root element. Renders nothing for a church that kept the design as drawn.
 * The designs that share one layout set their own colors themselves; pass colors={false} there.
 */
export function OwnStyle({ church, colors = true }: { church: Church; colors?: boolean }) {
  if (!church.site) return null
  // The design on screen, which on a church's own site can differ from the saved set it started from.
  const slug = church.design ?? church.slug
  const root = ROOT[slug] ?? '.lk'
  const href = fontHref(church.site)
  // Main and accent first, then background, text and dark sections, which win where a design shares a color.
  const css = (colors ? (COLORS[slug]?.(church.site) ?? '') : '') + roleColorCss(slug, church.site) + fontCss(church.site, root)
  // The designs that share one layout set their text color and font on the page itself, above the wrapper where
  // a church's choices land. Saying them again on the wrapper makes everything inside follow the church's choices.
  const again = root === '.lk' && css ? '.lk{color:var(--ink);font-family:var(--fb);background:var(--bg)}' : ''
  return (
    <>
      {href && <link rel="stylesheet" href={href} precedence="default" />}
      {css && <style dangerouslySetInnerHTML={{ __html: css + again }} />}
    </>
  )
}
