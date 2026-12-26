import type { CollectionConfig } from 'payload'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'

export const Clips: CollectionConfig = {
  slug: 'clips',
  labels: { singular: 'Clip', plural: 'Sermon clips' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'detail', 'date'],
    description: 'Short vertical clips cut from Sunday messages for Reels, TikTok and Shorts. Shown in the Social designs. Newest shows first.',
    hidden: hiddenForLeaders,
  },
  defaultSort: '-date',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Sermon clips', slug: 'clips', title: (d) => String(d.title ?? '') }) },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'video', label: 'Link to the clip', type: 'text', required: true, admin: { description: 'A YouTube Shorts, Instagram Reel or TikTok link.' } },
    { name: 'detail', label: 'Passage or note', type: 'text', admin: { placeholder: 'e.g. Psalm 1' } },
    { name: 'length', label: 'Length', type: 'text', admin: { placeholder: 'e.g. 0:45', width: '50%' } },
    { name: 'date', label: 'Date', type: 'date', required: true, defaultValue: () => new Date().toISOString(), admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } } },
    { name: 'image', label: 'Cover photo', type: 'upload', relationTo: 'media', admin: { position: 'sidebar', description: 'Optional. YouTube clips show their own cover.' } },
    sampleField,
  ],
}
