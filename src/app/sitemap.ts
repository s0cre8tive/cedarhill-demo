import type { MetadataRoute } from 'next'
import { currentChurch } from '@/churches/current'
import { ownPages } from '@/lib/site'
import { siteBase } from '@/lib/seo'

/** The site map Google reads: the home page, the guest pages, and any pages the church added. A draft site lists nothing. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [church, base] = await Promise.all([currentChurch(), siteBase()])
  if (church.fromSetup && !church.published) return []
  const added = await ownPages().catch(() => [])
  const now = new Date()
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...['visit', 'prayer', 'member', 'salvation', 'connect'].map((p) => ({ url: `${base}/${p}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...added.map((p) => ({ url: `${base}/${p.slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ]
}
