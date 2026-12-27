import type { GlobalConfig } from 'payload'
import { isStaff } from '../access'
import { kitPackage } from '../lib/package'
import { logGlobal } from '../lib/changeLog'

/** The three emails a first-time guest gets. Sample wording a church makes its own. */
export const WELCOME_DEFAULTS = [
  {
    days: 0,
    subject: 'Thank you for reaching out to {church}',
    body: 'Hi {first},\n\nThank you for getting in touch with {church}. A real person on our team has your note and will follow up with you soon.\n\nIf you are planning a visit, here is when we gather:\n{times}\n\nWe are glad you found us.',
  },
  {
    days: 3,
    subject: 'What to expect at {church}',
    body: 'Hi {first},\n\nA few things people ask before a first visit:\n\n- Come as you are. There is no dress code.\n- Look for the welcome team at the door. They will help with kids’ check-in and a seat.\n- A service runs a little over an hour.\n\nPlan your visit here and we will save you a seat: {visit}',
  },
  {
    days: 7,
    subject: 'A next step at {church}',
    body: 'Hi {first},\n\nWe hope your week has been a good one. When you are ready for a next step, a small group or a serving team is the easiest way to get to know people.\n\nReply to this email and tell us what you are interested in, and someone will help you find the right fit.',
  },
] as const

const step = (n: 1 | 2 | 3, label: string, d: (typeof WELCOME_DEFAULTS)[number]) => ({
  type: 'collapsible' as const,
  label,
  admin: { initCollapsed: n !== 1 },
  fields: [
    ...(n === 1 ? [] : [{ name: `days${n}`, label: 'Days after the first email', type: 'number' as const, min: 1, max: 60, defaultValue: d.days, admin: { width: '30%' } }]),
    { name: `subject${n}`, label: 'Subject', type: 'text' as const, maxLength: 120, defaultValue: d.subject },
    { name: `body${n}`, label: 'Message', type: 'textarea' as const, maxLength: 3000, defaultValue: d.body, admin: { rows: 10 } },
  ],
})

export const WelcomeSeries: GlobalConfig = {
  slug: 'welcome-series',
  label: 'Welcome emails',
  admin: {
    hideAPIURL: true,
    group: 'People',
    hidden: () => kitPackage() === 'chapel',
    description:
      'Three short emails a first-time guest gets after filling in Plan a Visit, a Connect Card or Stay Connected: one right away, then two more over the next week. They go out by themselves so nobody waits to hear from you, and your team still follows up in person. Use {first} for the guest’s first name, {church} for your church’s name, {times} for your service times and {visit} for your Plan a Visit link.',
  },
  access: { read: isStaff, update: isStaff },
  hooks: { afterChange: logGlobal('Welcome emails', 'welcome-series') },
  fields: [
    { name: 'on', label: 'Send welcome emails', type: 'checkbox', defaultValue: false, admin: { description: 'Off until you switch it on. Read all three first.' } },
    step(1, 'Email 1: right away', WELCOME_DEFAULTS[0]),
    step(2, 'Email 2', WELCOME_DEFAULTS[1]),
    step(3, 'Email 3', WELCOME_DEFAULTS[2]),
  ],
}
