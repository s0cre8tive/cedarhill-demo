import type { CollectionConfig } from 'payload'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'

export const Stories: CollectionConfig = {
  slug: 'stories',
  // Earlier saves of each item are kept, so a change can be undone (the Versions tab).
  versions: { maxPerDoc: 15 },
  labels: { singular: 'Story', plural: 'Stories' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'name',
    defaultColumns: ['name', 'detail', 'order'],
    description: 'Short quotes from people in the church. Shown under "Stories from the family" in the Growth and Social designs. Ask permission before posting a quote.',
    hidden: hiddenForLeaders,
  },
  defaultSort: 'order',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Stories', slug: 'stories', title: (d) => String(d.name ?? '') }) },
  fields: [
    { name: 'quote', label: 'What they said', type: 'textarea', required: true, admin: { description: 'One or two sentences, in their words.' } },
    { name: 'name', label: 'Name', type: 'text', required: true, admin: { placeholder: 'e.g. Danielle' } },
    { name: 'detail', label: 'A few words about them', type: 'text', admin: { placeholder: 'e.g. member since 2024' } },
    { name: 'order', label: 'Order on the page', type: 'number', defaultValue: 1, admin: { position: 'sidebar', description: '1 shows first.' } },
    sampleField,
  ],
}
