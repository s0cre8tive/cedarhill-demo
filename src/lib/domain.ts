import type { Endpoint } from 'payload'
import { canEmail } from './emailList'
import { pinnedPackage } from './packageView'

/**
 * A church's own web address (its domain).
 *
 * Two paths, both on the "Your web address" screen:
 *  - "I already have one": the church types it, the screen shows the records to add where the domain was
 *    bought, and a Check button says when it is live. The connecting is done by the Kingdom Kit website
 *    (kingdomkit-site, /api/domain), which holds the hosting key. This site only holds a key of its own
 *    (KK_SITE_NAME, KK_SITE_KEY, KK_HOME: set when the site is created), which works for this site only.
 *  - "I need one": the church types the names it would like, sees which look free, and sends the request to
 *    Kingdom Kit, who buys it in the church's name and connects it. Nothing is bought or charged here.
 *
 * On the shared demo nothing is connected or sent: the screen walks through both paths with sample answers.
 */
export type DnsRecord = { type: string; host: string; value: string; why: string }
export type SiteDomain = { name: string; live: boolean; checked: boolean; redirectsTo: string | null; records: DnsRecord[] }
export type DomainState = { mode: 'demo' | 'ask' | 'live'; domains: SiteDomain[]; error?: string }

const env = (k: string) => (process.env[k] || '').trim()
/** This is a church's own site and it was given its key, so it can connect an address by itself. */
export const domainOn = () => Boolean(pinnedPackage() && env('KK_SITE_NAME') && env('KK_SITE_KEY') && env('KK_HOME'))
export const domainMode = (): DomainState['mode'] => (!pinnedPackage() ? 'demo' : domainOn() ? 'live' : 'ask')
export const KK_MAIL = 'getstarted@kingdomkit.co'

/** "https://www.GraceHill.org/visit" → "gracehill.org", or '' when it is not a web address. */
export function cleanDomain(input: string) {
  let d = String(input || '').trim().toLowerCase()
  d = d.replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/\.$/, '').replace(/^www\./, '')
  if (d.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d)) return ''
  if (/(^|\.)(vercel\.app|vercel\.com|now\.sh|kingdomkit\.co|localhost)$/.test(d)) return ''
  return d
}

/** What the demo shows after a name is typed: the two records every church adds, not yet in place. */
export const sampleDomains = (name: string): SiteDomain[] => [
  { name, live: false, checked: true, redirectsTo: null, records: [{ type: 'A', host: '@', value: '76.76.21.21', why: 'Points your address at your site' }] },
  { name: `www.${name}`, live: false, checked: true, redirectsTo: name, records: [{ type: 'CNAME', host: 'www', value: 'cname.vercel-dns.com', why: 'Points www at your site' }] },
]

async function ask(action: 'status' | 'add' | 'check' | 'remove', domain?: string): Promise<{ domains?: SiteDomain[]; error?: string }> {
  try {
    const r = await fetch(`${env('KK_HOME').replace(/\/$/, '')}/api/domain`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ site: env('KK_SITE_NAME'), key: env('KK_SITE_KEY'), action, domain }),
      signal: AbortSignal.timeout(20000),
      cache: 'no-store',
    })
    const j = (await r.json().catch(() => null)) as { domains?: SiteDomain[]; error?: string } | null
    if (!j) return { error: 'We could not check your web address just now. Please try again in a minute.' }
    return j
  } catch {
    return { error: 'We could not check your web address just now. Please try again in a minute.' }
  }
}

export async function domainState(): Promise<DomainState> {
  const mode = domainMode()
  if (mode !== 'live') return { mode, domains: [] }
  const r = await ask('status')
  return { mode, domains: r.domains ?? [], error: r.error }
}

/**
 * Whether a name looks free to register, from the public registration record. "free" and "taken" are a good
 * first look, not a promise: Kingdom Kit confirms before buying. null when the record could not be read.
 */
export async function looksFree(domain: string): Promise<boolean | null> {
  try {
    const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { signal: AbortSignal.timeout(7000), cache: 'no-store', headers: { accept: 'application/rdap+json' } })
    if (r.status === 404) return true
    if (r.ok) return false
    return null
  } catch {
    return null
  }
}

type U = { role?: string; name?: string; email?: string } | null
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)

export const domainEndpoints: Endpoint[] = [
  {
    // POST /api/site-domain { action: 'add' | 'check' | 'remove', domain } — the Pastor / Admin login only.
    path: '/site-domain',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || u.role !== 'admin') return Response.json({ error: 'Only a Pastor / Admin login can change the web address.' }, { status: 403 })
      const b = (await req.json?.().catch(() => null)) as { action?: string; domain?: string } | null
      const action = b?.action === 'add' || b?.action === 'remove' || b?.action === 'check' ? b.action : 'check'
      const name = cleanDomain(String(b?.domain ?? ''))
      if (action !== 'check' && !name) return Response.json({ error: 'Type a web address like yourchurch.org.' }, { status: 400 })
      const mode = domainMode()
      if (mode === 'demo') return Response.json({ mode, domains: action === 'remove' ? [] : name ? sampleDomains(name) : [], sample: true })
      if (mode === 'ask') return Response.json({ error: `Your site is not set up to connect an address by itself yet. Email ${KK_MAIL} and we will connect it for you.` }, { status: 409 })
      const r = await ask(action, name || undefined)
      return Response.json({ mode, ...r }, { status: r.error ? 400 : 200 })
    },
  },
  {
    // POST /api/domain-wish { names: [..], send?: true } — which of up to three names look free; with `send`,
    // emails the request to Kingdom Kit. Nothing is bought here.
    path: '/domain-wish',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || u.role !== 'admin') return Response.json({ error: 'Only a Pastor / Admin login can ask for a web address.' }, { status: 403 })
      const b = (await req.json?.().catch(() => null)) as { names?: unknown; send?: boolean } | null
      const names = [...new Set((Array.isArray(b?.names) ? b.names : []).map((n) => cleanDomain(String(n))).filter(Boolean))].slice(0, 3)
      if (!names.length) return Response.json({ error: 'Type a name like yourchurch.org.' }, { status: 400 })
      const looks = await Promise.all(names.map(async (name) => ({ name, free: await looksFree(name) })))
      if (!b?.send) return Response.json({ looks })
      if (domainMode() === 'demo') return Response.json({ looks, sent: false, sample: true })
      if (!canEmail()) return Response.json({ looks, sent: false, error: `We could not send your request from here. Email ${KK_MAIL} with the names you would like.` }, { status: 409 })
      const brand = (await req.payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { name?: string } | null
      const church = String(brand?.name ?? 'A church')
      const lines = looks.map((l) => `${l.name}: ${l.free === true ? 'looks free' : l.free === false ? 'looks taken' : 'could not check'}`)
      try {
        await req.payload.sendEmail({
          to: KK_MAIL,
          replyTo: u.email,
          subject: `Domain request: ${church}`,
          text: `${church} would like a web address.\n\nIn order of choice:\n${lines.join('\n')}\n\nAsked by ${u.name ?? ''} <${u.email ?? ''}>\nSite: ${env('KK_SITE_NAME') || process.env.NEXT_PUBLIC_SERVER_URL || ''}`,
          html: `<p><b>${esc(church)}</b> would like a web address.</p><p>In order of choice:</p><ol>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol><p>Asked by ${esc(u.name ?? '')} &lt;${esc(u.email ?? '')}&gt;<br>Site: ${esc(env('KK_SITE_NAME') || process.env.NEXT_PUBLIC_SERVER_URL || '')}</p>`,
        })
      } catch {
        return Response.json({ looks, sent: false, error: `We could not send your request from here. Email ${KK_MAIL} with the names you would like.` }, { status: 502 })
      }
      return Response.json({ looks, sent: true })
    },
  },
]
