import type { CollectionConfig } from 'payload'
import { aiHelp } from './aiHelp'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'

export const Faqs: CollectionConfig = {
  slug: 'faqs',
  // Earlier saves of each item are kept, so a change can be undone (the Versions tab).
  versions: { maxPerDoc: 15 },
  labels: { singular: 'Question', plural: 'Questions & answers' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'question',
    defaultColumns: ['question', 'order'],
    description: 'Questions people ask before a first visit. Shown on the homepage in the Growth and Social designs, and written so search engines and AI assistants can read them.',
    hidden: hiddenForLeaders,
  },
  defaultSort: 'order',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Questions', slug: 'faqs', title: (d) => String(d.question ?? '') }) },
  fields: [
    { name: 'question', label: 'Question', type: 'text', required: true, admin: { placeholder: 'e.g. What should I wear?' } },
    { name: 'answer', label: 'Answer', type: 'textarea', required: true, admin: { components: aiHelp('answer', 'answer'), description: 'Two or three plain sentences.' } },
    { name: 'order', label: 'Order on the page', type: 'number', defaultValue: 1, admin: { position: 'sidebar', description: '1 shows first.' } },
    sampleField,
  ],
}
