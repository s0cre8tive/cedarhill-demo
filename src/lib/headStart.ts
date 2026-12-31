import dns from 'dns/promises'
import net from 'net'
import { countColors, judgeColors, type FoundColors } from './siteColors'
import type { SiteNeeds } from './suggestLook'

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
  /** True when the old site seems to show its service times only inside a picture, which cannot be read. */
  timesInPicture?: boolean
  /** Where the logo file lives on the old site. */
  logoUrl?: string
  /** The big line at the top of the old home page, split for the two headline boxes. */
  headline1?: string
  headline2?: string
  about?: string
  /** Pastors and staff found on the old site. photoUrl is on the old site. */
  people?: Array<{ name: string; title: string; photoUrl?: string; bio?: string }>
  /** The statement of beliefs from the old site's beliefs page, when it has one. */
  beliefs?: { intro?: string; items: Array<{ title: string; text: string; refs: string }> }
  colors?: FoundColors
  /** What the old site has, for suggesting a design. */
  needs?: SiteNeeds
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

/**
 * Words typed in ALL CAPS or With Every Word Capitalized, put back into a sentence: first letter up, the
 * rest down, with days, months, AM/PM and "God", "Jesus", "Christ", "Bible" kept as they should be.
 * Ordinary sentences are left exactly as they were.
 */
const KEEP: Record<string, string> = Object.fromEntries(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'January', 'February', 'March', 'April', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'God', 'Jesus', 'Christ', 'Lord', 'Bible', 'Holy', 'Spirit', 'Easter', 'Christmas', 'He', 'His', 'Him', 'AM', 'PM', 'I'].map((w) => [w.toLowerCase(), w]))
export function calm(s: string): string {
  const words = s.split(' ').filter(Boolean)
  const letters = words.filter((w) => /[A-Za-z]{2,}/.test(w))
  if (letters.length < 3) return s
  const shouting = letters.filter((w) => w === w.toUpperCase()).length / letters.length > 0.6
  const titled = letters.filter((w) => /^[A-Z]/.test(w)).length / letters.length > 0.65 && letters.length >= 8
  if (!shouting && !titled) return s
  // "He" and "His" stay capital only where the line is about God.
  const godly = /\b(god|jesus|christ|lord)\b/i.test(s)
  const out = words.map((w) => w.replace(/[A-Za-z']+/g, (x) => { const k = KEEP[x.toLowerCase()]; return k && (godly || !/^(he|his|him)$/i.test(x)) ? k : x.toLowerCase() })).join(' ')
  return out.replace(/^([^A-Za-z]*)([a-z])/, (_, a, b) => a + b.toUpperCase()).replace(/([.!?]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase())
}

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
// "Sabbath" is Saturday for churches that keep it, and "Divine Worship" is their main Saturday service.
const DAY = '(Sundays?|Saturdays?|Wednesdays?|Fridays?|Thursdays?|Tuesdays?|Mondays?|Sabbaths?|Divine (?:Worship|Service|Hour))'

function servicesIn(text: string): HeadStart['services'] {
  const found: NonNullable<HeadStart['services']> = []
  const seen = new Set<string>()
  // "Sundays at 9:00 & 11:00 AM", "Sunday 10am", "Wednesday Bible Study 7:00 PM"
  const re = new RegExp(`${DAY}\\b([^\\n.]{0,60}?)((?:\\d{1,2}(?::\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?)?\\s*(?:,|&|and|\\+)\\s*)*\\d{1,2}(?::\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?))`, 'gi')
  for (const m of text.matchAll(re)) {
    const divine = /^divine/i.test(m[1])
    // "Divine Worship 11:00" counts only on a page that also speaks of the Sabbath or of Adventists.
    if (divine && !/sabbath|adventist/i.test(text)) continue
    const sabbath = divine || /^sabbath/i.test(m[1])
    const day = sabbath ? 'Saturday' : m[1].replace(/s$/i, '')
    const dayName = day[0].toUpperCase() + day.slice(1).toLowerCase()
    let label = clean(m[2].replace(/\b(at|@|services?|times?|every|mornings?|evenings?|nights?)\b|[:\-–—|•·]/gi, ' '), 40)
    if (divine) label = 'Divine Worship'
    else if (sabbath) label = label && label.length > 2 && !/^\d/.test(label) ? (/^sabbath/i.test(label) ? label : `Sabbath ${label}`) : 'Sabbath Worship'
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
  // Two services with one name are told apart by their time ("9:00 AM Worship", "11:00 AM Worship").
  const twice = new Set(found.map((f) => f.name).filter((n, i, all) => all.indexOf(n) !== i))
  for (const f of found) if (twice.has(f.name)) f.name = `${f.time} ${f.name.replace(/^(Sunday|Saturday|Wednesday|Friday|Thursday|Tuesday|Monday)\s+/i, '')}`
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
  // No weekend time in the words, but a picture that looks like a schedule: say so, because Google cannot read it either.
  if (!out.services?.some((x) => x.day === 'Sunday' || x.day === 'Saturday')) {
    const pics = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0])
    if (pics.some((t) => /(service|worship|sabbath|sunday|saturday|weekly)[^"'>]{0,30}(times?|schedule|hours)|(times?|schedule)[^"'>]{0,30}(service|worship)/i.test((t.match(/\salt=["']([^"']*)["']/i)?.[1] ?? '') + ' ' + (t.match(/\ssrc=["']([^"']*)["']/i)?.[1] ?? '').split('/').pop()))) out.timesInPicture = true
  }

  const about = meta(html, 'description') || meta(html, 'og:description')
  if (about && about.length > 30) out.lede = about.slice(0, 260)

  if (!out.logoUrl) {
    const img = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]).find((t) => /logo/i.test(t) && !/sprite|placeholder|data:image/i.test(t))
    const src = img?.match(/\ssrc=["']([^"']+)["']/i)?.[1] ?? img?.match(/data-src=["']([^"']+)["']/i)?.[1]
    if (src && abs(src)) out.logoUrl = abs(src)
  }

  // The big line at the top of the page, unless it is only the church's name or a greeting.
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => clean(m[1].replace(/<br\s*\/?>/gi, ' | ').replace(/<[^>]+>/g, ' '), 120)).find((t) => t.length >= 8 && t.length <= 90 && t.toLowerCase() !== (out.name ?? '').toLowerCase() && !/^(welcome|home)$/i.test(t))
  if (h1) {
    const parts = h1.includes('|') ? h1.split('|').map((p) => p.trim()).filter(Boolean) : (h1.match(/^(.+?[.!?])\s+(.+)$/)?.slice(1) ?? [h1])
    out.headline1 = parts[0]
    if (parts[1]) out.headline2 = parts.slice(1).join(' ')
  }

  // Many church sites have no <h1> at all (page builders use smaller headings for the big line). Then the
  // first sizeable heading on the page stands in, skipping menu labels, section labels and people's names.
  if (!out.headline1) {
    const skip = /^(contact( us)?|service times?:?|location|directions|follow us|connect|menu|home|about( us)?|welcome|give|giving|sow a seed|events?|ministries|sermons?|watch( live)?|subscribe|newsletter|our (pastors?|staff|team|leaders?))$/i
    const big = [...html.replace(/<(script|style|noscript|svg|template|nav|footer)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
      .map((m) => clean(m[2].replace(/<br\s*\/?>/gi, ' | ').replace(/<[^>]+>/g, ' '), 120))
      .find((t) => t.length >= 12 && t.length <= 70 && t.split(' ').length >= 3 && t.toLowerCase() !== (out.name ?? '').toLowerCase() && !skip.test(t) && !/\b(dr|rev|pastor|bishop|apostle|elder)\b\.?/i.test(t) && !/copyright|©|\d{3}[-.) ]\d{3}/i.test(t))
    if (big) {
      const parts = big.includes('|') ? big.split('|').map((p) => p.trim()).filter(Boolean) : [big]
      out.headline1 = calm(parts[0])
      if (parts[1]) out.headline2 = calm(parts.slice(1).join(' '))
    }
  }
  if (out.headline1) out.headline1 = calm(out.headline1)
  if (out.headline2) out.headline2 = calm(out.headline2)

  // No description for Google: the first short paragraph on the page that reads like a welcome stands in.
  if (!out.lede) {
    const line = [...html.replace(/<(script|style|noscript|svg|template|nav|footer|form)\b[\s\S]*?<\/\1>/gi, ' ').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => clean(m[1].replace(/<[^>]+>/g, ' '), 260))
      .find((t) => t.length >= 40 && t.split(' ').length >= 7 && !/copyright|©|all rights reserved|cookie|subscribe|\d{3}[-.) ]\d{3}[-. ]\d{4}|\b\d{5}\b|\b\d{1,2}(:\d{2})? ?(am|pm)\b/i.test(t))
    if (line) out.lede = calm(line)
  }

  const nav = html.match(/<nav\b[\s\S]*?<\/nav>/i)?.[0] ?? html.match(/<header\b[\s\S]*?<\/header>/i)?.[0] ?? ''
  const menu = new Set([...nav.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => clean(m[1].replace(/<[^>]+>/g, ' '), 40).toLowerCase()).filter((t) => t.length > 1)).size
  const labels = links.map((l) => l.label.toLowerCase())
  const MIN = /\b(kids|children|youth|students|men|women|young adults|seniors|worship|music|choir|small groups|life groups|outreach|missions|prayer|marriage|singles|college|care|recovery)\b/
  out.needs = {
    menu: menu || undefined,
    sermons: labels.some((l) => /sermon|messages|teaching|podcast/.test(l)),
    events: labels.some((l) => /events|calendar/.test(l)),
    video: Boolean(out.liveLink) || /youtube\.com\/embed|player\.vimeo|<video\b/i.test(html),
    campuses: /\b(campuses|our locations|multi-?site|choose (a|your) (campus|location))\b/i.test(text),
    ministries: new Set(labels.map((l) => l.match(MIN)?.[1]).filter(Boolean)).size,
  }

  for (const k of Object.keys(out) as Array<keyof HeadStart>) if (out[k] === undefined || out[k] === '') delete out[k]
  return out
}

const NAME = /^(?:(Pastor|Senior Pastor|Lead Pastor|Rev\.?|Reverend|Dr\.?|Bishop|Elder|Minister|Apostle|First Lady|Lady|Deacon|Deaconess|Evangelist|Prophetess|Overseer|Mother|Father|Fr\.?)\s+)?((?:[A-Z][a-zA-Z'’.-]+\s+){1,3}[A-Z][a-zA-Z'’-]+(?:,?\s+(?:Jr|Sr|II|III)\.?)?)$/
const ROLE = /pastor|minister|director|elder|bishop|worship|youth|children|kids|administrator|secretary|deacon|leader|coordinator|founder|overseer|reverend|first lady|apostle|evangelist|associate|assistant|trustee|treasurer|clerk|music/i

/** People on a staff or leadership page: a photo followed closely by a name and a title. Pure. */
export function peopleIn(html: string, base: string): NonNullable<HeadStart['people']> {
  const body = html.replace(/<(script|style|noscript|svg|template|header|nav|footer)\b[\s\S]*?<\/\1>/gi, ' ')
  const found: NonNullable<HeadStart['people']> = []
  const seen = new Set<string>()
  const imgs = [...body.matchAll(/<img\b[^>]*>/gi)]
  for (const [i, m] of imgs.entries()) {
    const tag = m[0]
    if (/logo|icon|sprite|banner|badge/i.test(tag)) continue
    const src = tag.match(/\s(?:src|data-src|data-lazy-src)=["']([^"']+)["']/i)?.[1]
    const start = (m.index ?? 0) + tag.length
    const stop = Math.min(start + 1400, imgs[i + 1]?.index ?? body.length)
    const lines = textOf(body.slice(start, stop)).split('\n').map((l) => l.trim()).filter((l) => l.length > 1).slice(0, 5)
    const alt = clean(tag.match(/\salt=["']([^"']*)["']/i)?.[1], 80)
    let name = ''
    let title = ''
    for (const line of [...lines.slice(0, 3), alt]) {
      const hit = line.length <= 48 ? line.match(NAME) : null
      if (hit && !ROLE.test(hit[2])) {
        name = hit[2].trim()
        title = hit[1] ? hit[1].replace(/\.$/, '') : ''
        break
      }
    }
    if (!name) continue
    const role = lines.find((l) => l !== name && !l.includes(name) && l.length <= 60 && ROLE.test(l))
    if (role) title = role
    if (!title) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    let photoUrl: string | undefined
    try {
      if (src && !/^data:/i.test(src)) photoUrl = new URL(src, base).toString()
    } catch {
      /* no usable photo address */
    }
    // A sentence or more about them, when the page has one right under their name.
    const about = textOf(body.slice(start, stop)).split('\n').map((l) => l.trim()).find((l) => l.length >= 80 && !l.startsWith(name + ' |'))
    found.push({ name, title: clean(title, 60), photoUrl, bio: about ? clean(about, 1200) : undefined })
    if (found.length >= 6) break
  }
  return found
}

/** A few paragraphs from an About page. Pure. */
export function aboutIn(html: string): string | undefined {
  const main = (html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? html).replace(/<(script|style|noscript|svg|header|nav|footer|form)\b[\s\S]*?<\/\1>/gi, ' ')
  const paras = [...main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => clean(m[1].replace(/<[^>]+>/g, ' '), 600)).filter((p) => p.length >= 90 && !/cookie|copyright|all rights reserved|subscribe/i.test(p))
  const pick = paras.slice(0, 2).join('\n\n')
  return pick ? pick.slice(0, 900) : undefined
}

const REF = /\b(?:[1-3] ?)?[A-Z][a-z]+\.? \d{1,3}:\d{1,3}/

/**
 * A statement of beliefs from a beliefs page: each heading with the paragraph under it, or, on a page with
 * no headings, each paragraph that begins "We believe". Scripture references in a closing bracket are
 * lifted out into their own line. Needs at least three to count. Pure.
 */
export function beliefsIn(html: string): HeadStart['beliefs'] {
  const main = (html.match(/<main\b[\s\S]*?<\/main>/i)?.[0] ?? html).replace(/<(script|style|noscript|svg|template|header|nav|footer|form|button)\b[\s\S]*?<\/\1>/gi, ' ')
  const parts = [...main.matchAll(/<(h[2-6]|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => ({ head: /^h/i.test(m[1]), text: clean(m[2].replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' '), 1700) }))
    .filter((x) => x.text.length > 1)
  const junk = /subscribe|newsletter|stay connected|follow us|contact|copyright|cookie|learn more|read (now|more)|sign up|donate|give online/i
  const split = (text: string) => {
    const m = text.match(/\s*[([]([^()[\]]{4,220})[)\]]\.?\s*$/)
    return m && REF.test(m[1]) ? { text: text.slice(0, m.index).trim(), refs: m[1].replace(/\s*[;,]\s*(?=(?:[1-3] ?)?[A-Z])/g, '; ').trim().slice(0, 200) } : { text, refs: '' }
  }
  const items: Array<{ title: string; text: string; refs: string }> = []
  let intro = ''
  let open: { title: string; body: string[] } | null = null
  const close = () => {
    if (open && open.body.join(' ').length >= 40 && !junk.test(open.title)) items.push({ title: open.title, ...split(open.body.join(' ').slice(0, 1500)) })
    open = null
  }
  for (const x of parts) {
    if (x.head) {
      close()
      if (x.text.length <= 78) open = { title: x.text.replace(/^\d+[.)]\s*/, '').replace(/[:.]$/, ''), body: [] }
    } else if (open) open.body.push(x.text)
    else if (!intro && !items.length && x.text.length >= 60 && x.text.length <= 600 && !junk.test(x.text)) intro = x.text
  }
  close()
  let out = items
  if (out.length < 3) {
    out = parts.filter((x) => !x.head && /^we believe\b/i.test(x.text) && x.text.length >= 40).map((x) => ({ title: '', ...split(x.text.slice(0, 1500)) }))
    if (intro && /^we believe\b/i.test(intro)) intro = ''
  }
  return out.length >= 3 ? { intro: intro || undefined, items: out.slice(0, 24) } : undefined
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
  const base = res.url || String(input)
  const out = extract(html, base)

  // A second look, on the same site only: its About page, its staff page and its styles. Each is optional
  // and short-lived, so a slow page never holds up the setup.
  const origin = new URL(base).origin
  const page = async (re: RegExp, from = html) => {
    const hit = [...from.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: m[1], label: clean(m[2].replace(/<[^>]+>/g, ' '), 60) })).find((l) => re.test(l.label))
    if (!hit) return ''
    try {
      const u = new URL(hit.href, base)
      if (u.origin !== origin) return ''
      const r = await fetchPublic(u.toString(), { ms: 7000 })
      return r.ok && (r.headers.get('content-type') || '').includes('html') ? (await r.text()).slice(0, MAX_HTML) : ''
    } catch {
      return ''
    }
  }
  const sheets = [...html.matchAll(/<link\b[^>]*rel=["'][^"']*stylesheet[^"']*["'][^>]*>/gi)]
    .map((m) => m[0].match(/href=["']([^"']+)["']/i)?.[1])
    .filter((h): h is string => Boolean(h) && !/fonts\.googleapis|font-?awesome|bootstrap|icon/i.test(String(h)))
    .slice(0, 3)
  const [aboutHtml, staffHtml, ...css] = await Promise.all([
    page(/^(about|about us|who we are|our story|our church)$/i),
    page(/staff|leadership|our team|our pastors?|meet (the|our)|pastors?$/i),
    ...sheets.map(async (h) => {
      try {
        const r = await fetchPublic(new URL(h, base).toString(), { ms: 6000, accept: 'text/css,*/*' })
        return r.ok ? (await r.text()).slice(0, 400_000) : ''
      } catch {
        return ''
      }
    }),
  ])
  if (aboutHtml) out.about = aboutIn(aboutHtml)
  // The beliefs page: linked from the home page, or from the About page, or the About page itself.
  const BELIEFS = /belie|statement of faith|our faith|doctrin|what we teach|creed|essentials/i
  const beliefsHtml = (await page(BELIEFS)) || (aboutHtml ? await page(BELIEFS, aboutHtml) : '')
  const beliefs = (beliefsHtml ? beliefsIn(beliefsHtml) : undefined) ?? (aboutHtml ? beliefsIn(aboutHtml) : undefined)
  if (beliefs) out.beliefs = beliefs
  const people = [...(staffHtml ? peopleIn(staffHtml, base) : []), ...peopleIn(html, base)]
  if (people.length) out.people = people.filter((p, i) => people.findIndex((q) => q.name === p.name) === i).slice(0, 6)
  const inline = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n') + [...html.matchAll(/\sstyle=["']([^"']+)["']/gi)].map((m) => m[1]).join(';')
  const theme = html.match(/<meta[^>]+name=["']theme-color["'][^>]*>/i)?.[0].match(/content=["'](#[0-9a-fA-F]{6})["']/i)?.[1]
  const colors = judgeColors(countColors(`${inline}\n${css.join('\n')}`), theme)
  if (colors) out.colors = colors
  return out
}

/** The old site's logo as a small file the setup can show and save. Null when it is missing, huge or not a picture. */
export async function fetchLogo(url: string, stem = 'logo-from-your-site', max = 800_000): Promise<{ dataUrl: string; name: string } | null> {
  try {
    const res = await fetchPublic(url, { ms: 8000, accept: 'image/*' })
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    if (!res.ok || !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(type)) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 200 || buf.length > max) return null
    const ext = type === 'image/svg+xml' ? 'svg' : type.split('/')[1].replace('jpeg', 'jpg')
    return { dataUrl: `data:${type};base64,${buf.toString('base64')}`, name: `${stem}.${ext}` }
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
