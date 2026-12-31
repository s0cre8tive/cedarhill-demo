'use client'

import { BELIEFS_INTRO, SAMPLE_BELIEFS } from '../../churches/beliefs'
import { TRADITIONS, guessTradition, leaderExample, reword, starterBeliefs, traditionOf } from '../../churches/traditions'
import React, { useEffect, useMemo, useState } from 'react'
import type { FoundColors } from '../../lib/siteColors'
import { suggestLook, type CheckNeeds, type SiteNeeds } from '../../lib/suggestLook'
import { Writer } from '../Writer'
import { contrast, isHex, luminance, readable, textOn } from '../../churches/color'
import { fontsFor } from '../../churches/fonts'
import type { ChecklistItem } from '../../lib/setupChecklist'

type Id = string | number
type Service = { name: string; day: string; time: string }
type LookCard = { slug: string; name: string; tier: string; blurb: string; bg: string; main: string; accent: string; sample: string; shot: string }
type LeaderRow = { id?: Id; name: string; title: string; bio: string; story?: string; photo: string; file?: File | null }
type BeliefRow = { title: string; text: string; refs: string }
type MinistryRow = { id?: Id; name: string; meets: string; leaderName: string; tagline: string; photo?: string; file?: File | null }
type Spot = 'hero' | 'gallery' | 'visit'
type Pick = { file: File; alt: string; url: string }
type FontPick = { key: string; label: string; css: string; google: string }

export type SetupStart = {
  demo: boolean
  done: boolean
  name: string
  short: string
  town: string
  look: string
  logo: string
  logoDark: string
  mark: string
  main: string
  accent: string
  street: string
  cityLine: string
  phone: string
  email: string
  givingLink: string
  services: Service[]
  headline1: string
  headline2: string
  lede: string
  about: string
  liveLink: string
  fontHead: string
  fontBody: string
  bg: string
  ink: string
  dark: string
  dashName: string
  dashMain: string
  dashAccent: string
  dashFontHead: string
  dashFontBody: string
  onlineOnly: boolean
  /** The church's tradition (churches/traditions.ts). Empty until one is picked. */
  tradition: string
  fonts: { head: FontPick[]; body: FontPick[] }
  handle: string
  instagram: string
  facebook: string
  youtube: string
  tiktok: string
  notifyEmail: string
  analyticsId: string
  leaders: LeaderRow[]
  beliefsIntro: string
  beliefs: BeliefRow[]
  /** Sample pastors to remove when the church adds its own. */
  replaceLeaders: Id[]
  ministries: MinistryRow[]
  replaceMinistries: Id[]
  photoCounts: Record<Spot, number>
  canInvite: boolean
  /** Embark with the writing helper switched on: offer "Help me write" under the text boxes. */
  canAI: boolean
  /** Growth and Embark: a header video, on the designs named in videoLooks. */
  canVideo: boolean
  videoLooks: string[]
  video: { id: Id; url: string } | null
  openAt: string
  looks: LookCard[]
}

const ALL_STEPS = [
  { key: 'church', tab: 'Your church', title: 'Tell us about your church' },
  { key: 'design', tab: 'Design', title: 'Pick your design' },
  { key: 'logo', tab: 'Logo', title: 'Add your logo' },
  { key: 'colors', tab: 'Colors and fonts', title: 'Choose your colors and fonts' },
  { key: 'where', tab: 'Where and when', title: 'Where and when you meet' },
  { key: 'words', tab: 'Homepage words', title: 'Words for your homepage' },
  { key: 'pastors', tab: 'Pastors', title: 'Who leads your church' },
  { key: 'beliefs', tab: 'Beliefs', title: 'What your church believes' },
  { key: 'ministries', tab: 'Ministries', title: 'Your ministries' },
  { key: 'photos', tab: 'Photos', title: 'Add your photos' },
  { key: 'connect', tab: 'Links', title: 'Stay connected' },
  { key: 'team', tab: 'Your team', title: 'Invite your team' },
] as const
type StepKey = (typeof ALL_STEPS)[number]['key']

/** Ministries most churches have. Tapping one adds it; every name can be changed. */
const MINISTRY_IDEAS: Array<Omit<MinistryRow, 'id' | 'leaderName'>> = [
  { name: 'Kids', tagline: 'Birth through 5th grade', meets: 'Sundays · during service' },
  { name: 'Youth', tagline: 'Middle and high school', meets: 'Wednesdays · 7:00 PM' },
  { name: 'Worship Team', tagline: 'Musicians, singers and tech', meets: 'Thursdays · rehearsal' },
  { name: 'Small Groups', tagline: 'Study, prayer and friendship in homes', meets: 'Weeknights' },
  { name: 'Prayer Team', tagline: 'Standing with you in prayer', meets: 'Sundays · before service' },
  { name: 'Outreach', tagline: 'Serving our neighbors', meets: 'Saturdays' },
  { name: 'Men', tagline: 'Brotherhood and Bible study', meets: 'First Saturday · 8:00 AM' },
  { name: 'Women', tagline: 'Friendship and Bible study', meets: 'Second Saturday · 10:00 AM' },
  { name: 'Young Adults', tagline: 'College and twenties', meets: 'Fridays · 7:00 PM' },
  { name: 'Seniors', tagline: 'Fellowship for 55 and up', meets: 'Tuesdays · 11:00 AM' },
  { name: 'Marriage', tagline: 'Stronger together', meets: 'Monthly' },
  { name: 'Welcome Team', tagline: 'Greeters, ushers and coffee', meets: 'Sundays' },
]

const PHOTO_SPOTS: Array<{ spot: Spot; label: string; hint: string; max: number; alt: string }> = [
  { spot: 'hero', label: 'Header photos', hint: 'The big photos at the top of your homepage. Wide photos of your people worshipping or together work best.', max: 3, alt: 'worship service' },
  { spot: 'gallery', label: 'Around the page', hint: 'Shown beside About and in the photo strip: fellowship, kids, serving.', max: 3, alt: 'church family' },
  { spot: 'visit', label: 'Plan your visit', hint: 'One friendly photo: your front door, a greeter, your lobby.', max: 1, alt: 'welcome' },
]

const json = { 'Content-Type': 'application/json' }
async function send(url: string, method: string, data?: Record<string, unknown>) {
  const res = await fetch(url, { method, credentials: 'include', headers: data ? json : undefined, body: data ? JSON.stringify(data) : undefined })
  const j = await res.json().catch(() => null)
  if (!res.ok) throw new Error(j?.errors?.[0]?.message || j?.error || `Could not save (${res.status}).`)
  return j
}
/** Saves one settings page through the dashboard's own API (the signed-in staff member's permissions apply). */
const saveGlobal = (slug: string, data: Record<string, unknown>) => send(`/api/globals/${slug}`, 'POST', data)

/**
 * Files straight from a designer or a phone are often huge, and the host refuses uploads over about 4 MB,
 * so big ones are scaled down in the browser first. Logos stay PNG to keep a clear background; photos become
 * JPEG. SVG files are small already and pass through untouched.
 */
async function shrink(file: File, kind: 'logo' | 'photo'): Promise<File> {
  if (file.type === 'image/svg+xml') return file
  try {
    const img = await createImageBitmap(file)
    const max = kind === 'logo' ? 1600 : 2400
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    if (scale === 1 && file.size < 1_500_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const type = kind === 'logo' ? 'image/png' : 'image/jpeg'
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.86))
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + (kind === 'logo' ? '.png' : '.jpg'), { type }) : file
  } catch {
    return file
  }
}

async function upload(original: File, alt: string, spot: string, kind: 'logo' | 'photo'): Promise<Id> {
  const file = await shrink(original, kind)
  const body = new FormData()
  body.append('file', file)
  body.append('_payload', JSON.stringify({ alt, spot }))
  const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
  const j = await res.json().catch(() => null)
  if (!res.ok || !j?.doc?.id) throw new Error('That file could not be uploaded.')
  return j.doc.id
}

/** How to create each page a church may not have yet. Each opens the platform in a new window. */
const HOW_TO: Array<{ name: string; field: 'facebook' | 'instagram' | 'youtube' | 'tiktok' | 'analyticsId'; why: string; steps: string[]; example: string; open: string; button: string }> = [
  {
    name: 'Facebook Page',
    field: 'facebook',
    why: 'Where most church families already are.',
    steps: ['Sign in to Facebook with your own account. A Page is separate from your profile.', 'Choose “Create new Page”, type your church’s name and pick the category “Church”.', 'Add your logo as the profile picture and a photo of your people as the cover.', 'Open your new Page, copy the address from the top of the window, and paste it into the Facebook box above.'],
    example: 'https://facebook.com/gracecommunitychurch',
    open: 'https://www.facebook.com/pages/create',
    button: 'Open Facebook to create a Page',
  },
  {
    name: 'Instagram',
    field: 'instagram',
    why: 'Photos and short videos from Sunday.',
    steps: ['Sign up with the church office email, not a personal one, so the account stays with the church.', 'Pick a username close to your church’s name, and use the same one on every platform if you can.', 'Add your logo and a one-line welcome with your service times.', 'Paste the address of your profile into the Instagram box above.'],
    example: 'https://instagram.com/gracecommunity',
    open: 'https://www.instagram.com/accounts/emailsignup/',
    button: 'Open Instagram to sign up',
  },
  {
    name: 'YouTube channel',
    field: 'youtube',
    why: 'Sermons and your livestream.',
    steps: ['Sign in with the church’s Google account.', 'Choose your picture at the top right, then “Create a channel”, and name it after your church.', 'Open your channel and copy its address. It starts with youtube.com/@.', 'Paste it into the YouTube box above.'],
    example: 'https://youtube.com/@gracecommunity',
    open: 'https://www.youtube.com/',
    button: 'Open YouTube',
  },
  {
    name: 'TikTok',
    field: 'tiktok',
    why: 'Optional. Short clips that reach younger people.',
    steps: ['Sign up with the church office email.', 'Use the same username as your Instagram.', 'Paste the address of your profile into the TikTok box above.'],
    example: 'https://tiktok.com/@gracecommunity',
    open: 'https://www.tiktok.com/signup',
    button: 'Open TikTok to sign up',
  },
  {
    name: 'Google Analytics',
    field: 'analyticsId',
    why: 'See how many people visit your site.',
    steps: ['Sign in with the church’s Google account and choose “Start measuring”.', 'Name the account after your church. For the property, use your church’s name again.', 'Choose “Web”, type your website address, and create the stream.', 'Copy the Measurement ID. It starts with G-. Paste it into the Google Analytics ID box above.'],
    example: 'G-AB12CD34EF',
    open: 'https://analytics.google.com/',
    button: 'Open Google Analytics',
  },
]

const blankLeader = (): LeaderRow => ({ name: '', title: '', bio: '', photo: '' })

export function SetupClient({ start, admin }: { start: SetupStart; admin: string }) {
  const STEPS = useMemo(() => ALL_STEPS.filter((s) => s.key !== 'team' || start.canInvite), [start.canInvite])
  const [step, setStep] = useState(() => Math.max(0, STEPS.findIndex((s) => s.key === start.openAt)))
  // Coming back to fix one thing: every screen is open, not only the ones already passed.
  const [reached, setReached] = useState(() => (start.done || start.openAt ? STEPS.length - 1 : 0))
  const [a, setA] = useState(start)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [markFile, setMarkFile] = useState<File | null>(null)
  /** After a head start: the homepage words the church's old site did not have. Null until a head start has run. */
  const [noWords, setNoWords] = useState<string[] | null>(null)
  /** The header video picked on the Photos screen (uploaded when the setup is saved). */
  const [video, setVideo] = useState<{ file: File; url: string } | null>(null)
  const [dropVideo, setDropVideo] = useState(false)
  const [videoNote, setVideoNote] = useState('')
  const [darkFile, setDarkFile] = useState<File | null>(null)
  const [ownColors, setOwnColors] = useState(Boolean(start.main || start.accent || start.bg || start.ink || start.dark))
  const [ownDash, setOwnDash] = useState(Boolean(start.dashMain || start.dashAccent || start.dashFontHead || start.dashFontBody))
  const [leaders, setLeaders] = useState<LeaderRow[]>(start.leaders.length ? start.leaders : [blankLeader()])
  const [beliefs, setBeliefs] = useState<BeliefRow[]>(start.beliefs)
  const [beliefsIntro, setBeliefsIntro] = useState(start.beliefsIntro)
  /** Where the statement on screen came from, so the screen can say so. */
  const [beliefsFrom, setBeliefsFrom] = useState<'' | 'site' | 'starter'>('')
  const setBelief = (i: number, patch: Partial<BeliefRow>) => setBeliefs((p) => p.map((b, j) => (j === i ? { ...b, ...patch } : b)))
  const [ministries, setMinistries] = useState<MinistryRow[]>(start.ministries)
  const [picks, setPicks] = useState<Record<Spot, Pick[]>>({ hero: [], gallery: [], visit: [] })
  const [invite, setInvite] = useState({ name: '', email: '', role: 'editor' })
  const [invited, setInvited] = useState<string[]>([])
  const [inviteNote, setInviteNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [finished, setFinished] = useState(false)
  const [missed, setMissed] = useState<string[]>([])
  const [list, setList] = useState<ChecklistItem[] | null>(null)

  const key: StepKey = STEPS[step].key
  // The church's tradition shapes the rest of the setup: the worship day, what things are called, the ideas offered.
  const trad = traditionOf(a.tradition)
  const say = (line: string) => reword(trad, line, true)
  const leaderEx = leaderExample(trad)
  const [tradFind, setTradFind] = useState('')
  const guess = guessTradition(a.name)
  const pickTradition = (k: string) => {
    const t = traditionOf(k)
    setA((p) => {
      // The starting list of services follows the tradition until the church has typed a time of its own.
      const untouched = p.services.every((x) => !x.time.trim())
      return { ...p, tradition: t.key, services: untouched ? t.services.map((x) => ({ name: x.name, day: x.day, time: '' })) : p.services }
    })
  }
  const ideas = useMemo(() => {
    const own = trad.ministries.map((m) => ({ name: m.name, tagline: m.tagline, meets: m.meets }))
    const taken = new Set(own.map((m) => m.name.toLowerCase()))
    return [...own, ...MINISTRY_IDEAS.filter((m) => !taken.has(m.name.toLowerCase())).map((m) => ({ ...m, meets: reword(trad, m.meets, true) }))]
  }, [trad])
  const set = <K extends keyof SetupStart>(k: K, v: SetupStart[K]) => setA((p) => ({ ...p, [k]: v }))

  // The head start: read the church's current website and fill in whatever is still empty.
  const [oldSite, setOldSite] = useState('')
  const [hs, setHs] = useState<{ busy: boolean; note: string; bad?: boolean }>({ busy: false, note: '' })
  // The Links screen can be saved on its own, so a church that just made a page can connect it right away.
  const [linkNote, setLinkNote] = useState<{ busy: boolean; note: string; bad?: boolean }>({ busy: false, note: '' })
  async function saveLinks() {
    const p = problemAt('connect')
    if (p) return setLinkNote({ busy: false, note: p, bad: true })
    setLinkNote({ busy: true, note: '' })
    try {
      await saveGlobal('site-extras', { instagram: a.instagram.trim(), facebook: a.facebook.trim(), youtube: a.youtube.trim(), tiktok: a.tiktok.trim() })
      await saveGlobal('brand', { analyticsId: a.analyticsId.trim().toUpperCase() || null })
      const n = [a.instagram, a.facebook, a.youtube, a.tiktok].filter((v) => v.trim()).length
      setLinkNote({ busy: false, note: `Saved. ${n ? `${n} social ${n === 1 ? 'page is' : 'pages are'} connected and ${n === 1 ? 'shows' : 'show'} at the bottom of every page.` : 'No social pages yet.'}${a.analyticsId.trim() ? ' Visitor counts are on.' : ''}` })
    } catch (err) {
      setLinkNote({ busy: false, note: err instanceof Error ? err.message : 'That did not save. Please try again.', bad: true })
    }
  }
  // From the old site: its colors (with a judgment), what it has, and its score once the check comes back.
  const [oldColors, setOldColors] = useState<FoundColors | null>(null)
  const [needs, setNeeds] = useState<SiteNeeds | null>(null)
  const [oldCheck, setOldCheck] = useState<CheckNeeds>(null)
  const pick = useMemo(() => (needs ? suggestLook(needs, oldCheck, start.canVideo) : null), [needs, oldCheck, start.canVideo])
  const fileFrom = async (d: { dataUrl: string; name: string }) => {
    const blob = await (await fetch(d.dataUrl)).blob()
    return new File([blob], d.name, { type: blob.type })
  }
  async function headStart() {
    if (!oldSite.trim() || hs.busy) return
    setHs({ busy: true, note: 'Reading your website…' })
    try {
      const j = (await send('/api/setup-headstart', 'POST', { url: oldSite.trim() })) as {
        found: Record<string, unknown> & { services?: Service[]; timesInPicture?: boolean; url?: string; colors?: FoundColors; needs?: SiteNeeds; beliefs?: { intro?: string; items: BeliefRow[] } }
        logo: { dataUrl: string; name: string } | null
        people?: Array<{ name: string; title: string; bio?: string; photo: { dataUrl: string; name: string } | null }>
      }
      const f = j.found
      const got: string[] = []
      const TEXT: Array<[keyof SetupStart, string]> = [['name', 'name'], ['town', 'town'], ['street', 'address'], ['cityLine', 'address'], ['phone', 'phone'], ['email', 'email'], ['lede', 'a welcome sentence'], ['headline1', 'headline'], ['headline2', 'headline'], ['about', 'About'], ['givingLink', 'giving link'], ['liveLink', 'livestream link'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['tiktok', 'TikTok']]
      // Worked out from the answers on screen, then applied in one go: only boxes that are still empty are filled.
      const patch: Record<string, unknown> = {}
      for (const [k, label] of TEXT) {
        const v = f[k as string]
        if (typeof v === 'string' && v && !String(a[k] ?? '').trim()) {
          patch[k as string] = v
          if (!got.includes(label)) got.push(label)
        }
      }
      if (f.services?.length && !a.services.some((x) => x.name.trim() && x.time.trim())) {
        patch.services = f.services.map((x) => ({ name: x.name, day: x.day, time: x.time }))
        got.push(`${f.services.length} service ${f.services.length === 1 ? 'time' : 'times'}`)
      }
      setA((p) => ({ ...p, ...patch }))
      if (j.logo && !a.logo && !logoFile) {
        setLogoFile(await fileFrom(j.logo))
        got.push('logo')
      }
      // Pastors and staff, with their photos, when none have been typed in yet.
      if (j.people?.length && !leaders.some((l) => l.name.trim())) {
        const rows: LeaderRow[] = []
        for (const person of j.people) {
          const file = person.photo ? await fileFrom(person.photo).catch(() => null) : null
          // A short write-up goes in the short bio; a long one becomes the longer story, with its opening as the short bio.
          const about = (person.bio ?? '').trim()
          const opening = about.length > 320 ? (about.match(/^(.{60,300}?[.!?])\s/)?.[1] ?? '') : about
          rows.push({ name: person.name, title: person.title, bio: opening, story: about.length > 320 ? about : '', photo: file ? URL.createObjectURL(file) : '', file })
        }
        setLeaders(rows)
        got.push(`${rows.length} ${rows.length === 1 ? 'person' : 'people'} on your team`)
      }
      // Their statement of beliefs, when the old site has one and none has been typed here yet.
      if (f.beliefs?.items?.length && !beliefs.some((b) => b.text.trim())) {
        setBeliefs(f.beliefs.items.map((b) => ({ title: b.title || '', text: b.text || '', refs: b.refs || '' })))
        if (f.beliefs.intro && !beliefsIntro.trim()) setBeliefsIntro(f.beliefs.intro)
        setBeliefsFrom('site')
        got.push(`statement of beliefs (${f.beliefs.items.length} points)`)
      }
      if (f.colors) {
        setOldColors(f.colors)
        got.push('colors')
      }
      if (f.needs) setNeeds(f.needs)
      // Which of the homepage words the old site did not have, so that screen can say so instead of looking broken.
      setNoWords([!f.headline1 && 'a headline', !f.lede && 'a welcome sentence', !f.about && 'an About'].filter(Boolean) as string[])
      setHs({
        busy: false,
        note: (got.length ? `Found your ${got.join(', ')}. Nothing is saved yet: check each one as you go through the steps.` : 'We opened your site but could not pick out your details. No problem: the next screens ask for them.') + (f.timesInPicture ? ' Your weekend service times look to be inside a picture on your current site, so we could not read them. Google cannot read them there either. You will type them in on a later step.' : !f.services?.length && got.length ? ' We could not find your service times, so you will type them in on a later step.' : ''),
        bad: !got.length,
      })
      // Scored in the background, so the dashboard can show what the new site improves. Not shown here, and a miss is fine.
      void send('/api/setup-check', 'POST', { url: f.url || oldSite.trim() })
        .then((r: { result?: CheckNeeds }) => setOldCheck(r?.result ?? null))
        .catch(() => null)
    } catch (err) {
      setHs({ busy: false, note: err instanceof Error ? err.message : 'We could not open that website.', bad: true })
    }
  }
  const look = a.looks.find((l) => l.slug === a.look) ?? a.looks[0]
  const logoUrl = useMemo(() => (logoFile ? URL.createObjectURL(logoFile) : a.logo), [logoFile, a.logo])
  const darkUrl = useMemo(() => (darkFile ? URL.createObjectURL(darkFile) : a.logoDark), [darkFile, a.logoDark])
  const markUrl = useMemo(() => (markFile ? URL.createObjectURL(markFile) : a.mark), [markFile, a.mark])

  // What the site will actually use: the church's pick, or the design's own color.
  const main = ownColors && isHex(a.main) ? a.main : look.main
  const accent = ownColors && isHex(a.accent) ? a.accent : look.accent
  const linkColor = readable(main, look.bg)
  // Each design offers the fonts that suit it, and the text fonts on offer depend on the heading picked.
  const offered = fontsFor(a.look, a.fontHead)
  const headList = a.fonts.head.filter((f) => offered.head.includes(f.key))
  const bodyList = a.fonts.body.filter((f) => offered.body.includes(f.key))
  const headFont = headList.find((f) => f.key === a.fontHead)
  const bodyFont = bodyList.find((f) => f.key === a.fontBody)
  const setAside = [...new Set([a.fontHead && !headFont && a.fonts.head.find((f) => f.key === a.fontHead)?.label, a.fontBody && !bodyFont && a.fonts.body.find((f) => f.key === a.fontBody)?.label].filter(Boolean))]
  const lookIsDark = luminance(look.bg) < 0.4
  const bgWrongSide = isHex(a.bg) && luminance(a.bg) < 0.4 !== lookIsDark
  const pageBg = ownColors && isHex(a.bg) && !bgWrongSide ? a.bg : look.bg
  const textColor = ownColors && isHex(a.ink) ? readable(a.ink, pageBg, 4.5) : undefined
  const adjusted = ownColors && isHex(a.main) && linkColor.toUpperCase() !== a.main.toUpperCase()

  useEffect(() => {
    if (finished) fetch('/api/setup-checklist', { credentials: 'include' }).then((r) => r.json()).then((j) => setList(j.items ?? [])).catch(() => setList([]))
  }, [finished])

  const email = (v: string) => !v.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim())
  const link = (v: string) => !v.trim() || /^https?:\/\/\S+\.\S+/.test(v.trim())
  const problemAt = (k: StepKey): string => {
    if (k === 'church' && !a.name.trim()) return 'Add your church’s name to continue.'
    if (k === 'church' && !a.town.trim()) return 'Add your town or city. It appears in your page titles and helps people nearby find you.'
    if (k === 'colors' && ownColors && [a.main, a.accent, a.bg, a.ink, a.dark].some((c) => c && !isHex(c))) return 'Colors need a six-digit code, like #5B3FD9.'
    if (k === 'colors' && ownColors && isHex(a.bg) && bgWrongSide) return `The ${look.name} design is drawn on a ${lookIsDark ? 'dark' : 'light'} background, so its photos and panels need a ${lookIsDark ? 'dark' : 'light'} one. Pick a ${lookIsDark ? 'darker' : 'lighter'} background, or clear it.`
    if (k === 'colors' && ownDash && [a.dashMain, a.dashAccent].some((c) => c && !isHex(c))) return 'Dashboard colors need a six-digit code, like #5B3FD9.'
    // Without these the site would show the sample church's address and phone number.
    if (k === 'where' && !a.onlineOnly && (!a.street.trim() || !a.cityLine.trim())) return 'Add your street address and your city, state and ZIP. Visitors look for these first. Online only? Switch that on above.'
    if (k === 'where' && a.onlineOnly && !/^https?:\/\/\S+\.\S+/.test(a.liveLink.trim())) return 'Add the web address where you meet online, starting with https://'
    if (k === 'where' && !a.services.some((s) => s.name.trim() && s.time.trim())) return 'Add at least one service time.'
    if (k === 'where' && a.services.some((s) => s.name.trim() && !s.time.trim())) return 'Add a time for each service, or remove the empty one.'
    if (k === 'where' && !link(a.givingLink)) return 'The giving link should start with https://'
    if (k === 'pastors' && leaders.some((l) => !l.name.trim() && (l.title.trim() || l.bio.trim() || l.file))) return 'Add a name for each person, or remove the empty one.'
    if (k === 'beliefs' && beliefs.some((b) => !b.text.trim() && (b.title.trim() || b.refs.trim()))) return 'Write a sentence or two for each belief, or remove the empty one.'
    if (k === 'ministries' && ministries.some((m) => !m.name.trim())) return 'Give each ministry a name, or remove the empty one.'
    if (k === 'connect' && !email(a.notifyEmail)) return 'That email address does not look right.'
    if (k === 'connect' && a.analyticsId.trim() && !/^G-[A-Z0-9]{6,14}$/i.test(a.analyticsId.trim())) return 'A Google Analytics ID starts with G- followed by letters and numbers, like G-AB12CD34EF.'
    if (k === 'connect' && [a.instagram, a.facebook, a.youtube, a.tiktok, a.liveLink].some((v) => !link(v))) return 'Links should be the full address, starting with https://'
    return ''
  }
  const go = (i: number) => {
    setError('')
    setStep(i)
    setReached((r) => Math.max(r, i))
    window.scrollTo({ top: 0 })
  }
  const next = () => {
    const p = problemAt(key)
    setError(p)
    if (!p) go(Math.min(step + 1, STEPS.length - 1))
  }

  async function sendInvite() {
    setInviteNote('')
    if (!invite.name.trim() || !invite.email.trim() || !email(invite.email)) return setInviteNote('Add their name and a working email address.')
    setBusy(true)
    try {
      await send('/api/setup-invite', 'POST', invite)
      setInvited((p) => [...p, `${invite.name.trim()} (${invite.email.trim()})`])
      setInvite({ name: '', email: '', role: invite.role })
    } catch (e) {
      setInviteNote((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function finish() {
    for (const [i, s] of STEPS.entries()) {
      const p = problemAt(s.key)
      if (p) {
        go(i)
        return setError(p)
      }
    }
    setBusy(true)
    setError('')
    const failed: string[] = []
    try {
      const name = a.name.trim()
      const short = a.short.trim() || name
      const brand: Record<string, unknown> = {
        setupDone: true,
        name,
        short: a.short.trim() || undefined,
        town: a.town.trim(),
        main: ownColors && isHex(a.main) ? a.main.toUpperCase() : null,
        accent: ownColors && isHex(a.accent) ? a.accent.toUpperCase() : null,
        headline1: a.headline1.trim(),
        headline2: a.headline2.trim(),
        lede: a.lede.trim(),
        about: a.about.trim(),
        handle: a.handle.trim(),
        notifyEmail: a.notifyEmail.trim() || null,
        analyticsId: a.analyticsId.trim().toUpperCase() || null,
        fontHead: (fontsFor(a.look).head.includes(a.fontHead) && a.fontHead) || null,
        fontBody: (fontsFor(a.look, a.fontHead).body.includes(a.fontBody) && a.fontBody) || null,
        bg: ownColors && isHex(a.bg) ? a.bg.toUpperCase() : null,
        ink: ownColors && isHex(a.ink) ? a.ink.toUpperCase() : null,
        dark: ownColors && isHex(a.dark) ? a.dark.toUpperCase() : null,
        dashName: a.dashName.trim(),
        dashMain: ownDash && isHex(a.dashMain) ? a.dashMain.toUpperCase() : null,
        dashAccent: ownDash && isHex(a.dashAccent) ? a.dashAccent.toUpperCase() : null,
        dashFontHead: (ownDash && a.dashFontHead) || null,
        dashFontBody: (ownDash && a.dashFontBody) || null,
        onlineOnly: a.onlineOnly,
        tradition: trad.key,
        beliefsIntro: beliefsIntro.trim(),
        beliefs: beliefs.filter((b) => b.text.trim()).map((b) => ({ title: b.title.trim(), text: b.text.trim(), refs: b.refs.trim() })),
      }
      // A file that won't upload shouldn't lose the rest of the answers: finish without it and say so.
      setProgress('Saving your logo…')
      for (const [k, file, alt, what] of [['logo', logoFile, `${name} logo`, 'your logo'], ['logoDark', darkFile, `${name} logo for dark backgrounds`, 'your logo for dark backgrounds'], ['mark', markFile, `${name} icon`, 'your browser tab icon']] as const) {
        if (!file) continue
        try {
          brand[k] = await upload(file, alt, 'library', 'logo')
        } catch {
          failed.push(what)
        }
      }
      // Service times and contact first, so the design switch and the brand land on a complete site.
      setProgress('Saving your details…')
      await saveGlobal('church-info', {
        look: a.look,
        services: a.services.filter((s) => s.name.trim() && s.time.trim()).map((s) => ({ name: s.name.trim(), day: s.day.trim(), time: s.time.trim() })),
        street: a.onlineOnly ? '' : a.street.trim(),
        cityLine: a.onlineOnly ? '' : a.cityLine.trim(),
        phone: a.phone.trim(),
        email: a.email.trim(),
        givingLink: a.givingLink.trim(),
        liveLink: a.liveLink.trim(),
      })
      await saveGlobal('site-extras', { handle: a.handle.trim(), instagram: a.instagram.trim(), facebook: a.facebook.trim(), youtube: a.youtube.trim(), tiktok: a.tiktok.trim() })

      // Pastors: the church's list replaces the samples. Anyone removed from the list is removed from the site.
      const people = leaders.filter((l) => l.name.trim())
      if (people.length) {
        setProgress('Adding your pastors…')
        const keep = new Set(people.map((l) => l.id).filter(Boolean))
        for (const id of [...a.replaceLeaders, ...start.leaders.map((l) => l.id!).filter((id) => !keep.has(id))]) await send(`/api/leaders/${id}`, 'DELETE').catch(() => null)
        for (const [i, l] of people.entries()) {
          const data: Record<string, unknown> = { name: l.name.trim(), title: l.title.trim(), bio: l.bio.trim(), story: (l.story ?? '').trim(), order: i + 1 }
          if (l.file) {
            try {
              data.photo = await upload(l.file, `Portrait of ${l.name.trim()}`, 'library', 'photo')
            } catch {
              failed.push(`the photo of ${l.name.trim()}`)
            }
          }
          await send(l.id ? `/api/leaders/${l.id}` : '/api/leaders', l.id ? 'PATCH' : 'POST', data)
        }
      }

      const groups = ministries.filter((m) => m.name.trim())
      if (groups.length) {
        setProgress('Adding your ministries…')
        const keep = new Set(groups.map((m) => m.id).filter(Boolean))
        for (const id of [...a.replaceMinistries, ...start.ministries.map((m) => m.id!).filter((id) => !keep.has(id))]) await send(`/api/ministries/${id}`, 'DELETE').catch(() => null)
        for (const [i, m] of groups.entries()) {
          const data: Record<string, unknown> = { name: m.name.trim(), tagline: m.tagline.trim(), meets: m.meets.trim(), leaderName: m.leaderName.trim(), order: i + 1 }
          if (m.file) {
            try {
              data.photo = await upload(m.file, `${m.name.trim()} at ${short}`, 'library', 'photo')
            } catch {
              failed.push(`the photo for ${m.name.trim()}`)
            }
          }
          await send(m.id ? `/api/ministries/${m.id}` : '/api/ministries', m.id ? 'PATCH' : 'POST', data)
        }
      }

      // The header video (Growth and Embark). Taking the old one out first keeps one video on the site.
      if (a.canVideo && a.video && (dropVideo || video)) await send(`/api/media/${a.video.id}`, 'DELETE').catch(() => null)
      if (a.canVideo && video) {
        setProgress('Uploading your header video…')
        try {
          const body = new FormData()
          body.append('file', video.file)
          body.append('_payload', JSON.stringify({ alt: `${short}: header video`, spot: 'heroVideo' }))
          const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
          if (!res.ok) throw new Error()
        } catch {
          failed.push('your header video')
        }
      }

      // Photos last: they are the slowest, and the newest upload for a spot shows first, so the first pick goes in last.
      const chosen = PHOTO_SPOTS.flatMap((s) => [...picks[s.spot]].reverse().map((p) => ({ ...p, spot: s.spot, fallback: `${short}: ${s.alt}` })))
      for (const [i, p] of chosen.entries()) {
        setProgress(`Uploading photo ${i + 1} of ${chosen.length}…`)
        try {
          await upload(p.file, p.alt.trim() || p.fallback, p.spot, 'photo')
        } catch {
          failed.push(`the photo “${p.file.name}”`)
        }
      }

      setProgress('Finishing up…')
      await saveGlobal('brand', brand)
      setMissed(failed)
      setFinished(true)
      window.scrollTo({ top: 0 })
    } catch (e) {
      setError(`${(e as Error).message} Your earlier answers are still here: press Finish to try again.`)
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  if (finished) {
    const groups: Array<{ id: ChecklistItem['group']; title: string }> = [
      { id: 'basics', title: 'The basics' },
      { id: 'content', title: 'Make it yours' },
      { id: 'extras', title: 'Good to have' },
    ]
    const left = list?.filter((i) => !i.done).length ?? 0
    return (
      <div className="ch-setup__done">
        <p className="ch-setup__kicker">Saved</p>
        <h1>{a.name.trim()} is on the site.</h1>
        <p>Your answers are on every page, every form and this dashboard.{list && (left ? ` ${left} ${left === 1 ? 'thing is' : 'things are'} left before it is fully yours.` : ' Everything on the list is yours. Nicely done.')}</p>
        {missed.length > 0 && (
          <p className="ch-setup__error" role="alert" style={{ marginTop: 0 }}>
            Everything was saved except {missed.join(', ')}, which could not be uploaded. Try again from the list below, using a PNG or JPG.
          </p>
        )}
        <div className="ch-setup__row">
          <a className="ch-btn" href="/?look=site" target="_blank" rel="noopener">
            See your website
          </a>
          <a className="ch-btn ch-btn--line" href={admin}>
            Go to the dashboard
          </a>
        </div>
        {list === null ? (
          <p className="ch-setup__fine">Checking what is left…</p>
        ) : (
          groups.map((g) => {
            const items = list.filter((i) => i.group === g.id)
            if (!items.length) return null
            return (
              <section key={g.id} className="ch-setup__check" aria-label={g.title}>
                <h2 className="ch-setup__h2">{g.title}</h2>
                <ul>
                  {items.map((i) => (
                    <li key={i.key} className={i.done ? 'is-done' : ''}>
                      <i aria-hidden="true">{i.done ? '✓' : ''}</i>
                      <div>
                        <b>{i.label}</b>
                        <span>{i.note}</span>
                      </div>
                      <a href={i.href}>{i.done ? 'Change' : i.action}</a>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })
        )}
        <p className="ch-setup__fine">
          This list stays on your dashboard home until everything is done. Change any answer later under Website in the menu.
          {a.demo && ' This is the demo, so your answers are cleared when it resets overnight.'}
        </p>
      </div>
    )
  }

  /** Who the helper is writing for, from what has been typed so far (the answers are not saved until the end). */
  const church = [a.name.trim(), a.town.trim()].filter(Boolean).join(', ')
  const field = (label: string, k: keyof SetupStart, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <label className="ch-setup__field">
      <span>{label}</span>
      <input type="text" value={String(a[k] ?? '')} onChange={(e) => set(k, e.target.value as never)} {...props} />
      {hint && <small>{hint}</small>}
    </label>
  )
  const colorBox = (k: 'main' | 'accent' | 'bg' | 'ink' | 'dark' | 'dashMain' | 'dashAccent', label: string, fallback: string) => (
    <label key={k} className="ch-setup__field ch-setup__color">
      <span>{label}</span>
      <div>
        <input type="color" value={isHex(a[k]) ? a[k] : isHex(fallback) ? fallback : '#888888'} onChange={(e) => set(k, e.target.value.toUpperCase())} aria-label={`${label} picker`} />
        <input type="text" value={a[k]} placeholder={fallback} onChange={(e) => set(k, e.target.value.trim())} aria-label={`${label} code`} />
        {a[k] && (
          <button type="button" className="ch-setup__clear" onClick={() => set(k, '')} aria-label={`Clear ${label}`}>
            ×
          </button>
        )}
      </div>
    </label>
  )
  const setLeader = (i: number, patch: Partial<LeaderRow>) => setLeaders((p) => p.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const setMinistry = (i: number, patch: Partial<MinistryRow>) => setMinistries((p) => p.map((m, j) => (j === i ? { ...m, ...patch } : m)))
  // "Harvest Kids" still counts as Kids, so the chip stays ticked after a rename. Whole words only: Men is not Women.
  const matches = (m: MinistryRow, name: string) => new RegExp(`(^|\\s)${name}(\\s|$)`, 'i').test(m.name.trim())
  const has = (name: string) => ministries.some((m) => matches(m, name))
  const pickVideo = (file: File | undefined) => {
    setVideoNote('')
    if (!file) return
    if (!['video/mp4', 'video/webm'].includes(file.type)) return setVideoNote('Choose an MP4 video. Most phones and cameras save MP4 (on an iPhone, set Camera → Formats to “Most Compatible”).')
    if (file.size > 30 * 1024 * 1024) return setVideoNote(`That video is ${Math.round(file.size / 1024 / 1024)} MB. Keep it under 30 MB: trim it to about 30 seconds, or export it at 1080p.`)
    const url = URL.createObjectURL(file)
    // Check the length before accepting it: a header video loops, so a long one only slows the page.
    const probe = document.createElement('video')
    probe.preload = 'metadata'
    probe.onloadedmetadata = () => {
      if (probe.duration > 45) {
        URL.revokeObjectURL(url)
        setVideoNote(`That video is ${Math.round(probe.duration)} seconds long. Trim it to about 30 seconds.`)
      } else {
        setVideo({ file, url })
        setDropVideo(false)
      }
    }
    probe.onerror = () => setVideoNote('That file could not be read as a video. Try an MP4.')
    probe.src = url
  }
  const addPhotos = (spot: Spot, max: number, files: FileList | null) => {
    if (!files) return
    const added = [...files].filter((f) => f.type.startsWith('image/')).map((file) => ({ file, alt: '', url: URL.createObjectURL(file) }))
    setPicks((p) => ({ ...p, [spot]: [...p[spot], ...added].slice(0, max) }))
  }

  return (
    <div className="ch-setup__in">
      <header className="ch-setup__head">
        <p className="ch-setup__kicker">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1>{key === 'pastors' ? `Who leads your ${trad.home}` : key === 'beliefs' && trad.home !== 'church' ? `What your ${trad.home} believes` : STEPS[step].title}</h1>
        <ol className="ch-setup__steps" aria-label="Setup steps">
          {STEPS.map((s, i) => (
            <li key={s.key} className={i === step ? 'is-on' : i <= reached ? 'is-done' : ''}>
              <button type="button" onClick={() => i <= reached && i !== step && go(i)} disabled={i > reached} aria-current={i === step ? 'step' : undefined}>
                {s.key === 'pastors' && trad.leaders !== 'pastors' ? trad.leaders.split(' and ')[0].replace(/^./, (c) => c.toUpperCase()) : s.tab}
              </button>
            </li>
          ))}
        </ol>
      </header>

      <div className="ch-setup__body">
        {key === 'church' && (
          <div className="ch-setup__start">
            <b>Already have a website? Get a head start.</b>
            <span>Type its address and we’ll fill in what we can find: your name, address, service times, phone, links and logo. You can change anything.</span>
            <div>
              <input
                type="url"
                inputMode="url"
                value={oldSite}
                placeholder="yourchurch.org"
                aria-label="Your current website address"
                onChange={(e) => setOldSite(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void headStart()
                  }
                }}
              />
              <button type="button" onClick={() => void headStart()} disabled={hs.busy || !oldSite.trim()}>
                {hs.busy ? 'Reading…' : 'Fill it in for me'}
              </button>
            </div>
            {hs.note && (
              <p role="status" className={hs.bad ? 'is-bad' : ''}>
                {hs.note}
              </p>
            )}
          </div>
        )}

        {key === 'church' && (
          <div className="ch-setup__grid">
            {field('Church name', 'name', { placeholder: 'Grace Community Church', autoFocus: true })}
            {field('Short name', 'short', { placeholder: 'Grace Community' }, 'How people say it. Leave empty and we’ll shorten the full name.')}
            {field('Town or city', 'town', { placeholder: 'Annapolis' })}
          </div>
        )}

        {key === 'church' && (
          <div className="ch-trad">
            <h2 className="ch-setup__h2">What kind of church are you?</h2>
            <p className="ch-setup__lead">Kingdom Kit is for every Christian denomination. Pick yours and the rest of the setup, your website and your back office use your words: your worship day, what you call your service and your leaders, and the ministries you are likely to have. You can change it later, and you can reword anything.</p>
            {guess && guess !== a.tradition && (
              <div className="ch-setup__found">
                <b>From your name, this looks like: {traditionOf(guess).label}</b>
                <div>
                  <button type="button" onClick={() => pickTradition(guess)}>
                    Use {traditionOf(guess).label}
                  </button>
                </div>
              </div>
            )}
            <label className="ch-setup__field">
              <span>Find yours</span>
              <input type="text" value={tradFind} placeholder="Type a name: Baptist, AME, Adventist, Catholic, COGIC…" onChange={(e) => setTradFind(e.target.value)} />
            </label>
            <div className="ch-trad__list" role="radiogroup" aria-label="Your church’s denomination">
              {(() => {
                const q = tradFind.trim().toLowerCase()
                const shown = TRADITIONS.filter((t) => !q || `${t.label} ${t.includes} ${t.group}`.toLowerCase().includes(q))
                if (!shown.length) return <p className="ch-trad__none">Nothing matches that. Pick “Something else” and reword anything as you go.</p>
                return shown.map((t) => (
                  <button key={t.key} type="button" role="radio" aria-checked={a.tradition === t.key} className={`ch-trad__opt${a.tradition === t.key ? ' is-on' : ''}`} onClick={() => pickTradition(t.key)}>
                    <b>{a.tradition === t.key ? '✓ ' : ''}{t.label}</b>
                    {t.key !== 'other' && <small>{t.includes}</small>}
                  </button>
                ))
              })()}
            </div>
            {a.tradition && (
              <div className="ch-trad__facts" role="status">
                <b>What we set up for a {trad.key === 'other' ? 'church like yours' : `${trad.label} ${trad.home}`}</b>
                <ul>
                  {trad.facts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {key === 'design' && pick && (
          <div className="ch-setup__found">
            <b>Suggested for you: {a.looks.find((l) => l.slug === pick.slug)?.name ?? pick.slug}</b>
            <span>{pick.why} Any design works with your plan, and you can switch later without losing anything.</span>
            {a.look !== pick.slug && (
              <div>
                <button type="button" onClick={() => set('look', pick.slug)}>
                  Use {a.looks.find((l) => l.slug === pick.slug)?.name ?? 'it'}
                </button>
              </div>
            )}
          </div>
        )}

        {key === 'design' && (
          <>
            <p className="ch-setup__lead">Each picture is the design’s sample site. Every design shows the same content, so you can switch later without losing anything.</p>
            <div className="ch-setup__looks" role="radiogroup" aria-label="Design">
              {a.looks.map((l) => (
                <div key={l.slug} className={l.slug === a.look ? 'is-on' : ''}>
                  <button type="button" role="radio" aria-checked={l.slug === a.look} onClick={() => set('look', l.slug)}>
                    {l.shot ? (
                      <span className="ch-setup__shot">
                        <img src={l.shot} alt={`The ${l.name} design: ${l.sample}`} loading="lazy" width={766} height={392} />
                      </span>
                    ) : (
                      <span className="ch-setup__swatch" style={{ background: l.bg }}>
                        <i style={{ background: l.main }} />
                        <i style={{ background: l.accent }} />
                      </span>
                    )}
                    <b>
                      {l.name}
                      {pick?.slug === l.slug ? <em className="ch-setup__badge">Suggested</em> : null}
                    </b>
                    <small>{l.blurb}</small>
                  </button>
                  <a href={`/look/${l.slug}`} target="_blank" rel="noopener">
                    Open the full sample
                  </a>
                </div>
              ))}
            </div>
          </>
        )}

        {key === 'logo' && (
          <>
            <p className="ch-setup__lead">A PNG with a clear background works best. No logo yet? Skip this and your name shows in text.</p>
            <div className="ch-setup__grid ch-setup__grid--2" style={{ alignItems: 'start' }}>
              <label className="ch-setup__drop">
                <span>Logo for light backgrounds</span>
                <div className="ch-setup__chip" style={{ background: '#FFFFFF' }}>
                  {logoUrl ? <img src={logoUrl} alt="Your logo on a light background" /> : <em>Choose a file</em>}
                </div>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
              </label>
              <label className="ch-setup__drop">
                <span>Logo for dark backgrounds (optional)</span>
                <div className="ch-setup__chip" style={{ background: '#1C1633' }}>
                  {darkUrl ? <img src={darkUrl} alt="Your logo on a dark background" /> : logoUrl ? <img src={logoUrl} alt="Your main logo on a dark background" /> : <em style={{ color: '#fff' }}>Choose a file</em>}
                </div>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setDarkFile(e.target.files?.[0] ?? null)} />
                <small>
                  {darkUrl
                    ? 'This version is used on dark footers and dark menu bars.'
                    : logoUrl
                      ? 'This is your main logo on a dark background. If it disappears, add a white or light version here. Without one, dark areas show your name in text.'
                      : 'A white or light version of your logo.'}
                </small>
              </label>
              <label className="ch-setup__drop">
                <span>Browser tab icon (optional)</span>
                <div className="ch-setup__chip ch-setup__chip--tab" style={{ background: '#FFFFFF' }}>
                  <img src={markUrl || '/kingdom-kit/favicon.png'} alt={markUrl ? 'Your browser tab icon' : 'Kingdom Kit’s icon, shown until you add yours'} />
                  <b>{a.short || a.name || 'Your church'}</b>
                </div>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setMarkFile(e.target.files?.[0] ?? null)} />
                <small>{markUrl ? 'This small icon shows in the browser tab and in the corner of your dashboard.' : 'A small square version of your logo (a favicon). It shows in the browser tab. Until you add one, the tab shows Kingdom Kit’s icon.'}</small>
              </label>
            </div>
          </>
        )}

        {key === 'colors' && oldColors && (
          <div className="ch-setup__found">
            <b>{oldColors.good ? 'The colors from your current website' : 'Your current colors, and a suggestion'}</b>
            {!oldColors.good && <span>{oldColors.why} Here is a version that keeps your color and is easy to read.</span>}
            <div>
              {!oldColors.good && oldColors.suggested && (
                <button
                  type="button"
                  onClick={() => {
                    setOwnColors(true)
                    setA((p) => ({ ...p, main: oldColors.suggested!.main, accent: oldColors.suggested!.accent }))
                  }}
                >
                  <i style={{ background: oldColors.suggested.main }} />
                  <i style={{ background: oldColors.suggested.accent }} />
                  Use the suggestion
                </button>
              )}
              <button
                type="button"
                className={oldColors.good ? '' : 'is-quiet'}
                onClick={() => {
                  setOwnColors(true)
                  setA((p) => ({ ...p, main: oldColors.main, accent: oldColors.accent ?? p.accent }))
                }}
              >
                <i style={{ background: oldColors.main }} />
                {oldColors.accent && <i style={{ background: oldColors.accent }} />}
                {oldColors.good ? 'Use these colors' : 'Use mine as they are'}
              </button>
            </div>
          </div>
        )}

        {key === 'colors' && (
          <>
            <div className="ch-setup__choice" role="radiogroup" aria-label="Colors">
              <button type="button" role="radio" aria-checked={!ownColors} className={!ownColors ? 'is-on' : ''} onClick={() => setOwnColors(false)}>
                <b>Keep the {look.name} colors</b>
                <small>Already checked for easy reading.</small>
              </button>
              <button type="button" role="radio" aria-checked={ownColors} className={ownColors ? 'is-on' : ''} onClick={() => setOwnColors(true)}>
                <b>Use our church’s colors</b>
                <small>Main, accent, background, text and dark sections.</small>
              </button>
            </div>
            {ownColors && (
              <>
                <div className="ch-setup__grid ch-setup__grid--2">
                  {colorBox('main', 'Main color (buttons and links)', look.main)}
                  {colorBox('accent', 'Accent color (highlights)', look.accent)}
                </div>
                <div className="ch-setup__grid ch-setup__grid--3">
                  {colorBox('bg', 'Background', look.bg)}
                  {colorBox('ink', 'Text', '#1C1633')}
                  {colorBox('dark', 'Dark sections and footer', '#14213D')}
                </div>
                <p className="ch-setup__fine">Leave any box empty to keep that color from the {look.name} design.</p>
              </>
            )}
            <div className="ch-setup__preview" style={{ background: pageBg, color: textColor }}>
              <span style={{ background: main, color: textOn(main) }}>Plan your visit</span>
              <span style={{ background: accent, color: textOn(accent) }}>{say('This Sunday')}</span>
              <u style={{ color: linkColor }}>{say('Meet our pastors')}</u>
              {ownColors && (isHex(a.bg) || isHex(a.ink)) && <em style={{ fontStyle: 'normal', flexBasis: '100%' }}>Paragraphs look like this on your background.</em>}
              {ownColors && isHex(a.dark) && <span style={{ background: readable(a.dark, '#FFFFFF', 7), color: '#fff' }}>Dark section</span>}
            </div>
            <h2 className="ch-setup__h2">Fonts</h2>
            <div className="ch-setup__grid ch-setup__grid--2">
              {(['fontHead', 'fontBody'] as const).map((k) => (
                <label key={k} className="ch-setup__field">
                  <span>{k === 'fontHead' ? 'Heading font' : 'Text font (paragraphs, menus, buttons)'}</span>
                  <select value={(k === 'fontHead' ? headFont : bodyFont) ? a[k] : ''} onChange={(e) => set(k, e.target.value)}>
                    <option value="">Keep the {look.name} font</option>
                    {(k === 'fontHead' ? headList : bodyList).map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <p className="ch-setup__fine">
              {setAside.length > 0 && `${setAside.join(' and ')} ${setAside.length === 1 ? 'is' : 'are'} not offered with this design and heading, so ${setAside.length === 1 ? 'it is' : 'they are'} set aside. `}
              The list changes with your design and with the heading you pick, so every choice here looks right together.
            </p>
            {(headFont || bodyFont) && (
              <>
                <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${[headFont, bodyFont].filter((f): f is FontPick => Boolean(f)).map((f) => `family=${f.google}`).join('&')}&display=swap`} />
                <div className="ch-setup__fontpre" style={{ background: look.bg }}>
                  <b style={{ fontFamily: headFont?.css }}>{a.headline1.trim() || 'Come as you are.'}</b>
                  <span style={{ fontFamily: bodyFont?.css }}>{say('Join us this Sunday.')} There’s a seat saved for you, coffee in the lobby, and a place for your kids.</span>
                  {(!headFont || !bodyFont) && <small>The {headFont ? 'text' : 'heading'} here is not shown in your design’s own font; see it on the sample site.</small>}
                </div>
              </>
            )}
            <p className="ch-setup__fine">
              {adjusted
                ? `Your main color is hard to read as text on this design’s background (contrast ${contrast(a.main, look.bg).toFixed(1)}, and 4.5 is the minimum), so links use a deeper shade of it. Buttons keep your exact color.`
                : 'Button text switches between dark and white by itself so it always reads.'}
            </p>
            <h2 className="ch-setup__h2">Your dashboard</h2>
            <p className="ch-setup__fine" style={{ marginTop: -6 }}>This is the back office you are in now. It follows your website’s colors and fonts unless you choose otherwise.</p>
            {field('Name your dashboard (optional)', 'dashName', { placeholder: 'Grace HQ', maxLength: 40 }, 'Shown on the sign-in screen and the dashboard home. Empty keeps “Website Dashboard”.')}
            <label className="ch-setup__tick">
              <input type="checkbox" checked={ownDash} onChange={(e) => setOwnDash(e.target.checked)} /> Give the dashboard its own colors and fonts
            </label>
            {ownDash && (
              <>
                <div className="ch-setup__grid ch-setup__grid--2">
                  {colorBox('dashMain', 'Dashboard main color', main)}
                  {colorBox('dashAccent', 'Dashboard accent color', accent)}
                </div>
                <div className="ch-setup__grid ch-setup__grid--2">
                  {(['dashFontHead', 'dashFontBody'] as const).map((k) => (
                    <label key={k} className="ch-setup__field">
                      <span>{k === 'dashFontHead' ? 'Dashboard heading font' : 'Dashboard text font'}</span>
                      <select value={a[k]} onChange={(e) => set(k, e.target.value)}>
                        <option value="">Same as the website</option>
                        {a.fonts[k === 'dashFontHead' ? 'head' : 'body'].map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {key === 'where' && (
          <>
            <label className="ch-setup__tick ch-setup__tick--box">
              <input type="checkbox" checked={a.onlineOnly} onChange={(e) => set('onlineOnly', e.target.checked)} />
              <span>
                <b>We’re an online-only church</b>
                <small>No building to visit. We’ll ask for the web address where you meet in place of a street address.</small>
              </span>
            </label>
            {a.onlineOnly && field('Web address where you meet', 'liveLink', { placeholder: 'https://', inputMode: 'url' }, 'Your livestream or online campus. Everywhere a street address would show, your site says “We meet online” and links here.')}
            <div className="ch-setup__grid ch-setup__grid--2">
              {!a.onlineOnly && field('Street address', 'street', { placeholder: '120 Main Street' })}
              {!a.onlineOnly && field('City, State ZIP', 'cityLine', { placeholder: 'Annapolis, MD 21401' })}
              {field('Phone', 'phone', { placeholder: '(410) 555-0100', inputMode: 'tel' })}
              {field('Office email', 'email', { placeholder: 'office@yourchurch.org', inputMode: 'email' }, 'Shown on your site so people can reach you.')}
            </div>
            <h2 className="ch-setup__h2">{say('Service times')}</h2>
            {trad.day === 'Saturday' && <p className="ch-setup__note">Your services start on Saturday because you keep the {trad.dayName}. Your site and back office say “{trad.dayName}” wherever a Sunday church would say “Sunday”.</p>}
            {trad.serviceNames.length > 1 && (
              <p className="ch-trad__alts">
                Call your main gathering something else?
                {trad.serviceNames.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      const at = a.services.findIndex((x) => trad.serviceNames.includes(x.name.trim()))
                      set('services', a.services.map((x, j) => (j === (at < 0 ? 0 : at) ? { ...x, name: n } : x)))
                    }}
                  >
                    {n}
                  </button>
                ))}
              </p>
            )}
            {a.services.map((s, i) => (
              <div key={i} className="ch-setup__svc">
                {(['name', 'day', 'time'] as const).map((k) => (
                  <input
                    key={k}
                    type="text"
                    aria-label={`Service ${i + 1} ${k}`}
                    placeholder={{ name: trad.serviceNames[0], day: trad.day, time: '10:00 AM' }[k]}
                    value={s[k]}
                    onChange={(e) => set('services', a.services.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                  />
                ))}
                <button type="button" aria-label={`Remove service ${i + 1}`} onClick={() => set('services', a.services.filter((_, j) => j !== i))} disabled={a.services.length === 1}>
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="ch-setup__add" onClick={() => set('services', [...a.services, { name: '', day: '', time: '' }])}>
              + Add another service
            </button>
            {field('Online giving link (optional)', 'givingLink', { placeholder: 'https://', inputMode: 'url' }, 'Paste the link to the giving page you already use. It becomes the Give button.')}
          </>
        )}

        {key === 'words' && (
          <>
            <p className="ch-setup__lead">Worth two minutes. Anything you leave empty is simply left off your site. With no headline, your church’s name shows in its place.</p>
            {noWords && (
              <p className="ch-setup__note">
                {noWords.length === 0
                  ? 'These came from your current website. Read each one and change anything that does not sound like you.'
                  : noWords.length === 3
                    ? 'Your current website did not have a headline, a welcome sentence or an About we could read, so these start empty. Type your own, or press Help me write.'
                    : `We filled in what your current website had. It did not have ${noWords.join(' or ')} we could read. Type ${noWords.length === 1 ? 'it' : 'them'} here, or press Help me write.`}
              </p>
            )}
            <div className="ch-setup__grid ch-setup__grid--2">
              {field('Headline, first line', 'headline1', { placeholder: 'Deep roots.' })}
              {field('Headline, second line', 'headline2', { placeholder: 'Open doors.' })}
            </div>
            {a.canAI && (
              <Writer
                kind="headline"
                about={church}
                getText={() => [a.headline1, a.headline2].map((l) => l.trim()).filter(Boolean).join('\n')}
                onUse={(t) => {
                  const [one = '', ...rest] = t.split('\n').map((l) => l.trim()).filter(Boolean)
                  set('headline1', one.slice(0, 60) as never)
                  set('headline2', rest.join(' ').slice(0, 60) as never)
                }}
              />
            )}
            <label className="ch-setup__field">
              <span>One or two sentences under the headline</span>
              <textarea rows={2} value={a.lede} onChange={(e) => set('lede', e.target.value)} placeholder="A church family in Annapolis for people who are curious, tired, hopeful or all three." />
            </label>
            {a.canAI && <Writer kind="lede" about={church} getText={() => a.lede} onUse={(t) => set('lede', t as never)} />}
            <label className="ch-setup__field">
              <span>About your church</span>
              <textarea rows={5} value={a.about} onChange={(e) => set('about', e.target.value)} placeholder="One or two short paragraphs. Leave a blank line between them." />
            </label>
            {a.canAI && <Writer kind="about" about={church} getText={() => a.about} onUse={(t) => set('about', t as never)} />}
          </>
        )}

        {key === 'pastors' && (
          <>
            <p className="ch-setup__lead">
              Visitors want to see who they’ll meet. Start with {leaderEx.first}; add more staff now or later.
              {a.replaceLeaders.length > 0 && ' Your list replaces the sample pastors on the site.'}
            </p>
            {leaders.map((l, i) => {
              const src = l.file ? URL.createObjectURL(l.file) : l.photo
              return (
                <div key={i} className="ch-setup__person">
                  <label className="ch-setup__face">
                    <span className="ch-setup__sr">Portrait of person {i + 1}</span>
                    <div>{src ? <img src={src} alt="" /> : <em>Add photo</em>}</div>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setLeader(i, { file: e.target.files?.[0] ?? null })} />
                  </label>
                  <div className="ch-setup__grid">
                    <div className="ch-setup__grid ch-setup__grid--2">
                      <label className="ch-setup__field">
                        <span>Name</span>
                        <input type="text" value={l.name} placeholder={leaderEx.name} onChange={(e) => setLeader(i, { name: e.target.value })} />
                      </label>
                      <label className="ch-setup__field">
                        <span>Title</span>
                        <input type="text" value={l.title} placeholder={leaderEx.title} onChange={(e) => setLeader(i, { title: e.target.value })} />
                      </label>
                    </div>
                    <label className="ch-setup__field">
                      <span>Short bio (two or three sentences)</span>
                      <textarea rows={3} value={l.bio} onChange={(e) => setLeader(i, { bio: e.target.value })} />
                    </label>
                    {a.canAI && <Writer kind="bio" about={[l.name.trim(), l.title.trim(), church].filter(Boolean).join(', ')} getText={() => l.bio} onUse={(t) => setLeader(i, { bio: t })} />}
                    <label className="ch-setup__field">
                      <span>Longer story (optional)</span>
                      <textarea rows={5} value={l.story ?? ''} placeholder="Where they come from, their family, how they came to your church. Leave a blank line between paragraphs." onChange={(e) => setLeader(i, { story: e.target.value })} />
                    </label>
                    {leaders.length > 1 && (
                      <button type="button" className="ch-setup__add ch-setup__add--quiet" onClick={() => setLeaders((p) => p.filter((_, j) => j !== i))}>
                        Remove {l.name.trim() || 'this person'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
            {leaders.length < 8 && (
              <button type="button" className="ch-setup__add" onClick={() => setLeaders((p) => [...p, blankLeader()])}>
                + Add another person
              </button>
            )}
            <p className="ch-setup__fine">No portrait? Their initials show in a circle until you add one. The short bio shows on your homepage. The longer story shows on your “Our pastors and what we believe” page, which visitors open from a button under your pastors.</p>
          </>
        )}

        {key === 'beliefs' && (
          <>
            <p className="ch-setup__lead">
              People deciding whether to visit look for this page, and so do people choosing a church home. List what your church believes and teaches, one belief at a time. It appears on your “Our pastors and what we believe” page, under your pastors’ stories.
            </p>
            {beliefsFrom === 'site' && <p className="ch-setup__note">We found this statement on your current website. Read each one and fix anything that did not come across cleanly. Nothing is saved until you finish.</p>}
            {beliefsFrom === 'starter' && <p className="ch-setup__note">{say('This is a common starting statement, not yours yet. Read every line with your pastor and change, remove or add to it so it says what your church teaches.')}</p>}
            {trad.statement && !beliefs.length && (
              <p className="ch-setup__note">
                In your denomination ({trad.label}), most point to {trad.statement.name}. {trad.starter ? 'You can start from a common statement adjusted for your denomination, or write your own.' : 'We do not offer a ready-made statement for your denomination, because yours is already written down. Start with one line that names it, then add what you would like visitors to read.'}
              </p>
            )}
            {!beliefs.length && (
              <div className="ch-setup__grid ch-setup__grid--2">
                <button type="button" className="ch-setup__add" onClick={() => setBeliefs([{ title: '', text: '', refs: '' }])}>
                  + Write our own
                </button>
                {trad.starter ? (
                  <button
                    type="button"
                    className="ch-setup__add"
                    onClick={() => {
                      setBeliefs(starterBeliefs(trad, SAMPLE_BELIEFS.map((b) => ({ title: b.title, text: b.text, refs: b.refs.join('; ') }))) ?? [])
                      if (!beliefsIntro.trim()) setBeliefsIntro(trad.statement?.intro ?? BELIEFS_INTRO)
                      setBeliefsFrom('starter')
                    }}
                  >
                    Start from a common statement and edit it
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ch-setup__add"
                    onClick={() => {
                      // The first belief is the line that names their statement, so the page has something to show from the start.
                      setBeliefs([{ title: trad.statement ? 'What we believe' : '', text: trad.statement?.intro ?? '', refs: '' }])
                    }}
                  >
                    Start with a line naming {trad.statement ? trad.statement.name.replace(/ \(.*$/, '') : 'what we hold'}
                  </button>
                )}
              </div>
            )}
            {beliefs.length > 0 && (
              <label className="ch-setup__field">
                <span>A sentence or two before the list (optional)</span>
                <textarea rows={2} value={beliefsIntro} placeholder="These are the beliefs at the center of our church." onChange={(e) => setBeliefsIntro(e.target.value)} />
              </label>
            )}
            {beliefs.map((b, i) => (
              <div key={i} className="ch-setup__belief">
                <div className="ch-setup__grid ch-setup__grid--2">
                  <label className="ch-setup__field">
                    <span>Belief {i + 1}: heading</span>
                    <input type="text" maxLength={80} value={b.title} placeholder="The Bible" onChange={(e) => setBelief(i, { title: e.target.value })} />
                  </label>
                  <label className="ch-setup__field">
                    <span>Scripture references (optional)</span>
                    <input type="text" maxLength={200} value={b.refs} placeholder="2 Timothy 3:16–17; Psalm 119:105" onChange={(e) => setBelief(i, { refs: e.target.value })} />
                  </label>
                </div>
                <label className="ch-setup__field">
                  <span>What you believe about it</span>
                  <textarea rows={3} maxLength={1600} value={b.text} onChange={(e) => setBelief(i, { text: e.target.value })} />
                </label>
                <button type="button" className="ch-setup__add ch-setup__add--quiet" onClick={() => setBeliefs((p) => p.filter((_, j) => j !== i))}>
                  Remove {b.title.trim() || 'this belief'}
                </button>
              </div>
            ))}
            {beliefs.length > 0 && beliefs.length < 24 && (
              <button type="button" className="ch-setup__add" onClick={() => setBeliefs((p) => [...p, { title: '', text: '', refs: '' }])}>
                + Add another belief
              </button>
            )}
            <p className="ch-setup__fine">Not ready? Skip this for now. Your site simply leaves the statement out until you add it, here or in Brand &amp; Church Details.</p>
          </>
        )}

        {key === 'ministries' && (
          <>
            <p className="ch-setup__lead">
              Tap the ones you have. Change any name to what you call it, and add your own.
              {a.replaceMinistries.length > 0 && ' Your list replaces the sample ministries on the site.'}
            </p>
            <div className="ch-setup__chips">
              {ideas.map((m) => (
                <button
                  key={m.name}
                  type="button"
                  aria-pressed={has(m.name)}
                  className={has(m.name) ? 'is-on' : ''}
                  onClick={() => setMinistries((p) => (has(m.name) ? p.filter((x) => !matches(x, m.name)) : [...p, { ...m, leaderName: '' }]))}
                >
                  {has(m.name) ? '✓ ' : '+ '}
                  {m.name}
                </button>
              ))}
            </div>
            {ministries.map((m, i) => (
              <div key={i} className="ch-setup__min">
                <input type="text" aria-label={`Ministry ${i + 1} name`} placeholder="Ministry name" value={m.name} onChange={(e) => setMinistry(i, { name: e.target.value })} />
                <input type="text" aria-label={`Ministry ${i + 1} description`} placeholder="One line about it" value={m.tagline} onChange={(e) => setMinistry(i, { tagline: e.target.value })} />
                <input type="text" aria-label={`When ministry ${i + 1} meets`} placeholder="When it meets" value={m.meets} onChange={(e) => setMinistry(i, { meets: e.target.value })} />
                <input type="text" aria-label={`Who leads ministry ${i + 1}`} placeholder="Who leads it" value={m.leaderName} onChange={(e) => setMinistry(i, { leaderName: e.target.value })} />
                <button type="button" aria-label={`Remove ${m.name || `ministry ${i + 1}`}`} onClick={() => setMinistries((p) => p.filter((_, j) => j !== i))}>
                  ×
                </button>
                <label className="ch-setup__minpic">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {(m.file || m.photo) && <img src={m.file ? URL.createObjectURL(m.file) : m.photo} alt="" />}
                  <span>{m.file || m.photo ? 'Change photo' : '+ Add a photo'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={`Photo for ${m.name || `ministry ${i + 1}`}`} onChange={(e) => (setMinistry(i, { file: e.target.files?.[0] ?? null }), (e.target.value = ''))} />
                </label>
                {a.canAI && (
                  <div className="ch-setup__minai">
                    <Writer kind="tagline" about={[m.name.trim(), church].filter(Boolean).join(', ')} getText={() => m.tagline} onUse={(t) => setMinistry(i, { tagline: t.replace(/\s+/g, ' ').slice(0, 120) })} />
                  </div>
                )}
              </div>
            ))}
            <button type="button" className="ch-setup__add ch-setup__add--big" onClick={() => setMinistries((p) => [...p, { name: '', tagline: '', meets: '', leaderName: '' }])}>
              + Add another ministry (one that isn’t listed)
            </button>
            <p className="ch-setup__fine">A photo is optional. A ministry without one shows its name in your colors, so nothing looks missing. A longer description can be added later under Website → Ministries.</p>
          </>
        )}

        {key === 'photos' && (
          <>
            <p className="ch-setup__lead">Real photos of your people do more than anything else on the page. Phone photos are fine; we resize them for you. Skip any you don’t have yet.</p>
            {PHOTO_SPOTS.map((s) => (
              <div key={s.spot} className="ch-setup__photos">
                <h2 className="ch-setup__h2">
                  {s.label} <small>{s.max > 1 ? `up to ${s.max}` : 'one'}</small>
                </h2>
                <p className="ch-setup__fine">
                  {s.hint}
                  {a.photoCounts[s.spot] > 0 && ` You already have ${a.photoCounts[s.spot]} here; new ones show first.`}
                </p>
                <div className="ch-setup__thumbs">
                  {picks[s.spot].map((p, i) => (
                    <figure key={p.url}>
                      <img src={p.url} alt="" />
                      <input
                        type="text"
                        aria-label={`Describe ${s.label.toLowerCase()} ${i + 1}`}
                        placeholder="Describe the photo"
                        value={p.alt}
                        onChange={(e) => setPicks((all) => ({ ...all, [s.spot]: all[s.spot].map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)) }))}
                      />
                      <button type="button" aria-label={`Remove ${s.label.toLowerCase()} ${i + 1}`} onClick={() => setPicks((all) => ({ ...all, [s.spot]: all[s.spot].filter((_, j) => j !== i) }))}>
                        ×
                      </button>
                    </figure>
                  ))}
                  {picks[s.spot].length < s.max && (
                    <label className="ch-setup__pick">
                      <em>+ Choose {s.max > 1 ? 'photos' : 'a photo'}</em>
                      <input type="file" accept="image/png,image/jpeg,image/webp" multiple={s.max > 1} aria-label={s.label} onChange={(e) => (addPhotos(s.spot, s.max, e.target.files), (e.target.value = ''))} />
                    </label>
                  )}
                </div>
              </div>
            ))}
            {a.canVideo && (
              <div className="ch-setup__photos">
                <h2 className="ch-setup__h2">
                  Header video <small>optional</small>
                </h2>
                {a.videoLooks.includes(a.look) ? (
                  <>
                    <p className="ch-setup__fine">
                      A short, silent clip that plays behind your headline in place of the header photos: worship, people arriving, your city. About 30 seconds, MP4, under 30 MB. It has no sound. On phones, and for visitors who turn motion off, your header photos show instead, so add those too.
                    </p>
                    <div className="ch-setup__thumbs">
                      {video ? (
                        <figure>
                          <video src={video.url} muted loop autoPlay playsInline style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 12, display: 'block' }} />
                          <button type="button" aria-label="Remove the header video you picked" onClick={() => setVideo(null)}>
                            ×
                          </button>
                        </figure>
                      ) : (
                        <label className="ch-setup__pick">
                          <em>+ Choose a video</em>
                          <input type="file" accept="video/mp4,video/webm" aria-label="Header video" onChange={(e) => (pickVideo(e.target.files?.[0]), (e.target.value = ''))} />
                        </label>
                      )}
                    </div>
                    {videoNote && (
                      <p className="ch-setup__fine" role="alert" style={{ color: '#b42318', fontWeight: 700 }}>
                        {videoNote}
                      </p>
                    )}
                    {a.video && !video && (
                      <p className="ch-setup__fine">
                        {dropVideo ? 'Your header video will be taken off when you save. ' : 'You already have a header video. Choosing a new one replaces it. '}
                        <button type="button" className="ch-setup__add" style={{ padding: 0 }} onClick={() => setDropVideo((d) => !d)}>
                          {dropVideo ? 'Keep it' : 'Take it off'}
                        </button>
                      </p>
                    )}
                  </>
                ) : (
                  <p className="ch-setup__fine">
                    The design you picked ({a.looks.find((l) => l.slug === a.look)?.name ?? a.look}) shows several smaller photos at the top instead of one large one, so it has no header video. Cedar, Daybreak, Overflow, Summit and Riverbend do. A video you already added is kept if you change design later.
                  </p>
                )}
              </div>
            )}
            <p className="ch-setup__fine">A short description of each photo helps people who use screen readers, and helps search engines. Leave it empty and we write a simple one.</p>
          </>
        )}

        {key === 'connect' && (
          <>
            <p className="ch-setup__lead">All optional. Icons and buttons only appear for the links you add.</p>
            <div className="ch-setup__grid ch-setup__grid--2">
              {field('Instagram', 'instagram', { placeholder: 'https://instagram.com/yourchurch', inputMode: 'url' })}
              {field('Facebook', 'facebook', { placeholder: 'https://facebook.com/yourchurch', inputMode: 'url' })}
              {field('YouTube', 'youtube', { placeholder: 'https://youtube.com/@yourchurch', inputMode: 'url' })}
              {field('TikTok', 'tiktok', { placeholder: 'https://tiktok.com/@yourchurch', inputMode: 'url' })}
              {field('Social handle', 'handle', { placeholder: '@yourchurch' }, 'Shown beside your posts and on your link page.')}
              {!a.onlineOnly && field('Livestream link', 'liveLink', { placeholder: 'https://', inputMode: 'url' }, say('Where people watch live on Sunday. It becomes the Watch Live button.'))}
            </div>
            <div className="ch-setup__grid ch-setup__grid--2">
              {field('Google Analytics ID', 'analyticsId', { placeholder: 'G-XXXXXXXXXX' }, 'Free from Google. Shows how many people visit your site and which pages they read.')}
            </div>
            {start.done && (
              <div className="ch-setup__savenow">
                <button type="button" onClick={() => void saveLinks()} disabled={linkNote.busy}>
                  {linkNote.busy ? 'Saving…' : 'Save these links now'}
                </button>
                {linkNote.note && (
                  <span role="status" className={linkNote.bad ? 'is-bad' : ''}>
                    {linkNote.note}
                  </span>
                )}
              </div>
            )}
            <h2 className="ch-setup__h2">Don’t have one yet?</h2>
            <p className="ch-setup__lead">Each one is free and takes a few minutes. The button opens it in a new window; when you’re done, come back and paste the link above.</p>
            <div className="ch-setup__howto">
              {HOW_TO.map((h) => (
                <details key={h.name} open={false}>
                  <summary>
                    <b>{h.name}</b>
                    <small>{String(a[h.field] ?? '').trim() ? 'Connected' : h.why}</small>
                  </summary>
                  <ol>
                    {h.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  <p>
                    <i>Looks like:</i> <code>{h.example}</code>
                  </p>
                  <a href={h.open} target="_blank" rel="noopener noreferrer">
                    {h.button} ↗
                  </a>
                </details>
              ))}
            </div>
            <h2 className="ch-setup__h2">When someone fills in a form</h2>
            {field('Email us at', 'notifyEmail', { placeholder: 'office@yourchurch.org', inputMode: 'email' }, 'Visit cards, prayer requests and sign-ups always land in your dashboard Inbox. Add an email here to also be told the moment one arrives.')}
          </>
        )}

        {key === 'team' && (
          <>
            <p className="ch-setup__lead">Give your office and ministry leaders their own sign-in. Each person gets an email with a link to choose their own password, so nobody shares one.</p>
            <div className="ch-setup__grid ch-setup__grid--2">
              <label className="ch-setup__field">
                <span>Their name</span>
                <input type="text" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
              </label>
              <label className="ch-setup__field">
                <span>Their email</span>
                <input type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
              </label>
            </div>
            <div className="ch-setup__choice" role="radiogroup" aria-label="What they can do">
              <button type="button" role="radio" aria-checked={invite.role === 'editor'} className={invite.role === 'editor' ? 'is-on' : ''} onClick={() => setInvite({ ...invite, role: 'editor' })}>
                <b>Office</b>
                <small>Updates the website and works the inbox.</small>
              </button>
              <button type="button" role="radio" aria-checked={invite.role === 'leader'} className={invite.role === 'leader' ? 'is-on' : ''} onClick={() => setInvite({ ...invite, role: 'leader' })}>
                <b>Ministry leader</b>
                <small>Posts events for their own ministry, held for the office to approve.</small>
              </button>
            </div>
            <button type="button" className="ch-btn ch-btn--line" style={{ justifySelf: 'start' }} onClick={sendInvite} disabled={busy}>
              Send invitation
            </button>
            {inviteNote && (
              <p className="ch-setup__error" role="alert" style={{ marginTop: 0 }}>
                {inviteNote}
              </p>
            )}
            {invited.length > 0 && <p className="ch-setup__fine">Invited: {invited.join(', ')}. Add or remove people any time under People → Staff.</p>}
          </>
        )}
      </div>

      {error && (
        <p className="ch-setup__error" role="alert">
          {error}
        </p>
      )}
      <p className="ch-setup__help">
        <strong>{({ where: 'Not sure of a time?', pastors: 'No photo or bio handy?', beliefs: 'Not sure what to write?', ministries: 'Not sure what to list?', photos: 'No photos yet?' } as Record<string, string>)[key] ?? 'Stuck on this step?'}</strong>{' '}
        {({ where: 'Put in what you know and fix it later from your dashboard.', pastors: 'Add the name now. The rest can wait.', beliefs: 'Start with what your pastor would say to a first-time guest.', ministries: 'Start with the ones a visitor would ask about first.', photos: 'You can skip this and add them later.' } as Record<string, string>)[key] ?? 'You can skip it and come back.'}{' '}
        <a href="/admin/tutorials" target="_blank" rel="noreferrer">Watch the short how-to videos</a> or <a href="/admin/help" target="_blank" rel="noreferrer">open “How do I…?”</a>. Both open in a new tab, so nothing you typed is lost.
      </p>
      <footer className="ch-setup__foot">
        {step > 0 ? (
          <button type="button" className="ch-btn ch-btn--line" onClick={() => go(step - 1)} disabled={busy}>
            Back
          </button>
        ) : (
          <a className="ch-setup__skip" href={admin}>
            Do this later
          </a>
        )}
        <div className="ch-setup__row">
          {progress && (
            <span className="ch-setup__fine" role="status">
              {progress}
            </span>
          )}
          {step < STEPS.length - 1 && reached === STEPS.length - 1 && (
            <button type="button" className="ch-btn ch-btn--line" onClick={finish} disabled={busy}>
              {busy ? 'Saving…' : 'Save and finish'}
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" className="ch-btn" onClick={next} disabled={busy}>
              Continue
            </button>
          ) : (
            <button type="button" className="ch-btn" onClick={finish} disabled={busy}>
              {busy ? 'Saving…' : 'Finish and build my site'}
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
