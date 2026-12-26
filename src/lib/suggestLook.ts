/**
 * Which design fits a church, from what its current website has and what the website check found
 * missing. Pure: runs in the setup. It is a suggestion; the church can pick any design.
 */

export type SiteNeeds = {
  /** Links in the old site's menu. */
  menu?: number
  sermons?: boolean
  events?: boolean
  video?: boolean
  campuses?: boolean
  /** How many ministries the old site names. */
  ministries?: number
}
export type CheckNeeds = { score?: number; design?: number | null; missing?: string[] } | null | undefined

export type LookPick = { slug: string; why: string }

export function suggestLook(needs: SiteNeeds, check: CheckNeeds, canVideo: boolean): LookPick {
  const miss = new Set(check?.missing ?? [])
  const basicsGap = ['visit', 'times', 'address', 'connect'].filter((k) => miss.has(k)).length
  const tail = check?.score !== undefined ? ` Your current site scored ${check.score} out of 100 on our check.` : ''

  if (needs.campuses) return { slug: 'renew', why: `Your church meets in more than one place, and Renew gives every campus its own page with its own times.${tail}` }
  if ((needs.ministries ?? 0) >= 8 || (needs.menu ?? 0) >= 10)
    return { slug: 'mosaic', why: `Your current site has a lot of ministries and pages. Mosaic gives each ministry its own page and keeps the menu short.${tail}` }
  if (needs.sermons && !miss.has('watch') && (needs.menu ?? 0) >= 6)
    return { slug: 'riverbend', why: `Teaching is a big part of your current site. Riverbend reads like a journal and puts your sermons and articles first.${tail}` }
  if (needs.video && canVideo) return { slug: 'daybreak', why: `You already share video, and Daybreak opens on a full-screen header that can play it. It also scored highest of our designs on our own website check.${tail}` }
  if (basicsGap >= 2 || (needs.menu ?? 99) <= 5)
    return {
      slug: 'lantern',
      why: `${basicsGap >= 2 ? 'Your current site was missing the first things a guest looks for. ' : 'Your current site is small and simple. '}Lantern puts your times, address and Plan a Visit on one page, and its forms open in a pop-up so guests never leave.${tail}`,
    }
  if (needs.events && miss.has('fresh')) return { slug: 'summit', why: `Your current site looked out of date. Summit leads with what is coming up, so the site always looks alive.${tail}` }
  if (typeof check?.design === 'number' && check.design < 55)
    return { slug: 'daybreak', why: `The look of your current site was holding it back. Daybreak is clean and photo-led, and it scored highest of our designs on our own website check.${tail}` }
  return { slug: 'cedar', why: `Cedar is the all-rounder: bold type over your photos, with everything a guest needs on one scroll.${tail}` }
}
