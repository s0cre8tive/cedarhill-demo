import { CHURCHES } from '../churches/churches'
import { designBackground, designText } from '../churches/color-css'
import { LOOK_CSS, LOOK_FONTS } from './css'
import { lookBySlug, type LookSlug } from './looks'

/**
 * What each ready-made design is drawn with: its own colors and its own two fonts. Brand & Church Details
 * shows these wherever a church has left a choice empty, so the palette on screen is always the one the
 * website is really using.
 */
type Face = { label: string; css: string }
const FACES: Record<LookSlug, { head: Face; body: Face; dark: string }> = {
  cedar: { head: { label: 'Anton', css: '"Anton",Impact,sans-serif' }, body: { label: 'Figtree', css: '"Figtree",system-ui,sans-serif' }, dark: '#120E24' },
  lantern: { head: { label: 'Archivo', css: '"Archivo","Arial Black",sans-serif' }, body: { label: 'Barlow', css: '"Barlow",system-ui,sans-serif' }, dark: '#14213D' },
  meadow: { head: { label: 'Bricolage Grotesque', css: '"Bricolage Grotesque",system-ui,sans-serif' }, body: { label: 'Nunito Sans', css: '"Nunito Sans",system-ui,sans-serif' }, dark: '#1F3324' },
  hearth: { head: { label: 'Instrument Serif', css: '"Instrument Serif",Georgia,serif' }, body: { label: 'Instrument Sans', css: '"Instrument Sans",system-ui,sans-serif' }, dark: '#2B1D16' },
  summit: { head: { label: 'Archivo Black', css: '"Archivo Black","Arial Black",sans-serif' }, body: { label: 'Archivo', css: '"Archivo",system-ui,sans-serif' }, dark: '#0B0D12' },
  riverbend: { head: { label: 'Fraunces', css: '"Fraunces",Georgia,serif' }, body: { label: 'Public Sans', css: '"Public Sans",system-ui,sans-serif' }, dark: '#17423F' },
  daybreak: { head: { label: 'Cormorant', css: '"Cormorant","Times New Roman",serif' }, body: { label: 'Inter', css: '"Inter",system-ui,sans-serif' }, dark: '#111111' },
  renew: { head: { label: 'League Spartan', css: '"League Spartan","Arial Black",sans-serif' }, body: { label: 'League Spartan', css: '"League Spartan",system-ui,sans-serif' }, dark: '#000000' },
  overflow: { head: { label: 'Unbounded', css: '"Unbounded",system-ui,sans-serif' }, body: { label: 'Sora', css: '"Sora",system-ui,sans-serif' }, dark: '#0D0B14' },
  bloom: { head: { label: 'Montserrat', css: '"Montserrat",system-ui,sans-serif' }, body: { label: 'Outfit', css: '"Outfit",system-ui,sans-serif' }, dark: '#3244BE' },
  anthem: { head: { label: 'Bebas Neue', css: '"Bebas Neue",Impact,sans-serif' }, body: { label: 'Manrope', css: '"Manrope",system-ui,sans-serif' }, dark: '#111111' },
  mosaic: { head: { label: 'Outfit', css: '"Outfit",system-ui,sans-serif' }, body: { label: 'Outfit', css: '"Outfit",system-ui,sans-serif' }, dark: '#1E1530' },
}
const CEDAR_FONTS = 'https://fonts.googleapis.com/css2?family=Anton&family=Figtree:wght@400..800&display=swap'

export type DesignDefaults = {
  design: string
  colors: { main: string; accent: string; bg: string; ink: string; dark: string }
  fonts: { head: Face; body: Face; href: string }
}

export function designDefaults(slug: LookSlug): DesignDefaults {
  const token = (name: string) => LOOK_CSS[slug]?.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1]
  const f = FACES[slug]
  return {
    design: lookBySlug(slug).name,
    colors: {
      // The same two the setup shows for this design.
      main: (token('acc') ?? CHURCHES[slug].colors.main).toUpperCase(),
      accent: (token('hi') ?? CHURCHES[slug].colors.accent).toUpperCase(),
      bg: designBackground(slug).toUpperCase(),
      ink: designText(slug).toUpperCase(),
      dark: f.dark,
    },
    fonts: { head: f.head, body: f.body, href: LOOK_FONTS[slug] ?? (slug === 'cedar' ? CEDAR_FONTS : '') },
  }
}
