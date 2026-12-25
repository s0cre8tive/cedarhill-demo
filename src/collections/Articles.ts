import type { CollectionConfig } from 'payload'
import { aiHelp } from './aiHelp'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'

export const Articles: CollectionConfig = {
  slug: 'articles',
  // Earlier saves of each item are kept, so a change can be undone (the Versions tab).
  versions: { maxPerDoc: 15 },
  labels: { singular: 'Article', plural: 'Articles' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'author', 'date'],
    description: 'Short articles that answer the questions neighbors type into search. Shown under "From the journal" in the Growth and Social designs. Newest shows first.',
    hidden: hiddenForLeaders,
  },
  defaultSort: '-date',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Articles', slug: 'articles', title: (d) => String(d.title ?? '') }) },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    { name: 'summary', label: 'One-sentence summary', type: 'textarea', required: true, admin: { components: aiHelp('lede', 'summary'), description: 'Shown on the homepage card.' } },
    { name: 'body', label: 'Article', type: 'textarea', admin: { components: aiHelp('text', 'body'), description: 'Leave a blank line between paragraphs.', rows: 14 } },
    { name: 'author', label: 'Written by', type: 'text' },
    { name: 'date', label: 'Date', type: 'date', required: true, defaultValue: () => new Date().toISOString(), admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } } },
    { name: 'image', label: 'Photo', type: 'upload', relationTo: 'media', admin: { position: 'sidebar' } },
    sampleField,
  ],
}
