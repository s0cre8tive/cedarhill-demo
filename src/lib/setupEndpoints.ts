import crypto from 'crypto'
import type { Endpoint } from 'payload'
import { pinnedPackage } from './packageView'
import { setupChecklist } from './setupChecklist'
import { fetchLogo, headStart, publicAddress, runSiteCheck, type CheckResult } from './headStart'
import { ADDONS, addonLink, gainsFor, holdBacks, scoreBand, scoreNow } from './checkGains'

type U = { role?: string; name?: string; email?: string } | null
const ROLES = ['editor', 'leader'] as const
/** Checklist items a site cannot go live without. Everything else is a reminder, not a gate. */
export const PUBLISH_NEEDS = ['name', 'where']

/** True when this site can email a new staff member a link to choose their password. */
export const canInviteStaff = () => Boolean(pinnedPackage() && process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.NEXT_PUBLIC_SERVER_URL)

export const setupEndpoints: Endpoint[] = [
  {
    // GET /api/setup-checklist — what the church has made its own and what is still sample content.
    path: '/setup-checklist',
    method: 'get',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || (u.role !== 'admin' && u.role !== 'editor')) return Response.json({ error: 'Sign in as staff to see this.' }, { status: 403 })
      return Response.json({ items: await setupChecklist(req.payload, req.payload.config.routes.admin) })
    },
  },
  {
    // POST /api/setup-headstart { url } — reads the church's current website and returns what it found
    // (name, address, service times, phone, links, logo) for the setup to fill in. Nothing is saved here.
    path: '/setup-headstart',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || (u.role !== 'admin' && u.role !== 'editor')) return Response.json({ error: 'Sign in as staff to use this.' }, { status: 403 })
      const body = (await req.json?.().catch(() => null)) as { url?: string } | null
      try {
        const found = await headStart(String(body?.url ?? ''))
        // The logo and up to four portraits come back as small files the setup can show and later save.
        const [logo, ...portraits] = await Promise.all([
          found.logoUrl ? fetchLogo(found.logoUrl) : null,
          ...(found.people ?? []).slice(0, 4).map((p, i) => (p.photoUrl ? fetchLogo(p.photoUrl, `portrait-${i + 1}`, 500_000) : null)),
        ])
        const people = (found.people ?? []).map((p, i) => ({ name: p.name, title: p.title, bio: p.bio ?? '', photo: portraits[i] ?? null }))
        return Response.json({ found: { ...found, people: undefined }, logo, people })
      } catch (err) {
        return Response.json({ error: err instanceof Error ? err.message : 'We could not open that website.' }, { status: 400 })
      }
    },
  },
  {
    // POST /api/setup-check { url } scores the church's old site with Kingdom Kit's website check and keeps
    // the result, so the dashboard can show what the new site already fixes. { which: 'after' } scores this
    // site once it is published. Each run costs a few cents, so a result is reused for 10 minutes.
    path: '/setup-check',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || (u.role !== 'admin' && u.role !== 'editor')) return Response.json({ error: 'Sign in as staff to use this.' }, { status: 403 })
      const body = (await req.json?.().catch(() => null)) as { url?: string; which?: string } | null
      const after = body?.which === 'after'
      const brand = await req.payload.findGlobal({ slug: 'brand', depth: 0 })
      const field = after ? 'checkAfter' : 'checkBefore'
      const last = brand[field] as CheckResult | null | undefined
      try {
        let url: string
        if (after) {
          // Its own name once that is connected and live; otherwise the address it was given.
          const own = brand.siteDomainLive && brand.siteDomain ? `https://${brand.siteDomain}` : process.env.NEXT_PUBLIC_SERVER_URL
          if (!pinnedPackage() || !own) return Response.json({ error: 'This works on a church’s own site, once it has its own address.' }, { status: 400 })
          if (!brand.published) return Response.json({ error: 'Publish your site first. The check can only read a site that visitors can see.' }, { status: 400 })
          url = own
        } else {
          url = (await publicAddress(String(body?.url ?? ''))).toString()
        }
        if (last?.at && Date.now() - new Date(last.at).getTime() < 10 * 60 * 1000 && (after || last.url.replace(/\/$/, '') === url.replace(/\/$/, ''))) return Response.json({ result: last, reused: true })
        const result = await runSiteCheck(url)
        await req.payload.updateGlobal({ slug: 'brand', data: { [field]: result, ...(after ? {} : { oldSite: url }) }, req })
        return Response.json({ result })
      } catch (err) {
        return Response.json({ error: err instanceof Error ? err.message : 'The website check did not answer.' }, { status: 400 })
      }
    },
  },
  {
    // POST /api/site-publish { on: boolean } — staff put the site live, or take it back to a private draft.
    // Going live needs the basics a visitor looks for first: the church's name, and where and when it meets.
    path: '/site-publish',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || (u.role !== 'admin' && u.role !== 'editor')) return Response.json({ error: 'Sign in as staff to publish.' }, { status: 403 })
      const body = (await req.json?.().catch(() => null)) as { on?: boolean } | null
      const on = body?.on !== false
      const brand = await req.payload.findGlobal({ slug: 'brand', depth: 0 })
      if (!brand.setupDone) return Response.json({ error: 'Finish the setup first.' }, { status: 400 })
      if (on) {
        const items = await setupChecklist(req.payload, req.payload.config.routes.admin)
        const missing = items.filter((i) => PUBLISH_NEEDS.includes(i.key) && !i.done)
        if (missing.length) return Response.json({ error: `Add these before publishing: ${missing.map((i) => i.label.toLowerCase()).join(', ')}.`, missing: missing.map((i) => i.key) }, { status: 400 })
      }
      await req.payload.updateGlobal({ slug: 'brand', data: { published: on, ...(on && !brand.publishedAt ? { publishedAt: new Date().toISOString() } : {}) }, req })
      return Response.json({ ok: true, published: on })
    },
  },
  {
    // GET /api/publish-summary — for the pop-up a church sees on its site straight after publishing:
    // the score (measured if the live site has been checked, otherwise the estimate), what would raise it,
    // and the add-on that would do each thing for them. Staff only.
    path: '/publish-summary',
    method: 'get',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || (u.role !== 'admin' && u.role !== 'editor')) return Response.json({ error: 'Sign in as staff to see this.' }, { status: 403 })
      const admin = req.payload.config.routes.admin
      const [brand, checklist] = await Promise.all([req.payload.findGlobal({ slug: 'brand', depth: 0 }), setupChecklist(req.payload, admin)])
      const before = (brand.checkBefore ?? null) as CheckResult | null
      const after = (brand.checkAfter ?? null) as CheckResult | null
      const gains = gainsFor(before, checklist)
      const est = after ? null : scoreNow(before, gains)
      const offers = !pinnedPackage() || process.env.ADDON_OFFERS === 'on'
      // The add-on that would do a setup step for the church.
      const forTask: Record<string, keyof typeof ADDONS> = { sermons: 'updates', events: 'updates', words: 'words', photos: 'photos', social: 'social' }
      const seen = new Set<string>()
      const offer = (key?: string) => {
        if (!offers || !key || !ADDONS[key] || seen.has(key)) return undefined
        seen.add(key)
        return { name: ADDONS[key].name, does: ADDONS[key].does, link: addonLink(key, String(brand.name || '')) }
      }
      const score = after ? after.score : est ? est.now : null
      const items = after
        ? holdBacks(after, admin, String(brand.name || '')).map((h) => ({ title: h.saw, text: h.todo, href: h.href, action: h.action, points: 0, ours: h.ours, addon: offer(h.addon?.key) }))
        : gains.filter((g) => g.state === 'todo').map((g) => ({ title: g.was, text: g.text, href: g.href, action: g.action, points: g.points, ours: false, addon: offer(g.task ? forTask[g.task] : undefined) }))
      return Response.json({
        name: brand.name || '',
        published: Boolean(brand.published),
        score,
        measured: Boolean(after),
        band: score == null ? null : scoreBand(score),
        before: before && typeof before.score === 'number' ? before.score : null,
        full: est ? est.full : null,
        items,
        // Only a church's own published site can be checked: the check reads the live address.
        canCheck: Boolean(pinnedPackage() && brand.published && ((brand.siteDomainLive && brand.siteDomain) || process.env.NEXT_PUBLIC_SERVER_URL) && !after),
        admin,
      })
    },
  },
  {
    // POST /api/setup-invite — Pastor / Admin only, on a church's own site. Creates the login and emails
    // the person a link to choose their own password, so nobody ever shares one.
    path: '/setup-invite',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || u.role !== 'admin') return Response.json({ error: 'Only a Pastor / Admin can add staff.' }, { status: 403 })
      if (!canInviteStaff()) return Response.json({ error: 'This site cannot send invitations yet. Add staff under People → Staff.' }, { status: 400 })
      const body = (await req.json?.().catch(() => null)) as { name?: string; email?: string; role?: string } | null
      const name = body?.name?.trim()
      const email = body?.email?.trim().toLowerCase()
      const role = ROLES.find((r) => r === body?.role) ?? 'editor'
      if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Response.json({ error: 'Add a name and a working email address.' }, { status: 400 })
      const found = await req.payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true })
      if (found.docs.length) return Response.json({ error: `${email} can already sign in.` }, { status: 409 })
      try {
        // A long random password nobody sees; the emailed link is how they set their own.
        const password = `${crypto.randomBytes(18).toString('base64url')}a1`
        await req.payload.create({ collection: 'users', data: { name, email, role, password } as never, req })
        await req.payload.forgotPassword({ collection: 'users', data: { email }, req, expiration: 1000 * 60 * 60 * 72 })
        return Response.json({ ok: true })
      } catch (err) {
        req.payload.logger.error({ err, msg: 'Could not invite a staff member' })
        return Response.json({ error: 'That invitation could not be sent. Please try again.' }, { status: 500 })
      }
    },
  },
]
