import type { GlobalConfig } from 'payload'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logGlobal } from '../lib/changeLog'

/** Social profiles, this week's posts, the verse of the week and the neighborhoods served. */
export const SiteExtras: GlobalConfig = {
  slug: 'site-extras',
  // Every save is kept, so staff can compare with an earlier one and bring it back (the Versions tab).
  versions: { max: 30 },
  label: 'Social, Verse & Neighborhoods',
  admin: {
    hideAPIURL: true,
    group: 'Website',
    hidden: hiddenForLeaders,
    description: 'Used by the Growth and Social designs and by the link-in-bio page at /links.',
  },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: logGlobal('Social, verse and neighborhoods', 'site-extras') },
  fields: [
    {
      name: 'prayerBoard',
      label: 'Offer a prayer board',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Off (the usual setting): every prayer request is private, and your prayer form is unchanged. On: the prayer form also asks each person whether they want to share their request openly. It stays private unless they say yes. Shared requests show on a page at /prayer-board, and only after someone on your team has read the request and said yes.' },
    },
    {
      type: 'collapsible',
      label: 'Social profiles',
      fields: [
        { name: 'handle', label: 'Handle', type: 'text', admin: { placeholder: '@cedarhillchurch', description: 'Shown next to posts and on the link-in-bio page.' } },
        {
          type: 'row',
          fields: [
            { name: 'instagram', label: 'Instagram link', type: 'text', admin: { width: '50%' } },
            { name: 'facebook', label: 'Facebook link', type: 'text', admin: { width: '50%' } },
            { name: 'youtube', label: 'YouTube link', type: 'text', admin: { width: '50%' } },
            { name: 'tiktok', label: 'TikTok link', type: 'text', admin: { width: '50%' } },
          ],
        },
        { name: 'reviewLink', label: 'Google review link (optional)', type: 'text', admin: { placeholder: 'https://g.page/r/…/review', description: 'In your Google Business Profile, press “Ask for reviews” and paste that link here. Your link page then shows “Leave us a Google review.”' } },
      ],
    },
    {
      name: 'posts',
      label: 'This week on social',
      labels: { singular: 'Post', plural: 'Posts' },
      type: 'array',
      maxRows: 4,
      admin: { description: 'Up to four posts to feature on the homepage. Add the photo, a short caption and the link to the post.' },
      fields: [
        { name: 'label', label: 'Label on the photo', type: 'text', required: true, admin: { placeholder: 'e.g. Sunday recap' } },
        { name: 'caption', label: 'Caption', type: 'text' },
        { name: 'link', label: 'Link to the post', type: 'text' },
        { name: 'image', label: 'Photo', type: 'upload', relationTo: 'media' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Verse of the week',
      fields: [
        { name: 'verse', label: 'Verse', type: 'textarea', admin: { description: 'Keep it short enough to fit a square graphic.' } },
        {
          type: 'row',
          fields: [
            { name: 'verseRef', label: 'Reference', type: 'text', admin: { placeholder: 'Jeremiah 17:8', width: '50%' } },
            { name: 'verseVersion', label: 'Translation', type: 'text', admin: { placeholder: 'NIV', width: '25%' } },
            { name: 'hashtag', label: 'Hashtag', type: 'text', admin: { placeholder: '#DeepRoots', width: '25%' } },
          ],
        },
      ],
    },
    {
      name: 'areas',
      label: 'Neighborhoods you serve',
      labels: { singular: 'Neighborhood', plural: 'Neighborhoods' },
      type: 'array',
      admin: { description: 'Towns and neighborhoods people drive in from. Helps "church near me" searches.' },
      fields: [{ name: 'name', label: 'Name', type: 'text', required: true }],
    },
  ],
}
