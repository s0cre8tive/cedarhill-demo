import React from 'react'
import type { Church } from '../churches/churches'
import { cedarColorCss, lanternColorCss, meadowColorCss, riverbendColorCss, roleColorCss, summitColorCss } from '../churches/color-css'
import { fontCss, fontHref } from '../churches/fonts'

const ROOT: Record<string, string> = { cedar: '.ch', lantern: '.ln', meadow: '.mw', summit: '.sm', riverbend: '.rb' }
const COLORS: Record<string, (site: Church['site']) => string> = { cedar: cedarColorCss, lantern: lanternColorCss, meadow: meadowColorCss, summit: summitColorCss, riverbend: riverbendColorCss }

/**
 * A church's own colors and fonts, laid over its design (Brand & Church Details). Goes first inside a
 * layout's root element. Renders nothing for a church that kept the design as drawn.
 * The designs that share one layout set their own colors themselves; pass colors={false} there.
 */
export function OwnStyle({ church, colors = true }: { church: Church; colors?: boolean }) {
  if (!church.site) return null
  const root = ROOT[church.slug] ?? '.lk'
  const href = fontHref(church.site)
  // Main and accent first, then background, text and dark sections, which win where a design shares a color.
  const css = (colors ? (COLORS[church.slug]?.(church.site) ?? '') : '') + roleColorCss(church.slug, church.site) + fontCss(church.site, root)
  return (
    <>
      {href && <link rel="stylesheet" href={href} precedence="default" />}
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
    </>
  )
}
