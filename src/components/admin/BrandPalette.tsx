import React from 'react'
import { FONTS, fontsFor } from '../../churches/fonts'
import { staffLook } from '../../looks/current'
import { designDefaults } from '../../looks/designDefaults'
import { BrandPaletteClient } from './BrandPaletteClient'

/**
 * Brand & Church Details, Colors and fonts: the palette and the two fonts the website is using, drawn as
 * swatches and type samples so staff can see them when they come back to edit. Anything left empty shows
 * what the chosen design comes with.
 */
export async function BrandPalette() {
  const slug = await staffLook()
  const offered = fontsFor(slug)
  const fonts = Object.fromEntries(Object.entries(FONTS).map(([k, f]) => [k, { label: f.label, css: f.css, google: f.google, kind: f.kind }]))
  return <BrandPaletteClient defaults={designDefaults(slug)} fonts={fonts} offered={{ head: offered.head, body: offered.body }} />
}
