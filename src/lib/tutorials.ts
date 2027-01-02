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
      {
        slug: 'your-website-score',
        number: 2,
        title: 'Your website score',
        about: 'Brett shows where your score lives, what Kingdom Kit has already fixed from your old site, and the three steps that raise it: add an event, post a sermon, and connect visitor counts. Then he publishes and reads the measured score.',
        length: '3 min',
        video: '/kingdom-kit/tutorials/your-website-score.mp4',
        poster: '/kingdom-kit/tutorials/your-website-score.jpg',
        chapters: [
          { at: 28, label: 'Find your score' },
          { at: 46, label: 'What is already fixed' },
          { at: 63, label: 'The three steps left' },
          { at: 79, label: 'Add an event' },
          { at: 99, label: 'Post a sermon' },
          { at: 123, label: 'Connect visitor counts' },
          { at: 141, label: 'Publish' },
          { at: 154, label: 'Your measured score' },
          { at: 176, label: 'Check again' },
        ],
      },
      {
        slug: 'the-details',
        number: 3,
        title: 'The details',
        about: 'Brett goes back through the setup for the little things he skipped the first time: your short name, the browser tab icon, fonts, naming your dashboard, another service time, ministry photos, photo descriptions, and your Google Analytics ID.',
        length: '4 min',
        video: '/kingdom-kit/tutorials/the-details.mp4',
        poster: '/kingdom-kit/tutorials/the-details.jpg',
        chapters: [
          { at: 26, label: 'Where your setup answers live' },
          { at: 38, label: 'Your short name' },
          { at: 49, label: 'The browser tab icon' },
          { at: 65, label: 'Fonts' },
          { at: 80, label: 'Name your dashboard' },
          { at: 100, label: 'Service times and your giving link' },
          { at: 119, label: 'Pastors and staff' },
          { at: 135, label: 'Beliefs' },
          { at: 149, label: 'Ministry photos' },
          { at: 171, label: 'Photos and descriptions' },
          { at: 193, label: 'Links and visitor counts' },
          { at: 222, label: 'Save and see the checklist' },
        ],
      },
    ],
  },
  {
    id: 'website',
    title: 'Your Website',
    about: 'Words, photos, events, sermons, and pages.',
    tutorials: [
      {
        slug: 'posting-a-sermon',
        number: 1,
        title: 'Posting a sermon',
        about: 'Brett posts Sunday’s message in about a minute: the title, who preached, the date, the video link from YouTube or Facebook, the scripture, the series, and a short summary. Press Save and it is featured on your homepage.',
        length: '1 min',
        video: '/kingdom-kit/tutorials/posting-a-sermon.mp4',
        poster: '/kingdom-kit/tutorials/posting-a-sermon.jpg',
        chapters: [
          { at: 14, label: 'Open Sermons' },
          { at: 23, label: 'Title and who preached' },
          { at: 34, label: 'The date' },
          { at: 39, label: 'The video link' },
          { at: 48, label: 'Scripture and series' },
          { at: 59, label: 'A short summary' },
          { at: 66, label: 'Save and see it on your site' },
        ],
      },
      {
        slug: 'service-times-and-top-banner',
        number: 2,
        title: 'Service times and the top banner',
        about: 'Brett changes a service time, updates the address and phone, and shows where the change appears on your site. Then he puts a banner across the top of the website and sets the day it turns itself off.',
        length: '2 min',
        video: '/kingdom-kit/tutorials/service-times-and-top-banner.mp4',
        poster: '/kingdom-kit/tutorials/service-times-and-top-banner.jpg',
        chapters: [
          { at: 17, label: 'Open Service times and contact' },
          { at: 22, label: 'Change a service time' },
          { at: 34, label: 'Address and phone' },
          { at: 46, label: 'Save and see it on your site' },
          { at: 56, label: 'The top banner' },
          { at: 66, label: 'Write your message' },
          { at: 74, label: 'Set the day it turns off' },
          { at: 81, label: 'Save and see the banner' },
        ],
      },
    ],
  },
  { id: 'outreach', title: 'Outreach', about: 'Messages from your website and following up with guests.', tutorials: [] },
  { id: 'sundays', title: 'Sundays', about: 'Check-in and the serve schedule.', tutorials: [] },
  { id: 'team', title: 'Your Team', about: 'Logins, roles, and talking with your team.', tutorials: [] },
  { id: 'marketing', title: 'Marketing', about: 'Social media, welcome emails, and your email list.', tutorials: [] },
  {
    id: 'enhanced-features',
    title: 'Enhanced Features',
    about: 'The extras that help your church reach more people.',
    tutorials: [
      {
        slug: 'your-website-in-spanish',
        number: 1,
        title: 'Your website in Spanish',
        about: 'Sofía shows how a visitor switches your site to Spanish with one word in the menu, how the site writes the Spanish for your own words, and where you correct a line so it sounds like your church.',
        length: '2 min',
        video: '/kingdom-kit/tutorials/your-website-in-spanish.mp4',
        poster: '/kingdom-kit/tutorials/your-website-in-spanish.jpg',
        chapters: [
          { at: 15, label: 'Churches with more than one language' },
          { at: 34, label: 'The Español switch' },
          { at: 49, label: 'Your own words, in Spanish' },
          { at: 67, label: 'Back to English' },
          { at: 70, label: 'Where to check the Spanish' },
          { at: 86, label: 'Correct a line' },
          { at: 107, label: 'Your correction is kept' },
          { at: 114, label: 'A tip from Sofía' },
        ],
      },
      {
        slug: 'help-me-write',
        number: 2,
        title: 'Help me write',
        about: 'Sofía shows the writing helper: a first draft from a few facts when a box is empty, a warmer rewrite of something already written, and a more natural line of Spanish. You read every suggestion and decide whether to use it.',
        length: '2 min',
        video: '/kingdom-kit/tutorials/help-me-write.mp4',
        poster: '/kingdom-kit/tutorials/help-me-write.jpg',
        chapters: [
          { at: 16, label: 'When a box is empty' },
          { at: 29, label: 'A first draft from your facts' },
          { at: 57, label: 'Improve what you already wrote' },
          { at: 88, label: 'It works in Spanish too' },
          { at: 104, label: 'Two things to know' },
          { at: 117, label: 'Where to find it' },
        ],
      },
    ],
  },
]

export const tutorialCount = () => TUTORIAL_SECTIONS.reduce((n, s) => n + s.tutorials.length, 0)
