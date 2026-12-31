/**
 * Kingdom Kit tutorials: the videos on /admin/tutorials (Veronica, Dec 31, 2026: "a section called kingdomkit
 * tutorials that will be available at all levels"). Every plan and every staff login sees every tutorial.
 *
 * To add one: put the video and its picture in public/kingdom-kit/tutorials/, then add an entry to the right
 * section below. A section with no tutorials is not shown, so sections can be listed before their videos exist.
 */
export type Chapter = { at: number; label: string }
export type Tutorial = { slug: string; number: number; title: string; about: string; length: string; video: string; poster: string; chapters: Chapter[] }
export type TutorialSection = { id: string; title: string; about: string; tutorials: Tutorial[] }

export const TUTORIAL_SECTIONS: TutorialSection[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    about: 'Begin here. From your first sign-in to your live site.',
    tutorials: [
      {
        slug: 'getting-started',
        number: 1,
        title: 'Getting started',
        about: 'Brett sets up a church website from start to finish: creating your login, a head start from your current website, your design, your details, and pressing Publish.',
        length: '5 min',
        video: '/kingdom-kit/tutorials/getting-started.mp4',
        poster: '/kingdom-kit/tutorials/getting-started.jpg',
        chapters: [
          { at: 35, label: 'Create your login' },
          { at: 65, label: 'A head start from your current website' },
          { at: 94, label: 'Your denomination and your design' },
          { at: 130, label: 'Logo, colors, and fonts' },
          { at: 153, label: 'Where and when you meet' },
          { at: 171, label: 'Words for your homepage' },
          { at: 190, label: 'Pastors and what you believe' },
          { at: 228, label: 'Ministries, photos, and links' },
          { at: 262, label: 'The checklist and publishing' },
        ],
      },
    ],
  },
  { id: 'website', title: 'Your Website', about: 'Words, photos, events, sermons, and pages.', tutorials: [] },
  { id: 'outreach', title: 'Outreach', about: 'Messages from your website and following up with guests.', tutorials: [] },
  { id: 'sundays', title: 'Sundays', about: 'Check-in and the serve schedule.', tutorials: [] },
  { id: 'team', title: 'Your Team', about: 'Logins, roles, and talking with your team.', tutorials: [] },
  { id: 'marketing', title: 'Marketing', about: 'Social media, welcome emails, and your email list.', tutorials: [] },
]

export const tutorialCount = () => TUTORIAL_SECTIONS.reduce((n, s) => n + s.tutorials.length, 0)
