// Lists every piece of built-in wording on the public site, in the order it appears, grouped by section.
// The Website Wording page in the dashboard is built from this list, so staff can change any of it.
// Run by `npm run wording`, and before every build so the list can't fall behind the designs.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')

/** Where each design's wording lives. Designs that still share one layout share its list. */
const SOURCES = {
  cedar: ['src/app/(frontend)/Home.tsx'],
  lantern: ['src/looks/Lantern.tsx'],
  meadow: ['src/looks/Meadow.tsx'],
  summit: ['src/looks/Summit.tsx', 'src/looks/SummitClient.tsx'],
  riverbend: ['src/looks/Riverbend.tsx', 'src/looks/RiverbendClient.tsx'],
  shared: ['src/looks/Look.tsx'],
  popups: ['src/looks/LanternClient.tsx'],
  forms: [
    'src/app/(frontend)/(forms)/FormShell.tsx',
    'src/app/(frontend)/(forms)/FormClient.tsx',
    'src/app/(frontend)/(forms)/fields.tsx',
    'src/app/(frontend)/(forms)/visit/page.tsx',
    'src/app/(frontend)/(forms)/member/page.tsx',
    'src/app/(frontend)/(forms)/salvation/page.tsx',
    'src/app/(frontend)/(forms)/prayer/page.tsx',
    'src/app/(frontend)/(forms)/prayer/PrayerFields.tsx',
    'src/app/(frontend)/links/page.tsx',
  ],
}

const LABELS = [
  [/^(top|hero|header-photo)$/, 'Header'],
  [/^(nav|menu|mobile)$/, 'Menu'],
  [/^(why|reasons)/, 'Why visit'],
  [/^(tri|quick)/, 'Quick links band'],
  [/^times$/, 'Service times'],
  [/^(msg|message)$/, 'This week’s message'],
  [/^coming/, 'Calendar and events'],
  [/^(pop|lanternvisit|lanternbehav)/i, 'Pop-up forms'],
  [/^(about|story|who)$/, 'About'],
  [/^(ministr|groups|kids)/, 'Ministries'],
  [/^(cal|calendar|events?)/, 'Calendar and events'],
  [/^(sermons?|watch|message|library)/, 'Sermons'],
  [/^(steps?|next|connect)/, 'Next steps'],
  [/^(pastors?|team|leaders?|staff)/, 'Pastors'],
  [/^(visit|new|plan|find)/, 'Plan your visit'],
  [/^(give|giving)/, 'Giving'],
  [/^(faq|questions)/, 'Questions'],
  [/^(stories|story-|testimon)/, 'Stories'],
  [/^(journal|articles?|blog)/, 'Journal'],
  [/^(social|feed|clips?|verse|countdown|live|areas|neighbo)/, 'Social and extras'],
  [/^(foot|footer)/, 'Footer'],
  [/^(banner|announce)/, 'Banner'],
]
const FORM_LABELS = { 'visit/page.tsx': 'Plan a visit form', 'member/page.tsx': 'Membership form', 'salvation/page.tsx': '“I said yes” form', 'prayer/page.tsx': 'Prayer request form', 'prayer/PrayerFields.tsx': 'Prayer request form', 'links/page.tsx': 'Link page', 'FormShell.tsx': 'Every form: frame and footer', 'FormClient.tsx': 'Every form: buttons and messages', 'fields.tsx': 'Every form: field labels' }
const nice = (id) => {
  const k = id.toLowerCase()
  for (const [re, label] of LABELS) if (re.test(k)) return label
  return id.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
}

function scan(file) {
  const src = read(file)
  const lines = src.split('\n')
  const out = []
  let section = 'Menu and shared words'
  const formLabel = Object.entries(FORM_LABELS).find(([k]) => file.endsWith(k))?.[1]
  lines.forEach((line) => {
    // The section a line sits in: the nearest <section id>, footer or header above it, or the component it is in.
    // A design with more than one page says which page it is building: if (page === 'sermons') {
    const pg = line.match(/\bpage === '([a-z-]+)'\) \{/)?.[1]
    if (pg) section = `${nice(pg)} page`
    const cls = line.match(/<section[^>]*className="([a-zA-Z ]+)"/)?.[1]?.split(' ').filter((c) => !['dark', 'tint', 'top', 'wrap'].includes(c))[0]
    const id = line.match(/<section[^>]*\bid="([^"]+)"/)?.[1] ?? cls
    if (id) section = nice(id)
    else if (/<footer\b/.test(line)) section = 'Footer'
    else if (/<header\b/.test(line)) section = 'Menu'
    else {
      const fn = line.match(/^(?:export )?(?:async )?function ([A-Z][A-Za-z]+)\(/)?.[1]
      if (fn) section = /^(Lantern|Meadow|Summit|Riverbend|Look|Home|SummitClient|RiverbendClient)$/.test(fn) ? 'Menu and shared words' : nice(fn)
    }
    const re = /(\b(?:aria-label|alt|title|placeholder)=\{)?\bt\(\s*(['"`])((?:\\.|(?!\2).)*)\2\s*\)|<Tx>([^<{]+)<\/Tx>/g
    let m
    while ((m = re.exec(line))) {
      const raw = m[3] ?? m[4]
      if (raw == null || raw.includes('${')) continue
      const text = m[3] != null ? raw.replace(/\\(['"`\\])/g, '$1').replace(/\\n/g, '\n') : raw
      if (!text.trim()) continue
      out.push({ text, section: formLabel ?? section, quiet: Boolean(m[1]) && !/placeholder/.test(m[1]) })
    }
  })
  return out
}

const manifest = {}
for (const [group, files] of Object.entries(SOURCES)) {
  const sections = []
  const seen = new Set()
  for (const file of files) {
    for (const item of scan(file)) {
      if (seen.has(item.text)) continue
      seen.add(item.text)
      let s = sections.find((x) => x.label === item.section)
      if (!s) sections.push((s = { label: item.section, items: [] }))
      s.items.push(item.quiet ? { text: item.text, quiet: true } : { text: item.text })
    }
  }
  manifest[group] = sections
}
const file = path.join(root, 'src/wording/manifest.json')
const next = JSON.stringify(manifest, null, 1) + '\n'
if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== next) fs.writeFileSync(file, next)
if (process.argv.includes('--summary'))
  for (const [g, sections] of Object.entries(manifest)) console.log(g, sections.reduce((n, s) => n + s.items.length, 0), '·', sections.map((s) => `${s.label} ${s.items.length}`).join(', '))
