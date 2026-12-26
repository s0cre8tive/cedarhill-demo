import type { CollectionConfig } from 'payload'
import { aiHelp } from './aiHelp'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'
import { teamCommOn } from '../lib/package'

export const Sermons: CollectionConfig = {
  slug: 'sermons',
  // Earlier saves of each item are kept, so a change can be undone (the Versions tab).
  versions: { maxPerDoc: 15 },
  labels: { singular: 'Sermon', plural: 'Sermons' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'preacher', 'date'],
    description: 'The newest sermon is featured on the homepage.',
    hidden: hiddenForLeaders,
  },
  defaultSort: '-date',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Sermons', slug: 'sermons', title: (d) => String(d.title ?? '') }) },
  fields: [
    { name: 'title', label: 'Sermon title', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'preacher',
          label: 'Who preached',
          type: 'text',
          // The sample pastor's name is only a starting value on the demo's sample church.
          defaultValue: async ({ req }: { req?: { payload?: { findGlobal: (a: { slug: 'brand'; depth: number }) => Promise<{ setupDone?: boolean | null }> } } }) => {
            const brand = await req?.payload?.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)
            return brand?.setupDone ? '' : 'Pastor Renee Walker'
          },
          admin: { width: '50%' },
        },
        {
          name: 'date',
          label: 'Date',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMM d, yyyy' }, width: '50%' },
        },
      ],
    },
    {
      name: 'video',
      label: 'Video link',
      type: 'text',
      admin: { placeholder: 'Paste the YouTube or Facebook link', description: 'Copy the link from YouTube or Facebook and paste it here.' },
    },
    { name: 'scripture', label: 'Scripture (optional)', type: 'text', admin: { placeholder: 'e.g. Isaiah 43:18–19' } },
    { name: 'series', label: 'Series (optional)', type: 'text', admin: { placeholder: 'e.g. Rooted', description: 'Sermons in the same series are grouped on the Watch page.' } },
    { name: 'summary', label: 'Short summary (optional)', type: 'textarea', admin: { components: aiHelp('text', 'summary') } },
    {
      name: 'clips',
      label: 'Clips: the best moments',
      type: 'array',
      labels: { singular: 'Clip', plural: 'Clips' },
      admin: {
        description: 'Add the minute a great moment starts. The Watch page turns each one into a short clip people can jump to and share.',
        initCollapsed: false,
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'title', label: 'What it’s about', type: 'text', required: true, admin: { width: '70%', placeholder: 'e.g. Roots grow in the dark' } },
            { name: 'at', label: 'Starts at', type: 'text', required: true, admin: { width: '30%', placeholder: '12:30' } },
          ],
        },
      ],
    },
    // Cathedral: notes from the team, with @mentions.
    ...(teamCommOn()
      ? [{ name: 'teamComments', type: 'ui' as const, admin: { position: 'sidebar' as const, components: { Field: '@/components/admin/CommentPanel#CommentPanel' } } }]
      : []),
    sampleField,
  ],
}
