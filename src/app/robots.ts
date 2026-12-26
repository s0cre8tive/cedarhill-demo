import type { MetadataRoute } from 'next'
import { currentChurch } from '@/churches/current'
import { siteBase } from '@/lib/seo'

/** Search engines may read the public site, never the dashboard. A draft site asks them to stay out. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const [church, base] = await Promise.all([currentChurch(), siteBase()])
  if (church.fromSetup && !church.published) return { rules: { userAgent: '*', disallow: '/' } }
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/cron'] }, sitemap: `${base}/sitemap.xml` }
}
