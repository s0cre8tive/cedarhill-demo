import type { GlobalConfig } from 'payload'
import { anyone, isStaff } from '../access'
import { logGlobal } from '../lib/changeLog'
import { APIError } from 'payload'
import { cleanBlocks, cleanPages } from '../lib/blocks'
import { asPackage, PACKAGE_COOKIE, PAGE_LIMIT, pinnedPackage } from '../lib/packageView'

/**
 * The church's own version of the wording that comes with its design: section headings, intro lines,
 * button labels, form wording, thank-you messages and the footer. Only what the church changed is kept;
 * everything else stays as the design wrote it. Edited on the Website Wording page (/admin/wording),
 * which lists every line in page order. Every save is kept, so an earlier version can be brought back.
 */
export const Wording: GlobalConfig = {
  slug: 'wording',
  label: 'Website Wording',
  // Staff use the Website Wording page, not this raw record.
  admin: { hidden: true, hideAPIURL: true, group: 'Website' },
  access: { read: anyone, update: isStaff, readVersions: isStaff },
  versions: { max: 60 },
  hooks: {
    beforeChange: [
      ({ data, req, originalDoc }) => {
        // A plan's page limit: Care sites are one page, Growth has ten, Embark has no limit. Only adding is
        // stopped, so a church that moved to a smaller plan keeps the pages it has.
        const before = Array.isArray((originalDoc as { pages?: unknown[] } | undefined)?.pages) ? (originalDoc as { pages: unknown[] }).pages.length : 0
        const after = Array.isArray(data?.pages) ? data.pages.length : before
        if (after > before) {
          const cookie = req.headers?.get?.('cookie') ?? ''
          const pkg = pinnedPackage() ?? asPackage(cookie.match(new RegExp(`(?:^|;\\s*)${PACKAGE_COOKIE}=([a-z]+)`))?.[1]) ?? 'cathedral'
          const limit = PAGE_LIMIT[pkg]
          if (limit !== null && after > limit) throw new APIError(limit === 0 ? 'Adding pages comes with the Growth and Embark plans.' : `The Growth plan includes ${limit} pages. Remove one to add another, or move to Embark for as many as you need.`, 400)
        }
        const u = req.user as { name?: string; email?: string } | null
        // Stamped on each save so the history can say who made the change.
        return { ...data, editedBy: u?.name || u?.email || 'Kingdom Kit' }
      },
    ],
    afterChange: logGlobal('Website wording', 'wording'),
  },
  fields: [
    {
      name: 'overrides',
      type: 'json',
      admin: { description: 'The original line, and what this church says there.' },
      validate: (v: unknown) => {
        if (v == null) return true
        if (typeof v !== 'object' || Array.isArray(v)) return 'Wording must be a list of lines.'
        const entries = Object.entries(v as Record<string, unknown>)
        if (entries.length > 2000) return 'Too many lines.'
        return entries.every(([k, val]) => typeof val === 'string' && val.length <= 1200 && k.length <= 1200) || 'Each line must be text, up to 1,200 characters.'
      },
    },
    {
      // Per design: the order the church put its sections in, and the ones it switched off (Edit this page).
      name: 'sections',
      type: 'json',
      validate: (v: unknown) => {
        if (v == null) return true
        if (typeof v !== 'object' || Array.isArray(v)) return 'Sections must be a list per design.'
        const ok = (a: unknown) => Array.isArray(a) && a.length <= 60 && a.every((x) => typeof x === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(x))
        return Object.values(v as Record<string, { order?: unknown; hidden?: unknown }>).every((p) => p && typeof p === 'object' && ok(p.order ?? []) && ok(p.hidden ?? [])) || 'A section list is not in the right shape.'
      },
    },
    {
      // Sections the church added to its page (Edit this page → Add a section). See lib/blocks.ts.
      name: 'blocks',
      type: 'json',
      validate: (v: unknown) => {
        const r = cleanBlocks(v)
        return typeof r === 'string' ? r : true
      },
    },
    {
      // Pages the church added (Growth and Embark). Each is a name, an address and a list of sections.
      name: 'pages',
      type: 'json',
      validate: (v: unknown) => {
        const r = cleanPages(v)
        return typeof r === 'string' ? r : true
      },
    },
    { name: 'editedBy', type: 'text', admin: { readOnly: true } },
  ],
}
