import type { LookSlug } from './looks'

/** Colors and type each design lends to the shared pages (forms, articles, link page). */
export type Theme = { ink: string; deep: string; link: string; paper: string; acc: string; fd: string; fb: string; weight: number; upper?: boolean; size?: number }

export const THEMES: Partial<Record<LookSlug, Theme>> = {
  lantern: { ink: '#14213D', deep: '#1E2E52', link: '#8F5D00', paper: '#F8F5EE', acc: '#F2B84B', fd: '"Archivo","Arial Black",sans-serif', fb: '"Barlow",system-ui,sans-serif', weight: 900, upper: true, size: 0.56 },
  meadow: { ink: '#1F3324', deep: '#2A4531', link: '#2F6B3F', paper: '#FAFCF5', acc: '#F9D65C', fd: '"Bricolage Grotesque",system-ui,sans-serif', fb: '"Nunito Sans",system-ui,sans-serif', weight: 700, size: 0.74 },
  hearth: { ink: '#2B1D16', deep: '#3A2A21', link: '#A9471F', paper: '#FFFCF8', acc: '#C98A5E', fd: '"Instrument Serif",Georgia,serif', fb: '"Instrument Sans",system-ui,sans-serif', weight: 400, size: 0.86 },
  renew: { ink: '#000000', deep: '#0B1220', link: '#1447E6', paper: '#FFFFFF', acc: '#8FB0FF', fd: '"League Spartan","Arial Black",sans-serif', fb: '"League Spartan",system-ui,sans-serif', weight: 800, upper: true, size: 0.8 },
  mosaic: { ink: '#1E1530', deep: '#2A1F42', link: '#9C0445', paper: '#FFFBF2', acc: '#FFC233', fd: '"Outfit",system-ui,sans-serif', fb: '"Outfit",system-ui,sans-serif', weight: 800, size: 0.8 },
  summit: { ink: '#0B0D12', deep: '#161B28', link: '#1747E5', paper: '#FFFFFF', acc: '#8FB0FF', fd: '"Archivo Black","Arial Black",sans-serif', fb: '"Archivo",system-ui,sans-serif', weight: 400, upper: true, size: 0.66 },
  riverbend: { ink: '#10302E', deep: '#17423F', link: '#0F5F5A', paper: '#F2F6F5', acc: '#F0C9A0', fd: '"Fraunces",Georgia,serif', fb: '"Public Sans",system-ui,sans-serif', weight: 500, size: 0.8 },
  daybreak: { ink: '#111111', deep: '#1B1B1B', link: '#A4520F', paper: '#E9E2D7', acc: '#FFB347', fd: '"Cormorant","Times New Roman",serif', fb: '"Inter",system-ui,sans-serif', weight: 600, size: 0.86 },
  overflow: { ink: '#0D0B14', deep: '#1D1930', link: '#C2185B', paper: '#F4F1FF', acc: '#FF4D8D', fd: '"Unbounded",system-ui,sans-serif', fb: '"Sora",system-ui,sans-serif', weight: 800, size: 0.58 },
  bloom: { ink: '#1F2147', deep: '#27359B', link: '#3244BE', paper: '#FBF7F1', acc: '#F5CE7A', fd: '"Montserrat",system-ui,sans-serif', fb: '"Outfit",system-ui,sans-serif', weight: 800, size: 0.64 },
  anthem: { ink: '#111111', deep: '#222222', link: '#111111', paper: '#FFFFFF', acc: '#FFE500', fd: '"Bebas Neue","Impact",sans-serif', fb: '"Manrope",system-ui,sans-serif', weight: 400, upper: true, size: 1 },
}

const HEADINGS = '.fp.fp.fp .brand-mark,.fp.fp.fp .h1,.fp.fp.fp .info h3,.fp.fp.fp .trow span,.fp.fp.fp .sec-h,.fp.fp.fp .done h2,.fp.fp.fp .h1 em,.fp.fp.fp .su-head h2,.fp.fp.fp .sv-day h2,.fp.fp.fp .wt-now h2,.fp.fp.fp .wt h3,.fp.fp.fp .wt-at'

export function themeCss(t: Theme) {
  return (
    `.fp{--ink:${t.ink};--deep:${t.deep};--deep2:${t.link};--paper:${t.paper};--acc:${t.acc};--on2:color-mix(in srgb,${t.paper} 82%,${t.ink});font-family:${t.fb}}` +
    `${HEADINGS}{font-family:${t.fd};font-weight:${t.weight};${t.upper ? 'text-transform:uppercase;' : ''}font-style:normal}` +
    `.fp.fp.fp .h1{font-size:clamp(${Math.round(56 * (t.size ?? 1) + 8)}px,${(8 * (t.size ?? 1)).toFixed(1)}vw,${Math.round(112 * (t.size ?? 1))}px);line-height:1.02}`
  )
}
