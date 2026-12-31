import { currentChurch } from '../churches/current'
import { viewHas } from './viewPackage'

/**
 * Planning Center on the church's site: its public events, sign-ups and groups, each on a page of its own
 * (/calendar, /signups, /groups). Growth and up.
 *
 * Today this serves the sample version only, on the demo. The live connection (the church presses Connect,
 * signs in at Planning Center and approves Kingdom Kit) is the next step: it needs Kingdom Kit's own Planning
 * Center developer keys and a church account to test against. When it is built, `planningCenter()` is the
 * one place that changes: the pages below it stay as they are.
 */
export type PcEvent = { id: string; name: string; day: string; time: string; place?: string; about?: string; link?: string; signup?: boolean }
export type PcSignup = { id: string; name: string; when: string; about: string; cost?: string; closes?: string; link?: string }
export type PcGroup = { id: string; name: string; kind: string; meets: string; place?: string; about: string; open: boolean; link?: string }
export type PcData = { sample: boolean; events: PcEvent[]; signups: PcSignup[]; groups: PcGroup[] }

/** Sample dates always sit in the weeks ahead, so the sample never looks out of date. */
const ahead = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

const sample = (): PcData => ({
  sample: true,
  events: [
    { id: 'e1', name: 'Midweek prayer', day: ahead(3), time: '7:00 PM', place: 'Chapel', about: 'An hour of prayer for our church and our city.' },
    { id: 'e2', name: 'Youth night', day: ahead(5), time: '6:30 PM', place: 'Student center', about: 'Games, worship and small groups for grades 6 to 12.' },
    { id: 'e3', name: 'Newcomers lunch', day: ahead(10), time: '12:30 PM', place: 'Fellowship hall', about: 'Meet the pastors and hear our story over lunch.', signup: true },
    { id: 'e4', name: 'Serve Saturday', day: ahead(13), time: '9:00 AM', place: 'Meet in the lobby', about: 'A morning serving our neighbors together.', signup: true },
    { id: 'e5', name: 'Baptism Sunday', day: ahead(17), time: '10:30 AM', place: 'Sanctuary', about: 'Celebrate with those taking their next step.' },
    { id: 'e6', name: 'Marriage night', day: ahead(24), time: '6:00 PM', place: 'Fellowship hall', about: 'Dinner and a talk for couples. Childcare provided.', signup: true },
  ],
  signups: [
    { id: 's1', name: 'Newcomers lunch', when: ahead(10), about: 'Lunch is on us. Tell us how many are coming.', cost: 'Free', closes: ahead(8) },
    { id: 's2', name: 'Serve Saturday', when: ahead(13), about: 'Pick a team: food pantry, yard work or the school project.', cost: 'Free', closes: ahead(11) },
    { id: 's3', name: 'Marriage night', when: ahead(24), about: 'Dinner for two and childcare for the evening.', cost: '$30 a couple', closes: ahead(20) },
    { id: 's4', name: 'Summer camp', when: 'July 12 to 16', about: 'Five days away for students in grades 6 to 12.', cost: '$285', closes: 'June 1' },
  ],
  groups: [
    { id: 'g1', name: 'Tuesday morning women', kind: 'Women', meets: 'Tuesdays, 9:30 AM', place: 'Room 204', about: 'Bible study and prayer, with childcare.', open: true },
    { id: 'g2', name: 'Men’s breakfast', kind: 'Men', meets: 'Saturdays, 7:30 AM', place: 'Fellowship hall', about: 'Breakfast, a short study and honest talk.', open: true },
    { id: 'g3', name: 'Young adults', kind: 'Young adults', meets: 'Thursdays, 7:00 PM', place: 'In a home nearby', about: 'For ages 18 to 30. Dinner first.', open: true },
    { id: 'g4', name: 'Parents of teens', kind: 'Families', meets: 'Every other Sunday, 5:00 PM', place: 'Room 110', about: 'Encouragement for the teenage years.', open: false },
    { id: 'g5', name: 'Grief support', kind: 'Care', meets: 'Mondays, 6:30 PM', place: 'Chapel', about: 'A gentle place to walk through loss together.', open: true },
    { id: 'g6', name: 'Online Bible study', kind: 'Online', meets: 'Wednesdays, 8:00 PM', place: 'On video call', about: 'Join from anywhere.', open: true },
  ],
})

/**
 * What the Planning Center pages show, or null when they should not show at all: the package does not include
 * the connection, or this is a church's own site (nothing is connected yet, so there is nothing to show).
 */
export async function planningCenter(): Promise<PcData | null> {
  const [church, included] = await Promise.all([currentChurch(), viewHas('planningCenter')])
  if (!included || church.fromSetup) return null
  return sample()
}
