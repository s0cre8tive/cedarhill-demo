import { WelcomeSeries } from './globals/WelcomeSeries'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig, type CollectionConfig, type GlobalConfig, type Payload } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Translations } from './collections/Translations'
import { Media } from './collections/Media'
import { Events } from './collections/Events'
import { Sermons } from './collections/Sermons'
import { Faqs } from './collections/Faqs'
import { Stories } from './collections/Stories'
import { Articles } from './collections/Articles'
import { Clips } from './collections/Clips'
import { SocialPosts } from './collections/SocialPosts'
import { SiteExtras } from './globals/SiteExtras'
import { Wording } from './globals/Wording'
import { Leaders } from './collections/Leaders'
import { Inbox } from './collections/Inbox'
import { Ministries } from './collections/Ministries'
import { Changes } from './collections/Changes'
import { People } from './collections/People'
import { FollowUps } from './collections/FollowUps'
import { Tags } from './collections/Tags'
import { Attendance } from './collections/Attendance'
import { ServeSlots } from './collections/ServeSlots'
import { Signups } from './collections/Signups'
import { Recaps } from './collections/Recaps'
import { Campuses } from './collections/Campuses'
import { Teams } from './collections/Teams'
import { TeamAnnouncements } from './collections/TeamAnnouncements'
import { TeamPosts } from './collections/TeamPosts'
import { Comments } from './collections/Comments'
import { Notifications } from './collections/Notifications'
import { ReadReceipts } from './collections/ReadReceipts'
import { TeamFiles } from './collections/TeamFiles'
import { resendAdapter } from '@payloadcms/email-resend'
import { Brand } from './globals/Brand'
import { ChurchInfo } from './globals/ChurchInfo'
import { Announcement } from './globals/Announcement'
import { firstRun } from './lib/firstRun'
import { resetDemo } from './lib/demo'
import { setupEndpoints } from './lib/setupEndpoints'
import { aiWriterEndpoints } from './lib/aiWriter'
import { domainEndpoints } from './lib/domain'
import { AiUsage } from './collections/AiUsage'
import { migrations } from './migrations'
import { mailName } from './churches/pinned'
import { SocialConnection } from './globals/SocialConnection'
import { connectLink } from './lib/socialPoster'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL || ''
// The addresses the back office accepts signed-in requests from. The demo answers at two addresses
// (the newer kingdomkit-demo and the original cedarhill-demo), so both are let in there; a church's own
// site lets in only its own address. EXTRA_ORIGINS adds more, comma-separated (a custom domain, say).
const DEMO_ADDRESSES = ['https://kingdomkit-demo.vercel.app', 'https://cedarhill-demo.vercel.app']
const origins = serverURL
  ? [...new Set([serverURL.replace(/\/$/, ''), ...(process.env.KIT_PACKAGE ? [] : DEMO_ADDRESSES), ...(process.env.EXTRA_ORIGINS || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter((o) => /^https?:\/\//.test(o))])]
  : []
const dbUrl = process.env.DATABASE_URL || ''
// Online: Postgres (e.g. Neon). On your computer: a simple SQLite file.
const usePostgres = /^postgres(ql)?:\/\//.test(dbUrl)

// The photo-storage key from Vercel. It is picked out of whatever was pasted, so a key saved with quotes,
// spaces or the whole "BLOB_READ_WRITE_TOKEN=..." line still works. If no key is found, uploads stay off
// instead of stopping the whole site from starting.
const pastedToken = process.env.BLOB_READ_WRITE_TOKEN ?? ''
const blobToken = pastedToken.match(/vercel_blob_rw_[a-z\d]+_[a-z\d]+/i)?.[0]
if (pastedToken && !blobToken) console.warn('BLOB_READ_WRITE_TOKEN does not contain a storage key, so photo uploads are off.')

/** When staff save visitor-facing wording, the site writes its Spanish in the background (lib/spanish.ts). */
const SPANISH_FOR = new Set(['events', 'ministries', 'sermons', 'leaders', 'faqs', 'stories', 'articles', 'clips', 'campuses'])
const writeSpanish = async (doc: unknown, payload: Payload) => {
  try {
    const { ensureSpanishLater, wordingOf } = await import('./lib/spanish')
    await ensureSpanishLater(payload, wordingOf(doc))
  } catch {}
}
const withSpanish = (c: CollectionConfig): CollectionConfig =>
  SPANISH_FOR.has(c.slug) ? { ...c, hooks: { ...c.hooks, afterChange: [...(c.hooks?.afterChange ?? []), async ({ doc, req }) => void (await writeSpanish(doc, req.payload))] } } : c
const withSpanishGlobal = (g: GlobalConfig): GlobalConfig => ({ ...g, hooks: { ...g.hooks, afterChange: [...(g.hooks?.afterChange ?? []), async ({ doc, req }) => void (await writeSpanish(doc, req.payload))] } })

/** Every list in the back office gets a short "how this works" strip above it. */
const withListHelp = <T extends { admin?: { hidden?: unknown; components?: { beforeList?: unknown[] } & Record<string, unknown> } & Record<string, unknown> }>(c: T): T =>
  c.admin?.hidden === true
    ? c
    : ({ ...c, admin: { ...c.admin, components: { ...c.admin?.components, beforeList: [...(c.admin?.components?.beforeList ?? []), '@/components/admin/ListHelp#ListHelp'] } } } as T)

export default buildConfig({
  serverURL,
  // Only the site itself may talk to the API from a browser.
  cors: origins,
  csrf: origins,
  graphQL: { disable: true },
  // Plainer words on the built-in buttons.
  i18n: { translations: { en: { general: { createNew: 'Add new', untitled: 'New' } } } },
  admin: {
    user: Users.slug,
    theme: 'light',
    avatar: 'default',
    meta: {
      titleSuffix: ' · Back Office',
      // A small route that answers with the church's own icon once it has one, and Kingdom Kit's until then.
      icons: [{ rel: 'icon', url: '/tab-icon' }],
      robots: 'noindex, nofollow',
    },
    components: {
      graphics: {
        Logo: '@/components/admin/Brand#Logo',
        Icon: '@/components/admin/Brand#Icon',
      },
      // Demo only: which package you're viewing, with a switch. Hidden when KIT_PACKAGE pins the site.
      header: ['@/components/admin/PackageBar#PackageBar'],
      beforeDashboard: ['@/components/admin/Welcome#Welcome'],
      // Cathedral: the bell with the unread count, on every page.
      actions: ['@/components/admin/Bell#Bell'],
      // The side menu, sorted by job: website, people and follow-up, marketing, Sundays, team, settings.
      beforeNavLinks: ['@/components/admin/SideMenu#SideMenu'],
      afterNavLinks: ['@/components/admin/Brand#ViewSiteLink'],
      views: {
        pipeline: { Component: '@/components/admin/Pipeline#Pipeline', path: '/pipeline' },
        checkin: { Component: '@/components/admin/CheckIn#CheckIn', path: '/check-in' },
        connectCard: { Component: '@/components/admin/ConnectCardQR#ConnectCardQR', path: '/connect-card' },
        // Cathedral: team spaces (/admin/teams and /admin/teams/:id) and My notifications.
        teams: { Component: '@/components/admin/Teams#Teams', path: '/teams' },
        notifications: { Component: '@/components/admin/Notifications#Notifications', path: '/notifications' },
        // The setup questionnaire: design, logo, colors, church details, service times.
        setup: { Component: '@/components/admin/Setup#Setup', path: '/setup' },
        // Photos by where they show, and every outside tool on one screen.
        photos: { Component: '@/components/admin/Easy#Photos', path: '/photos' },
        connections: { Component: '@/components/admin/Easy#Connections', path: '/connections' },
        // The church's own website address: connect one it owns, or ask Kingdom Kit for a new one.
        domain: { Component: '@/components/admin/Easy#Domain', path: '/domain' },
        // Prayer requests, apart from the general Inbox.
        prayer: { Component: '@/components/admin/Easy#Prayer', path: '/prayer' },
        // Where the welcome team lands when they scan a guest's welcome desk code.
        arrive: { Component: '@/components/admin/Arrive#Arrive', path: '/arrive' },
        // Every line of built-in wording on the site, by section, with history.
        wording: { Component: '@/components/admin/Wording#WordingView', path: '/wording' },
        // Marketing: the social post planner.
        planner: { Component: '@/components/admin/Guide#Planner', path: '/planner' },
        // The website, page by page: what is on each page and where each thing is changed.
        website: { Component: '@/components/admin/WebsitePages#WebsitePages', path: '/website' },
        // A month calendar of events, and "How do I…?": every common job with one button to the right screen.
        calendar: { Component: '@/components/admin/Guide#Calendar', path: '/calendar' },
        help: { Component: '@/components/admin/Guide#Help', path: '/help' },
        // Kingdom Kit tutorials: the how-to videos, on every plan.
        tutorials: { Component: '@/components/admin/Guide#Tutorials', path: '/tutorials' },
      },
      afterLogin: ['@/components/admin/Brand#LoginHelp'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  // Nav order = the order staff see in the side menu.
  globals: [Brand, Announcement, ChurchInfo, SiteExtras, Wording].map(withSpanishGlobal).concat([WelcomeSeries, SocialConnection]),
  collections: [Events, Ministries, Sermons, Media, Leaders, Faqs, Stories, Articles, Clips, SocialPosts, People, FollowUps, Tags, Inbox, Attendance, ServeSlots, Signups, Recaps, TeamAnnouncements, Teams, Campuses, TeamPosts, Comments, Notifications, ReadReceipts, TeamFiles, Changes, AiUsage, Translations, Users].map(withSpanish).map(withListHelp),
  // Reminders, confirmations and the Sunday Recap. Turns on when RESEND_API_KEY and EMAIL_FROM are set.
  email:
    process.env.RESEND_API_KEY && process.env.EMAIL_FROM
      ? resendAdapter({
          apiKey: process.env.RESEND_API_KEY,
          defaultFromAddress: process.env.EMAIL_FROM,
          defaultFromName: mailName(),
        })
      : undefined,
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: usePostgres
    ? postgresAdapter({
        pool: { connectionString: dbUrl },
        migrationDir: path.resolve(dirname, 'migrations'),
        // Sets up / updates the database tables automatically when the live site starts.
        prodMigrations: migrations,
      })
    : sqliteAdapter({ client: { url: dbUrl } }),
  sharp,
  onInit: firstRun,
  endpoints: [
    ...setupEndpoints,
    ...aiWriterEndpoints,
    ...domainEndpoints,
    {
      // POST /api/social-connect — office only. Answers with the page where the church links Facebook and Instagram.
      path: '/social-connect',
      method: 'post',
      handler: async (req) => {
        const u = req.user as unknown as { role?: string } | null
        if (!u || (u.role !== 'admin' && u.role !== 'editor')) return Response.json({ error: 'Only the church office can connect accounts.' }, { status: 403 })
        const brand = (await req.payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { name?: string } | null
        const r = await connectLink(req.payload, String(brand?.name ?? 'Church'))
        return Response.json(r, { status: r.url ? 200 : 409 })
      },
    },
    {
      // POST /api/reset-demo — Pastor / Admin only. Turn off with DEMO_RESET=off.
      path: '/reset-demo',
      method: 'post',
      handler: async (req) => {
        const u = req.user as unknown as { role?: string; name?: string; email?: string } | null
        if (process.env.DEMO_RESET === 'off') return Response.json({ error: 'Reset is turned off on this site.' }, { status: 403 })
        if (!u || u.role !== 'admin') return Response.json({ error: 'Only a Pastor / Admin can reset the demo.' }, { status: 403 })
        try {
          await resetDemo(req.payload, u.name || u.email || 'Admin')
          return Response.json({ ok: true })
        } catch (err) {
          req.payload.logger.error({ err, msg: 'Demo reset failed' })
          return Response.json({ error: `The reset didn’t finish: ${(err as Error).message}` }, { status: 500 })
        }
      },
    },
  ],
  plugins: [
    // Online photo storage. Turns on automatically when Vercel Blob is connected.
    // A token that is missing or not in Vercel's format turns storage off instead of taking the whole site down
    // (seen on a preview deployment, Dec 2026).
    vercelBlobStorage({
      enabled: Boolean(blobToken),
      collections: { media: true, 'team-files': true },
      token: blobToken,
      clientUploads: true, // lets staff upload big phone photos
    }),
  ],
})
