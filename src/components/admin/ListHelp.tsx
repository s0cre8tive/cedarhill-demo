import { officeWords } from '../../lib/traditionServer'
import React from 'react'

/**
 * A short "how this screen works" strip above every list in the back office, so nobody has to guess
 * (Veronica, Dec 30, 2026: "make everything dummy proof"). Three plain steps and where the result shows.
 */
type Guide = { steps: string[]; shows?: string; see?: string }

const add = (thing: string, last: string): string[] => ['Press Add new.', `Fill in ${thing}.`, last]

const GUIDES: Record<string, Guide> = {
  events: { steps: add('the name and date', 'Press Save. It shows under Coming up on your site.'), see: '/' },
  sermons: { steps: add('the title, speaker and video link', 'Press Save. It becomes this week’s message.'), see: '/' },
  ministries: { steps: add('the name and a few words', 'Press Save. It joins the Ministries section.'), see: '/' },
  leaders: { steps: add('the name, title and photo', 'Press Save. They show with your pastors.'), see: '/beliefs' },
  faqs: { steps: add('the question and your answer', 'Press Save. It shows on Plan a visit.'), see: '/visit' },
  stories: { steps: add('the person’s name and their story', 'Press Save. It shows in Stories on your home page.'), see: '/' },
  articles: { steps: add('the title and the writing', 'Press Save. It shows in your articles.'), see: '/articles' },
  clips: { steps: add('the clip’s link and a title', 'Press Save. It shows with your short clips.') },
  media: { steps: ['Press Add new and choose a photo.', 'Pick where it shows on your site.', 'Press Save. The site updates right away.'], shows: 'Easier: use Photos in the menu, which shows each place on your site.' },
  inbox: { steps: ['Each row is a form someone filled in on your website.', 'Open one to read it.', 'Set its follow-up status so your team knows it is handled.'] },
  people: { steps: ['Each row is one person.', 'Search by name, email or phone.', 'Open a person to see their notes and follow-ups.'] },
  'follow-ups': { steps: ['Each row is one thing to do for one person.', 'Open it to see who it is assigned to and when it is due.', 'Mark it done when you have reached out.'] },
  tags: { steps: add('a short label, like “New family”', 'Press Save. You can now put that label on people.') },
  attendance: { steps: ['Each row is one check-in.', 'They are added from Sunday check-in.', 'Use Filters to see one Sunday or one person.'] },
  'serve-slots': { steps: add('the date, the team and the role', 'Press Save. Volunteers can sign up for it.') },
  signups: { steps: ['Each row is one person who signed up for an event or a serving spot.', 'Open one to see their details.', 'Use Filters to see one event.'] },
  recaps: { steps: add('this Sunday’s numbers and notes', 'Press Save. Your team gets the recap.') },
  'social-posts': { steps: add('what the post says, where it goes and when', 'Press Save. It shows in the planner on its day.'), shows: 'Easier: use the Social post planner in the menu, which shows what is due.' },
  'team-announcements': { steps: add('the message and who it is for', 'Press Save. Those people are told.') },
  teams: { steps: add('the team’s name and its people', 'Press Save. The team gets its own space.') },
  campuses: { steps: add('the campus name and address', 'Press Save. It shows on your locations.') },
  users: { steps: add('their name and email, and choose their role', 'Press Save. They can sign in with that email.') },
  changes: { steps: ['Each row is one change someone made.', 'Open one to see what changed and who did it.', 'Nothing here can be edited.'] },
  translations: { steps: ['Each row is one line of your site in Spanish.', 'Open one to correct the Spanish.', 'Press Save. The Spanish view uses your wording.'] },
}

export const ListHelp = async (props: { collectionSlug?: string; collectionConfig?: { slug?: string } }) => {
  const slug = props.collectionSlug ?? props.collectionConfig?.slug ?? ''
  const g = GUIDES[slug]
  if (!g) return null
  const { say } = await officeWords()
  return (
    <aside className="ch-listhelp" aria-label="How this screen works">
      <b className="ch-listhelp__title">How this works</b>
      <ol>
        {g.steps.map((s, i) => (
          <li key={i}>
            <i aria-hidden="true">{i + 1}</i>
            <span>{say(s)}</span>
          </li>
        ))}
      </ol>
      {(g.shows || g.see) && (
        <p>
          {g.shows}{' '}
          {g.see && (
            <a href={g.see} target="_blank" rel="noopener">
              See it on your site ↗
            </a>
          )}
        </p>
      )}
    </aside>
  )
}
