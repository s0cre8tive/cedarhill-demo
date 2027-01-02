import type { Endpoint, Payload } from 'payload'
import { canEmail } from './emailList'
import { pinnedPackage } from './packageView'

/**
 * A church's own website address (its domain).
 *
 * Two paths, both on the "Your website address" screen:
 *  - "I already have one": the church types it, the screen shows the records to add where the domain was
 *    bought, and a Check button says when it is live. The connecting is done by the Kingdom Kit website
 *    (kingdomkit-site, /api/domain), which holds the hosting key. This site only holds a key of its own
 *    (KK_SITE_NAME, KK_SITE_KEY, KK_HOME: set when the site is created), which works for this site only.
 *  - "I need one": the church types the names it would like, sees which are available and what each costs a
 *    year, picks one, says who should own it, and sends the request to Kingdom Kit, who registers it in the
 *    church's name and connects it. One standard domain comes with the plan. Nothing is bought or charged
 *    here yet: buying on the spot comes when payment is switched on.
 *
 * On the shared demo nothing is connected or sent: the screen walks through both paths with sample answers.
 */
export type DnsRecord = { type: string; host: string; value: string; why: string }
export type SiteDomain = { name: string; live: boolean; checked: boolean; redirectsTo: string | null; records: DnsRecord[] }
export type DomainState = { mode: 'demo' | 'ask' | 'live'; domains: SiteDomain[]; published: boolean; secure: boolean; rebuilding?: boolean; error?: string }

const env = (k: string) => (process.env[k] || '').trim()
/** This is a church's own site and it was given its key, so it can connect an address by itself. */
export const domainOn = () => Boolean(pinnedPackage() && env('KK_SITE_NAME') && env('KK_SITE_KEY') && env('KK_HOME'))
export const domainMode = (): DomainState['mode'] => (!pinnedPackage() ? 'demo' : domainOn() ? 'live' : 'ask')
export const KK_MAIL = 'getstarted@kingdomkit.co'
/** The address the site is on today, without the https:// in front. */
export const siteAddress = () => (env('NEXT_PUBLIC_SERVER_URL') || (env('VERCEL_PROJECT_PRODUCTION_URL') ? `https://${env('VERCEL_PROJECT_PRODUCTION_URL')}` : '')).replace(/^https?:\/\//, '').replace(/\/$/, '')

/** "https://www.GraceHill.org/visit" → "gracehill.org", or '' when it is not a website address. */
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

type Answer = { domains?: SiteDomain[]; address?: string | null; rebuilding?: boolean; error?: string }
async function ask(action: 'status' | 'add' | 'check' | 'remove', domain?: string): Promise<Answer> {
  try {
    const r = await fetch(`${env('KK_HOME').replace(/\/$/, '')}/api/domain`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ site: env('KK_SITE_NAME'), key: env('KK_SITE_KEY'), action, domain }),
      signal: AbortSignal.timeout(20000),
      cache: 'no-store',
    })
    const j = (await r.json().catch(() => null)) as Answer | null
    if (!j) return { error: 'We could not check your website address just now. Please try again in a minute.' }
    return j
  } catch {
    return { error: 'We could not check your website address just now. Please try again in a minute.' }
  }
}

/** True when anything answers at this address today: a website is already there. */
export async function hasSite(domain: string): Promise<boolean> {
  for (const start of [`https://${domain}/`, `http://${domain}/`]) {
    try {
      await fetch(start, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(5000), cache: 'no-store' })
      return true
    } catch {
      // nothing answered on this one; try the next
    }
  }
  return false
}
/** True when the padlock is on: the address answers over https. */
export async function padlockOn(domain: string): Promise<boolean> {
  try {
    await fetch(`https://${domain}/`, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(6000), cache: 'no-store' })
    return true
  } catch {
    return false
  }
}

/** Keeps the address and whether it is live in Brand, so the dashboard home and the website check can use it. */
async function remember(payload: Payload, r: Answer) {
  if (!r.domains) return
  const main = r.domains.find((d) => !d.redirectsTo)?.name ?? null
  const live = Boolean(main && r.address === main)
  const brand = (await payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { siteDomain?: string | null; siteDomainLive?: boolean | null } | null
  if (!brand || ((brand.siteDomain ?? null) === main && Boolean(brand.siteDomainLive) === live)) return
  await payload.updateGlobal({ slug: 'brand', data: { siteDomain: main, siteDomainLive: live } as never, overrideAccess: true }).catch(() => null)
}

export async function domainState(payload: Payload): Promise<DomainState> {
  const mode = domainMode()
  const brand = (await payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { published?: boolean | null } | null
  const published = Boolean(brand?.published)
  if (mode !== 'live') return { mode, domains: [], published, secure: false }
  const r = await ask('status')
  await remember(payload, r)
  return { mode, domains: r.domains ?? [], published, secure: r.address ? await padlockOn(r.address) : false, rebuilding: r.rebuilding, error: r.error }
}

/** `price` and `renews` are what the name costs Kingdom Kit; `pay` and `payRenews` are what the church pays after the plan's share. */
export type NameLook = { name: string; free: boolean | null; price?: number; renews?: number; pay?: number; payRenews?: number; premium?: boolean; included?: boolean }

/**
 * The plan covers this many dollars a year of a church's domain (Veronica, Jan 1, 2027). A name that costs
 * Kingdom Kit no more than this, to register and to renew, is included. For a dearer name the church pays only
 * the part over it: a $38 name is $13 to the church. Change the amount with DOMAIN_INCLUDED_UP_TO.
 */
export const includedUpTo = () => {
  const n = Number(env('DOMAIN_INCLUDED_UP_TO'))
  return Number.isFinite(n) && n > 0 ? n : 25
}

/** Reads the hosting company's answer for a list of names. Pure: kept apart so it can be checked without the network. */
export function readSearch(names: string[], body: unknown, limit = includedUpTo()): NameLook[] {
  const rows = (body as { results?: unknown } | null)?.results
  const by = new Map<string, Record<string, unknown>>()
  for (const r of Array.isArray(rows) ? rows : []) if (r && typeof r === 'object' && typeof (r as { domain?: unknown }).domain === 'string') by.set(String((r as { domain: string }).domain).toLowerCase(), r as Record<string, unknown>)
  const money = (v: unknown) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined
  }
  return names.map((name) => {
    const r = by.get(name)
    if (!r) return { name, free: null }
    const free = r.available === true || r.available === 'true'
    if (!free) return { name, free: r.available === false || r.available === 'false' ? false : null }
    const price = money(r.price)
    const renews = money(r.renewalPrice) ?? price
    const premium = r.premium === true || r.premium === 'true'
    const over = (n: number | undefined) => (n === undefined ? undefined : Math.max(0, Math.round((n - limit) * 100) / 100))
    const pay = over(price)
    const payRenews = over(renews)
    return { name, free: true, price, renews, pay, payRenews, premium, included: pay === 0 && payRenews === 0 }
  })
}

/**
 * Whether each name can be registered, and what it costs a year. Asked of the hosting company's public domain
 * search, which needs no key. If that cannot be reached, falls back to the public registration record, which
 * can only say free or taken. null means it could not be checked either way.
 */
export async function lookUp(names: string[]): Promise<NameLook[]> {
  try {
    const r = await fetch('https://api.vercel.com/v1/registrar/domains/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ domains: names }),
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    })
    if (r.ok) {
      const looks = readSearch(names, await r.json().catch(() => null))
      if (looks.some((l) => l.free !== null)) return looks
    }
  } catch {
    // fall through to the registration record
  }
  return Promise.all(names.map(async (name) => ({ name, free: await looksFree(name) })))
}

/** Free or taken, from the public registration record. Used only when the domain search cannot be reached. */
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

/** What a domain's owner record needs. */
export const OWNER_FIELDS = ['first', 'last', 'email', 'phone', 'street', 'city', 'state', 'zip'] as const

type U = { role?: string; name?: string; email?: string } | null
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)

export const domainEndpoints: Endpoint[] = [
  {
    // POST /api/site-domain { action: 'add' | 'check' | 'remove', domain } — the Pastor / Admin login only.
    path: '/site-domain',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || u.role !== 'admin') return Response.json({ error: 'Only a Pastor / Admin login can change the website address.' }, { status: 403 })
      const b = (await req.json?.().catch(() => null)) as { action?: string; domain?: string; sure?: boolean } | null
      const action = b?.action === 'add' || b?.action === 'remove' || b?.action === 'check' ? b.action : 'check'
      const name = cleanDomain(String(b?.domain ?? ''))
      if (action !== 'check' && !name) return Response.json({ error: 'Type a website address like yourchurch.org.' }, { status: 400 })
      const mode = domainMode()
      if (mode === 'demo') return Response.json({ mode, domains: action === 'remove' ? [] : name ? sampleDomains(name) : [], sample: true })
      if (mode === 'ask') return Response.json({ error: `Your site is not set up to connect an address by itself yet. Email ${KK_MAIL} and we will connect it for you.` }, { status: 409 })
      if (action === 'add') {
        const brand = (await req.payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { published?: boolean | null } | null
        if (!brand?.published) return Response.json({ error: 'Publish your site first. That way you can see it working before your own address points to it.' }, { status: 400 })
        // A website is already at this address: say so before anything changes.
        if (!b?.sure && (await hasSite(name))) return Response.json({ mode, confirm: true, name })
      }
      const r = await ask(action, name || undefined)
      await remember(req.payload, r)
      return Response.json({ mode, ...r, secure: r.address ? await padlockOn(r.address) : false }, { status: r.error ? 400 : 200 })
    },
  },
  {
    // POST /api/domain-wish { names: [..], send?: true } — which of up to three names look free; with `send`,
    // emails the request to Kingdom Kit. Nothing is bought here.
    path: '/domain-wish',
    method: 'post',
    handler: async (req) => {
      const u = req.user as unknown as U
      if (!u || u.role !== 'admin') return Response.json({ error: 'Only a Pastor / Admin login can ask for a website address.' }, { status: 403 })
      const b = (await req.json?.().catch(() => null)) as { names?: unknown; send?: boolean; pick?: string; owner?: Record<string, unknown> } | null
      const names = [...new Set((Array.isArray(b?.names) ? b.names : []).map((n) => cleanDomain(String(n))).filter(Boolean))].slice(0, 3)
      if (!names.length) return Response.json({ error: 'Type a name like yourchurch.org.' }, { status: 400 })
      const looks = await lookUp(names)
      if (!b?.send) return Response.json({ looks, includedUpTo: includedUpTo() })
      // Who the name is registered to. A domain has to be registered to a real owner with a real address.
      const o = b.owner ?? {}
      const owner = Object.fromEntries(OWNER_FIELDS.map((k) => [k, String(o[k] ?? '').trim().slice(0, 120)])) as Record<(typeof OWNER_FIELDS)[number], string>
      const missing = OWNER_FIELDS.filter((k) => !owner[k])
      if (missing.length) return Response.json({ looks, sent: false, error: 'Fill in every box under “Who should own this address?” so we can register it in your church’s name.' }, { status: 400 })
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(owner.email)) return Response.json({ looks, sent: false, error: 'That email address does not look right.' }, { status: 400 })
      if (domainMode() === 'demo') return Response.json({ looks, sent: false, sample: true })
      if (!canEmail()) return Response.json({ looks, sent: false, error: `We could not send your request from here. Email ${KK_MAIL} with the names you would like.` }, { status: 409 })
      const brand = (await req.payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)) as { name?: string } | null
      const church = String(brand?.name ?? 'A church')
      const pick = cleanDomain(String(b.pick ?? ''))
      const say = (l: NameLook) =>
        `${l.name}: ${l.free === true ? `available${l.price !== undefined ? `, costs us $${l.price.toFixed(2)} to register, $${(l.renews ?? l.price).toFixed(2)} a year after` : ''}${l.premium ? ', premium name' : ''}${l.included ? ' (included in the plan)' : l.pay !== undefined ? ` (church pays $${l.pay.toFixed(2)} the first year, $${(l.payRenews ?? l.pay).toFixed(2)} a year after)` : ''}` : l.free === false ? 'taken' : 'could not check'}${l.name === pick ? '  <-- THE ONE THEY WANT' : ''}`
      const lines = looks.map(say)
      const who = [`${owner.first} ${owner.last}`, owner.email, owner.phone, owner.street, `${owner.city}, ${owner.state} ${owner.zip}`]
      try {
        await req.payload.sendEmail({
          to: KK_MAIL,
          replyTo: u.email,
          subject: `Domain request: ${church}`,
          text: `${church} would like a website address.\n\n${lines.join('\n')}\n\nRegister it to:\n${who.join('\n')}\n\nAsked by ${u.name ?? ''} <${u.email ?? ''}>\nSite: ${env('KK_SITE_NAME') || process.env.NEXT_PUBLIC_SERVER_URL || ''}`,
          html: `<p><b>${esc(church)}</b> would like a website address.</p><ol>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol><p><b>Register it to:</b><br>${who.map(esc).join('<br>')}</p><p>Asked by ${esc(u.name ?? '')} &lt;${esc(u.email ?? '')}&gt;<br>Site: ${esc(env('KK_SITE_NAME') || process.env.NEXT_PUBLIC_SERVER_URL || '')}</p>`,
        })
      } catch {
        return Response.json({ looks, sent: false, error: `We could not send your request from here. Email ${KK_MAIL} with the names you would like.` }, { status: 502 })
      }
      return Response.json({ looks, sent: true })
    },
  },
]
