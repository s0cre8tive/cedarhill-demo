import dns from 'dns/promises'
import net from 'net'

/**
 * The head start: read a church's current website and pull out what the setup would otherwise ask for.
 * Everything found is a suggestion. The setup only fills boxes that are still empty, and the church
 * checks each one as it goes.
 */

export type HeadStart = {
  url: string
  name?: string
  town?: string
  street?: string
  cityLine?: string
  phone?: string
  email?: string
  lede?: string
  givingLink?: string
  liveLink?: string
  instagram?: string
  facebook?: string
  youtube?: string
  tiktok?: string
  services?: Array<{ name: string; day: string; time: string }>
  /** Where the logo file lives on the old site. */
  logoUrl?: string
}

const UA = 'Mozilla/5.0 (compatible; KingdomKitSetup/1.0; +https://kingdomkit.co)'
const MAX_HTML = 1_500_000

const privateV4 = (ip: string) => {
  const [a, b] = ip.split('.').map(Number)
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127) || a >= 224
}
const privateV6 = (ip: string) => {
  const s = ip.toLowerCase()
  if (s.startsWith('::ffff:')) return privateV4(s.slice(7))
  return s === '::1' || s === '::' || s.startsWith('fc') || s.startsWith('fd') || s.startsWith('fe8') || s.startsWith('fe9') || s.startsWith('fea') || s.startsWith('feb')
}

/** Only public web addresses: never this server, the host's own network, or a bare IP inside it. */
export async function publicAddress(input: string): Promise<URL> {
  const raw = String(input || '').trim()
  if (!raw || raw.length > 300) throw new Error('Type your website address, like yourchurch.org.')
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
  } catch {
    throw new Error('That does not look like a website address.')
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('That does not look like a website address.')
  if (u.username || u.password || (u.port && u.port !== '80' && u.port !== '443')) throw new Error('That does not look like a public website address.')
  const host = u.hostname.replace(/^\[|\]$/g, '')
  if (!host.includes('.') || /\.(local|internal|localhost|lan|home)$/i.test(host)) throw new Error('That does not look like a public website address.')
  const ips = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => [])
  if (!ips.length) throw new Error('We could not find that website. Check the address and try again.')
  if (ips.some((i) => (net.isIP(i.address) === 6 ? privateV6(i.address) : privateV4(i.address)))) throw new Error('That does not look like a public website address.')
  return u
}

/** Fetches a public page, checking every redirect the same way as the first address. */
export async function fetchPublic(input: string, { ms = 10_000, accept = 'text/html' } = {}): Promise<Response> {
  let u = await publicAddress(input)
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(u, { redirect: 'manual', headers: { 'user-agent': UA, accept }, signal: AbortSignal.timeout(ms) })
    const next = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null
    if (!next) return res
    u = await publicAddress(new URL(next, u).toString())
  }
  throw new Error('That website redirected too many times.')
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;|&#8217;/g, '’')
    .replace(/&ndash;|&#8211;/g, '–')
    .replace(/&mdash;|&#8212;/g, '—')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z]+;/g, ' ')
const clean = (s: unknown, max = 160) => decode(String(s ?? '')).replace(/\s+/g, ' ').trim().slice(0, max)

const textOf = (html: string) =>
  decode(
    html
      .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')

const meta = (html: string, key: string) => {
  const tag = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*>`, 'i'))?.[0]
  return tag ? clean(tag.match(/content=["']([^"']*)["']/i)?.[1], 400) : ''
}

const CHURCHY = /church|chapel|ministr|fellowship|temple|cathedral|assembl|tabernacle|parish|worship|iglesia|baptist|methodist|christian|bible/i

type Ld = Record<string, unknown>
function ldNodes(html: string): Ld[] {
  const out: Ld[] = []
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (v: unknown) => {
        if (Array.isArray(v)) v.forEach(walk)
        else if (v && typeof v === 'object') {
          out.push(v as Ld)
          walk((v as Ld)['@graph'])
        }
      }
      walk(JSON.parse(m[1]))
    } catch {
      /* not valid JSON: skip it */
    }
  }
  return out
}

const to12 = (h: number, min: string, ap: string) => `${h}:${min || '00'} ${ap.toUpperCase().replace(/\./g, '')}`
const DAY = '(Sundays?|Saturdays?|Wednesdays?|Fridays?|Thursdays?|Tuesdays?|Mondays?)'

function servicesIn(text: string): HeadStart['services'] {
  const found: NonNullable<HeadStart['services']> = []
  const seen = new Set<string>()
  // "Sundays at 9:00 & 11:00 AM", "Sunday 10am", "Wednesday Bible Study 7:00 PM"
  const re = new RegExp(`${DAY}\\b([^\\n.]{0,60}?)((?:\\d{1,2}(?::\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?)?\\s*(?:,|&|and|\\+)\\s*)*\\d{1,2}(?::\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?))`, 'gi')
  for (const m of text.matchAll(re)) {
    const day = m[1].replace(/s$/i, '')
    const dayName = day[0].toUpperCase() + day.slice(1).toLowerCase()
    const label = clean(m[2].replace(/\b(at|@|services?|times?|every|mornings?|evenings?|nights?)\b|[:\-–—|•·]/gi, ' '), 40)
    const lastAp = m[3].match(/(a\.?m\.?|p\.?m\.?)\s*$/i)?.[1] ?? 'am'
    for (const t of m[3].matchAll(/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/gi)) {
      const h = Number(t[1])
      if (h < 1 || h > 12) continue
      const time = to12(h, t[2], t[3] || lastAp)
      const key = `${dayName} ${time}`
      if (seen.has(key)) continue
      seen.add(key)
      found.push({ name: label && label.length > 2 && !/^\d/.test(label) ? label : dayName === 'Sunday' ? 'Sunday Worship' : `${dayName} Service`, day: dayName, time })
      if (found.length >= 4) return found
    }
  }
  return found.length ? found : undefined
}

/** Pulls a church's details out of its homepage. Pure: no network. */
export function extract(html: string, base: string): HeadStart {
  const out: HeadStart = { url: base }
  const abs = (href: unknown) => {
    try {
      const u = new URL(String(href), base)
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : ''
    } catch {
      return ''
    }
  }
  const text = textOf(html)
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: m[1].trim(), label: clean(m[2].replace(/<[^>]+>/g, ' '), 60) }))

  // What the site tells Google about itself is the most reliable source.
  const org = ldNodes(html).find((n) => /Church|Organization|PlaceOfWorship|LocalBusiness|NGO/i.test(String(n['@type'])))
  if (org) {
    if (org.name) out.name = clean(org.name, 90)
    if (org.telephone) out.phone = clean(org.telephone, 30)
    if (org.email) out.email = clean(org.email, 90).replace(/^mailto:/i, '')
    const ad = (Array.isArray(org.address) ? org.address[0] : org.address) as Ld | undefined
    if (ad && typeof ad === 'object') {
      if (ad.streetAddress) out.street = clean(ad.streetAddress, 90)
      const line = [clean(ad.addressLocality, 50), [clean(ad.addressRegion, 20), clean(ad.postalCode, 12)].filter(Boolean).join(' ')].filter(Boolean).join(', ')
      if (line) out.cityLine = line
      if (ad.addressLocality) out.town = clean(ad.addressLocality, 50)
    }
    const logo = typeof org.logo === 'string' ? org.logo : (org.logo as Ld | undefined)?.url
    if (logo && abs(logo)) out.logoUrl = abs(logo)
  }

  if (!out.name) {
    const site = meta(html, 'og:site_name')
    const parts = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200)
      .split(/\s+[|–—·•:-]\s+/)
      .map((p) => p.trim())
      .filter((p) => p && !/^(home|welcome|homepage)$/i.test(p))
    out.name = site || parts.find((p) => CHURCHY.test(p)) || parts[0] || undefined
  }

  if (!out.phone) {
    const tel = links.find((l) => /^tel:/i.test(l.href))?.href.replace(/^tel:/i, '').replace(/^\+?1(?=\d{10}$)/, '')
    const m = (tel && tel.replace(/[^\d]/g, '').length === 10 ? tel : '') || text.match(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/)?.[0]
    if (m) {
      const d = m.replace(/[^\d]/g, '')
      out.phone = d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : clean(m, 30)
    }
  }
  if (!out.email) {
    const mail = links.find((l) => /^mailto:/i.test(l.href))?.href.replace(/^mailto:/i, '').split('?')[0]
    if (mail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) out.email = mail.toLowerCase()
  }
  if (!out.street) {
    const st = text.match(/\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Z][A-Za-z0-9.' ]{2,40}?\s(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Way|Highway|Hwy|Pike|Court|Ct|Parkway|Pkwy|Circle|Cir|Place|Pl|Trail|Terrace)\b\.?/)
    if (st) out.street = clean(st[0], 90)
  }
  if (!out.cityLine) {
    const cl = text.match(/\b([A-Z][A-Za-z.' ]{2,30}),\s*([A-Z]{2})\.?\s+(\d{5})(?:-\d{4})?\b/)
    if (cl) {
      out.cityLine = `${cl[1].trim()}, ${cl[2]} ${cl[3]}`
      out.town ??= cl[1].trim()
    }
  }

  const social = (re: RegExp) => links.map((l) => abs(l.href)).find((h) => re.test(h) && !/\/(sharer|share|intent)\b|[?&]u=/.test(h))
  out.facebook = social(/^https?:\/\/(www\.|m\.)?facebook\.com\/[^/?]+/i)
  out.instagram = social(/^https?:\/\/(www\.)?instagram\.com\/[^/?]+/i)
  out.youtube = social(/^https?:\/\/(www\.)?youtube\.com\/(@|c\/|channel\/|user\/)[^/?]+/i)
  out.tiktok = social(/^https?:\/\/(www\.)?tiktok\.com\/@[^/?]+/i)

  const give = links.find((l) => /tithe\.ly|tithely|pushpay|givelify|planningcenter|churchcenter|subsplash|easytithe|vanco|onlinegiving|secure\.myvanco|give\.church/i.test(l.href)) ?? links.find((l) => /^(give|giving|donate|tithe|give online|online giving)\b/i.test(l.label))
  if (give && abs(give.href)) out.givingLink = abs(give.href)
  const live = links.find((l) => /^(watch live|live ?stream|watch online|join us online|live)\b/i.test(l.label)) ?? links.find((l) => /youtube\.com\/.*\/live|\/live\/?$|boxcast|churchonline/i.test(l.href))
  if (live && abs(live.href)) out.liveLink = abs(live.href)

  out.services = servicesIn(text)

  const about = meta(html, 'description') || meta(html, 'og:description')
  if (about && about.length > 30) out.lede = about.slice(0, 260)

  if (!out.logoUrl) {
    const img = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]).find((t) => /logo/i.test(t) && !/sprite|placeholder|data:image/i.test(t))
    const src = img?.match(/\ssrc=["']([^"']+)["']/i)?.[1] ?? img?.match(/data-src=["']([^"']+)["']/i)?.[1]
    if (src && abs(src)) out.logoUrl = abs(src)
  }

  for (const k of Object.keys(out) as Array<keyof HeadStart>) if (out[k] === undefined || out[k] === '') delete out[k]
  return out
}

/** Reads a church's current homepage. */
export async function headStart(input: string): Promise<HeadStart> {
  let res: Response
  try {
    res = await fetchPublic(input)
  } catch (err) {
    if (err instanceof Error && /website|address/i.test(err.message)) throw err
    throw new Error('We could not open that website. Check the address and try again.')
  }
  if (!res.ok || !(res.headers.get('content-type') || '').includes('html')) throw new Error('We could not open that website. Check the address and try again.')
  const html = (await res.text()).slice(0, MAX_HTML)
  return extract(html, res.url || String(input))
}

/** The old site's logo as a small file the setup can show and save. Null when it is missing, huge or not a picture. */
export async function fetchLogo(url: string): Promise<{ dataUrl: string; name: string } | null> {
  try {
    const res = await fetchPublic(url, { ms: 8000, accept: 'image/*' })
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    if (!res.ok || !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(type)) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 200 || buf.length > 1_500_000) return null
    const ext = type === 'image/svg+xml' ? 'svg' : type.split('/')[1].replace('jpeg', 'jpg')
    return { dataUrl: `data:${type};base64,${buf.toString('base64')}`, name: `logo-from-your-site.${ext}` }
  } catch {
    return null
  }
}

export type CheckResult = {
  url: string
  at: string
  score: number
  headline?: string
  basics?: number
  reach?: number
  design?: number | null
  speed?: number | null
  /** Ids of the things the check found missing. */
  missing: string[]
}

/** Asks Kingdom Kit's free website check to score a site. Each run costs Kingdom Kit a few cents. */
export async function runSiteCheck(url: string): Promise<CheckResult> {
  const api = process.env.CHECK_API || 'https://kingdomkit-site.vercel.app/api/check'
  const res = await fetch(`${api}?url=${encodeURIComponent(url)}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(58_000) })
  const j = (await res.json().catch(() => null)) as {
    url?: string
    score?: number
    headline?: string
    basicsScore?: number
    reachScore?: number
    performance?: number | null
    design?: { score?: number } | null
    checks?: Array<{ id: string; pass: boolean }>
    error?: string
  } | null
  if (!res.ok || !j || typeof j.score !== 'number') throw new Error(j?.error || 'The website check did not answer. Try again in a few minutes.')
  return {
    url: j.url || url,
    at: new Date().toISOString(),
    score: j.score,
    headline: j.headline,
    basics: j.basicsScore,
    reach: j.reachScore,
    design: j.design?.score ?? null,
    speed: j.performance ?? null,
    missing: (j.checks ?? []).filter((c) => !c.pass).map((c) => c.id),
  }
}
