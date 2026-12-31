/**
 * Which giving provider a church's link belongs to, and what its Give page can do with it.
 * Tithe.ly and Planning Center Giving each publish a small script that opens their own secure form over the
 * church's page. Every other provider gets a plain button that opens its page. No card details ever touch
 * Kingdom Kit, and a church never pastes code. Pure.
 */
export type GiveWay =
  | { kind: 'tithely'; name: 'Tithe.ly'; churchId: string; link: string }
  | { kind: 'churchcenter'; name: 'Planning Center Giving'; link: string }
  | { kind: 'link'; name: string; link: string }

const NAMES: Array<[RegExp, string]> = [
  [/(^|\.)pushpay\.com$/, 'Pushpay'],
  [/(^|\.)givelify\.com$|(^|\.)giv\.li$/, 'Givelify'],
  [/(^|\.)subsplash\.com$|(^|\.)subspla\.sh$/, 'Subsplash Giving'],
  [/(^|\.)paypal\.com$/, 'PayPal'],
  [/(^|\.)cash\.app$/, 'Cash App'],
]

export function giveWay(link: string): GiveWay | null {
  let u: URL
  try {
    u = new URL(link)
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null
  const host = u.hostname.toLowerCase()
  if (/(^|\.)tithe\.ly$/.test(host)) {
    // tithe.ly/give?c=1234567 and tithe.ly/give_new/www/#/tithely/give-one-time/1234567 both carry the church's number.
    const id = u.searchParams.get('c') || (u.hash.match(/\/(\d{3,12})(?:[/?]|$)/)?.[1] ?? '') || (u.pathname.match(/\/(\d{3,12})(?:\/|$)/)?.[1] ?? '')
    return /^\d{3,12}$/.test(id) ? { kind: 'tithely', name: 'Tithe.ly', churchId: id, link } : { kind: 'link', name: 'Tithe.ly', link }
  }
  if (/\.churchcenter\.com$/.test(host)) return { kind: 'churchcenter', name: 'Planning Center Giving', link: /\/giving/.test(u.pathname) ? link : `${u.origin}/giving` }
  const known = NAMES.find(([re]) => re.test(host))
  return { kind: 'link', name: known ? known[1] : host.replace(/^www\./, ''), link }
}
