/**
 * The two feeds a church's site offers to other tools:
 *   /calendar.ics  the church's upcoming events, for Google Calendar, Apple Calendar and Outlook
 *   /sermons.xml   the latest sermons, for feed readers and for "send my newest post" emails in Mailchimp or Kit
 * Both are built from what is already on the site, so there is nothing for staff to keep up.
 * These functions are pure, so they can be tested without a site running.
 */
export type FeedEvent = { id: string; title: string; date: string; time: string; location: string; details: string; link?: string }
export type FeedSermon = { id: string; title: string; preacher: string; date: string; scripture: string; summary: string }

/** "6:00 PM", "5:00 PM & 7:00 PM", "9–11 AM": the first clock time in the words, in 24-hour form. Null when there is none. */
export function firstTime(words: string): { h: number; m: number } | null {
  const m = words.match(/\b(\d{1,2})(?::(\d{2}))?\s*(?:[–-]\s*\d{1,2}(?::\d{2})?\s*)?(am|pm|a\.m\.|p\.m\.)/i)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2] ?? 0)
  if (h < 1 || h > 12 || min > 59) return null
  const pm = /^p/i.test(m[3])
  if (pm && h !== 12) h += 12
  if (!pm && h === 12) h = 0
  return { h, m: min }
}

const two = (n: number) => String(n).padStart(2, '0')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1')
/** Calendar files may not have lines over 75 bytes: longer ones continue on the next line after a space. */
const fold = (line: string) => {
  const out: string[] = []
  let rest = line
  while (Buffer.byteLength(rest) > 74) {
    let cut = 74
    while (Buffer.byteLength(rest.slice(0, cut)) > 74) cut--
    out.push(rest.slice(0, cut))
    rest = ' ' + rest.slice(cut)
  }
  out.push(rest)
  return out.join('\r\n')
}

export function calendarFile({ church, site, events, now = new Date() }: { church: string; site: string; events: FeedEvent[]; now?: Date }): string {
  const host = site.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'church.site'
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kingdom Kit//Church Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(church)}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H']
  for (const e of events) {
    const d = new Date(e.date)
    if (Number.isNaN(d.getTime())) continue
    const ymd = `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}`
    const t = firstTime(e.time)
    lines.push('BEGIN:VEVENT', `UID:event-${e.id}@${host}`, `DTSTAMP:${stamp}`)
    if (t) {
      // The time as the church wrote it, with no time zone: every calendar shows it as that clock time.
      const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), t.h + 1, t.m))
      lines.push(`DTSTART:${ymd}T${two(t.h)}${two(t.m)}00`, `DTEND:${end.getUTCFullYear()}${two(end.getUTCMonth() + 1)}${two(end.getUTCDate())}T${two(end.getUTCHours())}${two(end.getUTCMinutes())}00`)
    } else {
      const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1))
      lines.push(`DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${next.getUTCFullYear()}${two(next.getUTCMonth() + 1)}${two(next.getUTCDate())}`)
    }
    lines.push(`SUMMARY:${esc(e.title)}`)
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`)
    const about = [e.time && !t ? e.time : '', e.details].filter(Boolean).join('\n')
    if (about) lines.push(`DESCRIPTION:${esc(about)}`)
    if (e.link) lines.push(`URL:${e.link}`)
    else if (site) lines.push(`URL:${site.replace(/\/$/, '')}/events/${e.id}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function sermonFeed({ church, site, sermons }: { church: string; site: string; sermons: FeedSermon[] }): string {
  const base = site.replace(/\/$/, '')
  const items = sermons
    .filter((s) => !Number.isNaN(new Date(s.date).getTime()))
    .map((s) => {
      const about = [s.preacher, s.scripture].filter(Boolean).join(' · ')
      const text = [about, s.summary].filter(Boolean).join('. ')
      return `    <item>
      <title>${xml(s.title)}</title>
      <link>${xml(`${base}/watch?s=${s.id}`)}</link>
      <guid isPermaLink="false">sermon-${xml(s.id)}</guid>
      <pubDate>${new Date(s.date).toUTCString()}</pubDate>${text ? `\n      <description>${xml(text)}</description>` : ''}
    </item>`
    })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(church)}: sermons</title>
    <link>${xml(`${base}/watch`)}</link>
    <description>${xml(`The latest messages from ${church}.`)}</description>
    <language>en-us</language>
    <atom:link href="${xml(`${base}/sermons.xml`)}" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`
}

/**
 * An "Add to Google Calendar" link for one meeting. The time is the clock time the church wrote, with no time
 * zone, so it lands at that time on the person's own calendar. With no clock time it is an all-day entry.
 */
export function googleCalendarLink(e: { title: string; date: string; time: string; location: string; details: string }): string {
  const d = new Date(e.date)
  if (Number.isNaN(d.getTime())) return ''
  const day = (x: Date) => `${x.getUTCFullYear()}${two(x.getUTCMonth() + 1)}${two(x.getUTCDate())}`
  const t = firstTime(e.time)
  let dates: string
  if (t) {
    const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), t.h + 1, t.m))
    dates = `${day(d)}T${two(t.h)}${two(t.m)}00/${day(end)}T${two(end.getUTCHours())}${two(end.getUTCMinutes())}00`
  } else {
    dates = `${day(d)}/${day(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)))}`
  }
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates })
  if (e.location) q.set('location', e.location)
  if (e.details) q.set('details', e.details)
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}
