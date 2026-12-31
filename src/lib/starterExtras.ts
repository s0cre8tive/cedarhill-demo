import type { Payload } from 'payload'
import { pinnedPackage } from './packageView'

/** Demo content for the Growth and Social sections. Each part is only added when it's missing. */
export const STARTER_EXTRAS = {
  handle: '@cedarhillchurch',
  instagram: 'https://instagram.com/',
  facebook: 'https://facebook.com/',
  youtube: 'https://youtube.com/',
  tiktok: 'https://tiktok.com/',
  posts: [
    { label: 'Sunday recap', caption: 'What a morning. Three baptisms and a full house.', link: '' },
    { label: 'Kids week', caption: 'Cedar Kids sign-ups are open for winter.', link: '' },
    { label: 'Pantry day', caption: '38 volunteers, 214 families. Thank you, Maple Grove.', link: '' },
    { label: 'Verse of the week', caption: 'Save this one for Wednesday.', link: '' },
  ],
  verse: 'They will be like a tree planted by the water that sends out its roots by the stream.',
  verseRef: 'Jeremiah 17:8',
  verseVersion: 'NIV',
  hashtag: '#DeepRoots',
  areas: ['Maple Grove', 'Cedar Heights', 'Old Mill', 'Brookfield', 'Westgate', 'Lakeview'].map((name) => ({ name })),
}

const FAQS = [
  ['What time are services at Cedar Hill Church?', 'We meet every Sunday at 10:30 AM at 2140 Cedar Hill Road in Maple Grove. Doors open 30 minutes early for coffee, and kids check-in opens at 10:10.'],
  ['What should I wear?', 'Whatever you would wear to meet a friend for lunch. You will see jeans, dresses, suits and sneakers in the same row.'],
  ['What happens with my kids?', 'Cedar Kids runs during the Sunday service for birth through 5th grade. Every volunteer is background-checked, and check-in uses matching name tags for pickup.'],
  ['How long is the service?', 'About 75 minutes: music, a short welcome, a message from the Bible and prayer.'],
  ['Where do I park?', 'The front lot is free and saved for first-time guests. Look for the welcome team in green lanyards. They will walk you in.'],
  ['Can I watch before I visit?', 'Yes. Every Sunday message is posted on this site by Monday, so you can get to know us first.'],
]
const STORIES = [
  ['I watched online for two months before I walked in. Someone learned my name the first Sunday and used it the second.', 'Danielle', 'member since 2024'],
  ['My kids ask on Saturday night if tomorrow is a church day. That has never happened before.', 'Marcus and Tia', 'parents of three'],
  ['I came for the food pantry. I stayed because people prayed with me and meant it.', 'Mr. Leonard', 'Saturday volunteer'],
]
const ARTICLES = [
  ['Why we read slowly', 'A whole chapter in a week is fast. Here is what happens when a church takes a month.', 'Pastor Jacob Walker', 'Most reading plans are built for speed. Ours is built for roots.\n\nThis fall we spent four weeks in a single psalm. The first week we read it. The second week we asked what it said about God. The third week we asked what it said about us. The fourth week we prayed it out loud, together.\n\nReading slowly is not about knowing less of the Bible. It is about letting the part you read get all the way in. If you have never read Scripture this way, start with Psalm 1 and give it seven days.'],
  ['How to pray when you have no words', 'Three short prayers from the Psalms you can borrow tonight.', 'Pastor Renee Walker', 'Some nights the words do not come. That is not a failure of faith. It is the reason the Psalms exist.\n\nWhen you are afraid: "When I am afraid, I put my trust in you." (Psalm 56:3)\n\nWhen you are worn out: "My soul finds rest in God alone." (Psalm 62:1)\n\nWhen you do not know what to ask for: "Search me, God, and know my heart." (Psalm 139:23)\n\nPick one. Say it slowly, three times. That counts as praying.'],
  ['What to expect at Cedar Kids', 'Check-in, classrooms, snacks and pickup, explained for first-time parents.', 'Cedar Kids team', 'Your first Sunday with kids goes like this.\n\nCheck-in opens at 10:10 in the front lobby. You give us your child’s name and any allergies, and you both get a matching name tag. Only the adult holding the matching tag can pick up.\n\nRooms are grouped by age, from the nursery through 5th grade. Every volunteer is background-checked and no adult is ever alone with a child.\n\nKids get a Bible story, a game, a snack and a take-home page so you can ask about it in the car. If your child needs you, we text the number you gave at check-in.'],
]
const CLIPS = [
  ['Planted, not potted', 'Psalm 1', '0:45'],
  ['The door is already open', 'Revelation 3:8', '0:52'],
  ['Why rest is obedience', 'Exodus 20:8–11', '0:49'],
  ['Small roots, big storms', 'Matthew 7:24–27', '0:57'],
  ['You are not behind', 'Ecclesiastes 3:1–11', '0:41'],
]

/** The starter records' names, for telling samples apart where a record has no sample mark (see collections/sample.ts). */
export const SAMPLE_EXTRAS = {
  faqs: FAQS.map((f) => f[0]),
  stories: STORIES.map((s) => s[1]),
  articles: ARTICLES.map((a) => a[0]),
  clips: CLIPS.map((c) => c[0]),
}

export async function loadStarterExtras(payload: Payload, opts: { reset?: boolean } = {}) {
  const ctx = { skipLog: true }
  const empty = async (collection: 'faqs' | 'stories' | 'articles' | 'clips') => (await payload.count({ collection })).totalDocs === 0
  try {
    const extras = await payload.findGlobal({ slug: 'site-extras', depth: 0 })
    if (opts.reset || !extras.handle) await payload.updateGlobal({ slug: 'site-extras', context: ctx, data: STARTER_EXTRAS as never })
    if (await empty('faqs'))
      for (const [i, [question, answer]] of FAQS.entries()) await payload.create({ collection: 'faqs', context: ctx, data: { question, answer, order: i + 1 } })
    if (await empty('stories'))
      for (const [i, [quote, name, detail]] of STORIES.entries()) await payload.create({ collection: 'stories', context: ctx, data: { quote, name, detail, order: i + 1 } })
    const day = (back: number) => new Date(Date.now() - back * 86400000).toISOString()
    if (await empty('articles'))
      for (const [i, [title, summary, author, body]] of ARTICLES.entries())
        await payload.create({ collection: 'articles', context: ctx, data: { title, summary, author, body, date: day(3 + i * 9) } })
    if (await empty('clips'))
      for (const [i, [title, detail, length]] of CLIPS.entries())
        await payload.create({ collection: 'clips', context: ctx, data: { title, detail, length, video: 'https://youtube.com/', date: day(1 + i * 7) } })
    // Demo only: a few planned social posts, so the planner has something to show. A real church's planner starts empty.
    if (!pinnedPackage() && (await empty('social-posts' as never))) {
      const at = (days: number, hour: number) => {
        const d = new Date(Date.now() + days * 86400000)
        d.setUTCHours(hour + 5, 0, 0, 0)
        return d.toISOString()
      }
      const posts: Array<[string, number, number, string, string, boolean]> = [
        ['This Sunday: “Rooted,” week three. Bring a friend and come a few minutes early for coffee. Services at 10:30 AM.', -1, 9, 'approved', 'Tasha Bennett', true],
        ['Youth Lock-In is two weeks away! Middle and high school, Friday 7 PM to Saturday 8 AM. Sign up on our website.', 1, 17, 'pending', 'Marcus Reed', true],
        ['Neighbors Pantry is open Saturday from 9 to 11 AM. If you or someone you know needs groceries this week, come see us.', 2, 10, 'approved', 'Tasha Bennett', false],
        ['“He restores my soul.” Psalm 23:3. A word for your week.', 4, 7, 'draft', 'Tasha Bennett', true],
        ['Thank you to everyone who served at Fall Festival. 400 neighbors came through our doors.', -5, 12, 'posted', 'Tasha Bennett', true],
      ]
      for (const [caption, days, hour, status, writtenBy, onInstagram] of posts)
        await payload.create({ collection: 'social-posts' as never, context: ctx, data: { caption, date: at(days, hour), status, writtenBy, onFacebook: true, onInstagram } as never })
    }
  } catch (err) {
    payload.logger.warn(`Growth and Social demo content could not be loaded (${(err as Error).message}).`)
  }
}
