import React from 'react'
import { LOOK_FONTS } from './css'
import { currentLook } from './current'
import { THEMES, themeCss } from './theme'

/** Dresses the shared pages (forms, articles, link page) in the colors and type of the design in use. */
export async function LookTheme() {
  const look = await currentLook()
  const theme = THEMES[look]
  if (!theme) return null
  return (
    <>
      <link rel="stylesheet" href={LOOK_FONTS[look]} precedence="default" />
      <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
    </>
  )
}
