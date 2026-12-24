import crypto from 'crypto'
import type { Endpoint } from 'payload'
import { pinnedPackage } from './packageView'
import { setupChecklist } from './setupChecklist'

type U = { role?: string; name?: string; email?: string } | null
const ROLES = ['editor', 'leader'] as const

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
