'use server'

import { headers } from 'next/headers'
import { getPayloadClient } from '@/lib/site'
import { HEARD } from '@/lib/heard'
import { prayerBoardOn } from '@/lib/prayerBoard'

/* Simple spam protection: max 5 submissions per person every 10 minutes. */
const WINDOW = 10 * 60 * 1000
const LIMIT = 5
const hits = new Map<string, number[]>()
function tooMany(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > LIMIT
}

type FormType = 'visit' | 'member' | 'salvation' | 'prayer' | 'connect' | 'card'

/** Friendly question labels so the inbox reads like a conversation, not a database. */
const LABELS: Record<FormType, Record<string, string>> = {
  visit: {
    visit_service: 'Planning to join us for',
    visit_date: 'Date',
    party_size: 'How many are coming',
    heard_from: 'Heard about us from',
    children: 'Bringing children',
    interests: 'Interested in',
    notes: 'Notes or questions',
    contact_pref: 'Best way to reach them',
  },
  member: {
    address: 'Street address',
    city: 'City',
    state: 'State',
    zip: 'ZIP',
    birthday: 'Birthday',
    attending: 'Attending for',
    saved: 'Accepted Jesus as Lord and Savior',
    baptized: 'Baptized',
    join_type: 'Joining by',
    notes: 'Notes',
    serve: 'Would love to serve in',
    family: 'Family members joining',
  },
  salvation: {
    decision: 'Their decision',
    decision_date: 'When',
    decision_where: 'Where',
    next: 'Would like help with',
    notes: 'They shared',
    prayer: 'How we can pray',
  },
  connect: {
    interests: 'Wants to hear about',
    signup_from: 'Signed up from',
  },
  card: {
    visit: 'This is my',
    wants: 'I’d like to',
    service: 'Service',
    prayer: 'How we can pray',
  },
  prayer: {
    category: 'Praying for',
    share: 'Prayer board',
    request: 'Prayer request',
    callback: 'Wants someone to reach out',
    visibility: 'Who may see this',
  },
}

const VISIT: Record<string, string> = { first: 'First visit', few: 'Been a few times', home: 'Calls this church home' }
const WANTS: Record<string, string> = {
  jesus: 'Know more about Jesus',
  group: 'Join a small group',
  serve: 'Serve on a team',
  baptism: 'Get baptized',
  member: 'Become a member',
}

const SKIP = new Set(['_started', 'service_date', 'website', 'consent', 'covenant', 'first_name', 'last_name', 'name', 'email', 'phone', 'contact', 'anonymous'])

const clean = (v: FormDataEntryValue | null, max = 2000) =>
  typeof v === 'string' ? v.trim().slice(0, max) : ''

export type SubmitResult = { ok: true; first: string; code?: string } | { ok: false; error: string }

export async function submitForm(type: FormType, formData: FormData): Promise<SubmitResult> {
  if (!LABELS[type]) return { ok: false, error: 'Unknown form.' }

  // Spam trap: real people never fill this hidden field.
  if (clean(formData.get('website'))) return { ok: true, first: '' }

  // Bots submit instantly; people take at least a few seconds.
  const started = Number(formData.get('_started'))
  if (started && Date.now() - started < 3000) return { ok: true, first: '' }

  const h = await headers()
  const ip = (h.get('x-forwarded-for') || h.get('x-real-ip') || 'unknown').split(',')[0].trim()
  if (tooMany(ip)) return { ok: false, error: 'Too many forms sent at once. Please wait a few minutes and try again.' }

  const anonymous = type === 'prayer' && formData.get('anonymous') === 'on'
  const first = clean(formData.get('first_name'), 80)
  const last = clean(formData.get('last_name'), 80)
  let name = [first, last].filter(Boolean).join(' ') || clean(formData.get('name'), 120)
  let email = clean(formData.get('email'), 200)
  let phone = clean(formData.get('phone'), 40)

  if (type === 'prayer') {
    const contact = clean(formData.get('contact'), 200)
    if (contact.includes('@')) email = contact
    else if (contact) phone = contact
    if (!clean(formData.get('request'))) return { ok: false, error: 'Please share your prayer request.' }
  } else if (type === 'connect') {
    // The pop-up only asks for a first name and email.
    if (!first || !email) return { ok: false, error: 'Please add your first name and email.' }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'That email doesn’t look quite right.' }
  } else if (type === 'card') {
    // A connect card only needs a first name and one way to reach them.
    if (!first) return { ok: false, error: 'Please add your first name.' }
    if (!email && !phone) return { ok: false, error: 'Please add a phone number or email so we can say hello.' }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'That email doesn’t look quite right.' }
  } else if (!first || !last || !email) {
    return { ok: false, error: 'Please fill in your name and email.' }
  }

  if (anonymous) {
    name = 'Anonymous'
    email = ''
    phone = ''
  }

  // Turn every answer into "Question: answer" lines.
  const grouped = new Map<string, string[]>()
  for (const [key, value] of formData.entries()) {
    if (SKIP.has(key) || key.startsWith('$')) continue
    const v = clean(value)
    if (!v) continue
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key)!.push(v === 'on' ? 'Yes' : v)
  }
  const lines: string[] = []
  for (const [key, values] of grouped) {
    const label = LABELS[type][key] ?? key.replace(/_/g, ' ')
    let answer = values.map((v) => v.charAt(0).toUpperCase() + v.slice(1)).join(', ')
    if (key === 'visit') answer = VISIT[values[0]] ?? answer
    if (key === 'wants') answer = values.map((v) => WANTS[v] ?? v).join(', ')
    if (key === 'visibility') answer = values[0] === 'pastors' ? 'Pastors only' : 'Pastors & prayer team'
    if (key === 'share') answer = values[0] === 'board' ? 'Share on the prayer board' : 'Keep it private'
    lines.push(`${label}: ${answer}`)
  }
  if (anonymous) lines.unshift('Submitted anonymously')

  const meta =
    type === 'card'
      ? {
          visit: clean(formData.get('visit'), 20) || 'first',
          wants: formData.getAll('wants').map((v) => clean(v, 20)).filter((v) => v in WANTS),
          serviceDate: clean(formData.get('service_date'), 10) || undefined,
        }
      : type === 'visit'
        ? {
            // What the visit confirmation email is built from.
            service: clean(formData.get('visit_service'), 120) || undefined,
            date: clean(formData.get('visit_date'), 10) || undefined,
            children: formData.get('children') === 'yes',
          }
        : undefined

  const visibility = type === 'prayer' && formData.get('visibility') === 'pastors' ? 'pastors' : 'team'
  // Only when the church offers a board and this person chose it. It still waits for the team's yes.
  const board = type === 'prayer' && formData.get('share') === 'board' && (await prayerBoardOn())

  let code = ''
  try {
    const payload = await getPayloadClient()
    const made = await payload.create({
      collection: 'inbox',
      data: {
        formType: type,
        status: 'new',
        name: name || 'Not given',
        email,
        phone,
        summary: lines.join('\n'),
        visibility,
        ...(meta ? { meta } : {}),
        ...(board ? { board: true, boardOk: false, boardName: anonymous ? 'Anonymous' : (name.split(/\s+/)[0] || 'Anonymous').slice(0, 40), boardText: clean(formData.get('request'), 600), prayed: 0 } : {}),
      },
    })
    // Plan a Visit: a code to show at the welcome desk, for churches that have one.
    if (type === 'visit') {
      const { codePage, welcomeCodeOn } = await import('@/lib/visitCode')
      if (await welcomeCodeOn(payload)) code = codePage('', made.id)
    }
  } catch (err) {
    console.error('Form submit failed', err)
    return { ok: false, error: 'Something went wrong sending your form. Please try again, or call the church office.' }
  }

  return { ok: true, first: anonymous ? '' : first || name.split(' ')[0] || '', ...(code ? { code } : {}) }
}

/**
 * "I'm interested" and kids' sign-ups from a ministry card. Lands in the Inbox as its own kind of response,
 * adds the person to People tagged with the ministry, and gives staff a follow-up.
 */
export async function submitInterest(formData: FormData): Promise<SubmitResult> {
  if (clean(formData.get('website'))) return { ok: true, first: '' }
  const started = Number(formData.get('_started'))
  if (started && Date.now() - started < 3000) return { ok: true, first: '' }
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || h.get('x-real-ip') || 'unknown').split(',')[0].trim()
  if (tooMany(ip)) return { ok: false, error: 'Too many forms sent at once. Please wait a few minutes and try again.' }

  const first = clean(formData.get('first_name'), 80)
  const last = clean(formData.get('last_name'), 80)
  const email = clean(formData.get('email'), 200)
  const phone = clean(formData.get('phone'), 40)
  const what = clean(formData.get('what'), 120)
  if (!first) return { ok: false, error: 'Please add your first name.' }
  if (!email && !phone) return { ok: false, error: 'Please add a phone number or email so we can reach you.' }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'That email doesn’t look quite right.' }

  const lines = [
    what && `Interested in: ${what}`,
    clean(formData.get('child'), 120) && `Child’s name: ${clean(formData.get('child'), 120)}`,
    clean(formData.get('grade'), 60) && `Age or grade: ${clean(formData.get('grade'), 60)}`,
    clean(formData.get('notes')) && `Notes: ${clean(formData.get('notes'))}`,
  ].filter(Boolean)

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'inbox',
      data: { formType: 'interest', status: 'new', name: [first, last].filter(Boolean).join(' '), email, phone, summary: lines.join('\n'), visibility: 'team', meta: { interest: what } },
    })
    // What to know and the next meeting, by email. Never holds up the form: a person still follows up.
    if (email && what) {
      const { sendInterestEmail } = await import('@/lib/interestMail')
      await sendInterestEmail(payload, { first, email, what }).catch((err) => console.error('Interest email failed', err))
    }
  } catch (err) {
    console.error('Interest form failed', err)
    return { ok: false, error: 'Something went wrong sending your form. Please try again, or call the church office.' }
  }
  return { ok: true, first }
}

export type SignUpResult = { ok: true; first: string; what: string } | { ok: false; error: string }

/** Event and serve sign-ups. Adds the person to People and checks there's still room. */
export async function signUp(kind: 'event' | 'serve', id: string, formData: FormData): Promise<SignUpResult> {
  if (clean(formData.get('website'))) return { ok: true, first: '', what: '' }
  const started = Number(formData.get('_started'))
  if (started && Date.now() - started < 2500) return { ok: true, first: '', what: '' }
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || h.get('x-real-ip') || 'unknown').split(',')[0].trim()
  if (tooMany(ip)) return { ok: false, error: 'Too many sign-ups at once. Please wait a few minutes and try again.' }

  const first = clean(formData.get('first_name'), 80)
  const last = clean(formData.get('last_name'), 80)
  const email = clean(formData.get('email'), 200)
  const phone = clean(formData.get('phone'), 40)
  const guests = Math.min(Math.max(Number(formData.get('guests')) || 1, 1), 12)
  if (!first || !last) return { ok: false, error: 'Please add your first and last name.' }
  if (!email && !phone) return { ok: false, error: 'Please add an email or phone number for your reminder.' }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'That email doesn’t look quite right.' }

  try {
    const payload = await getPayloadClient()
    const { signUpFor } = await import('@/lib/signups')
    const heardRaw = clean(formData.get('heard'), 60)
    const heard = (HEARD as readonly string[]).includes(heardRaw) ? heardRaw : ''
    const res = await signUpFor(payload, kind, id, { name: `${first} ${last}`, email, phone, guests, heard })
    if (!res.ok) return res
    return { ok: true, first, what: res.what }
  } catch (err) {
    console.error('Sign-up failed', err)
    return { ok: false, error: 'Something went wrong. Please try again, or call the church office.' }
  }
}

/** "I prayed" on the prayer board: adds one to that request's count. */
export async function prayedFor(id: string): Promise<{ ok: boolean; prayed?: number }> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') || h.get('x-real-ip') || 'unknown').split(',')[0].trim()
  if (tooMany(ip)) return { ok: false }
  if (!/^\d{1,12}$/.test(String(id))) return { ok: false }
  try {
    const payload = await getPayloadClient()
    const { addPrayer } = await import('@/lib/prayerBoard')
    const prayed = await addPrayer(payload, id)
    return prayed === null ? { ok: false } : { ok: true, prayed }
  } catch (err) {
    console.error('Prayer count failed', err)
    return { ok: false }
  }
}
