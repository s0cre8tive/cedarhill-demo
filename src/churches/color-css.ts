import { readable, textOn } from './color'
import type { Church } from './churches'

/**
 * The stylesheet lines that put a church's own colors into a ready-made design. Each design keeps its
 * backgrounds and type; the main color takes over buttons and links, the accent takes over highlights.
 * Text colors on top of them are picked for contrast, and link colors are stepped until they read.
 */
export function siteColorCss(site: Church['site'], bg = '#FFFFFF') {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--acc:${site.main}`, `--on-acc:${textOn(site.main)}`, `--acc2:${readable(site.accent ?? site.main, bg)}`)
  if (site.accent) out.push(`--hi:${site.accent}`, `--on-hi:${textOn(site.accent)}`)
  return out.length ? `.lk{${out.join(';')}}` : ''
}
/** The same for the original Cedar design, which names its colors differently. */
export function cedarColorCss(site: Church['site']) {
  if (!site) return ''
  const out: string[] = []
  if (site.main) out.push(`--violet:${readable(site.main, '#FFFFFF')}`)
  if (site.accent) out.push(`--coral:${readable(site.accent, '#FFFFFF')}`, `--peach:${readable(site.accent, '#1C1633', 3)}`)
  return out.length ? `.ch{${out.join(';')}}` : ''
}
