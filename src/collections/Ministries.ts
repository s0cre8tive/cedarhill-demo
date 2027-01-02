import type { CollectionConfig } from 'payload'
import { aiHelp } from './aiHelp'
import { anyone, isStaff, isStaffField, staffOrOwnMinistry, hiddenForVolunteers } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'

export const Ministries: CollectionConfig = {
  slug: 'ministries',
  // Earlier saves of each item are kept, so a change can be undone (the Versions tab).
  versions: { maxPerDoc: 15 },
  labels: { singular: 'Ministry', plural: 'Ministries' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'name',
    defaultColumns: ['name', 'meets', 'leaderName', 'order'],
    hidden: hiddenForVolunteers,
    description: 'The ministries shown in "Find your people" on the homepage.',
  },
  defaultSort: 'order',
  access: {
    read: anyone,
    create: isStaff,
    // Ministry leaders can update their own ministry's details.
    update: staffOrOwnMinistry('id'),
    delete: isStaff,
  },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Ministries', slug: 'ministries', title: (d) => String(d.name ?? '') }) },
  fields: [
    { name: 'name', label: 'Ministry name', type: 'text', required: true, access: { update: isStaffField } },
    { name: 'tagline', label: 'One-line description', type: 'text', admin: { components: aiHelp('tagline', 'tagline'), placeholder: 'e.g. Ages 11–18 · real talk, real faith' } },
    { name: 'meets', label: 'When it meets', type: 'text', admin: { placeholder: 'e.g. Wednesdays · 7:00 PM' } },
    { name: 'about', label: 'A few sentences about it', type: 'textarea', admin: { components: aiHelp('text', 'about') } },
    { name: 'photo', label: 'Photo', type: 'upload', relationTo: 'media' },
    { name: 'leaderName', label: 'Who leads it', type: 'text' },
    {
      type: 'collapsible',
      label: 'For people who say they are interested',
      admin: { initCollapsed: false, description: 'When someone presses “I’m interested”, they get an email with these details and buttons to add the next meeting to their Google or Apple calendar. A person from your team still follows up.' },
      fields: [
        { name: 'requirements', label: 'What to know before joining', type: 'textarea', maxLength: 1200, admin: { rows: 4, placeholder: 'e.g. Open to anyone 18 and over. A background check is needed to serve with children. Rehearsals are weekly.' } },
        {
          type: 'row',
          fields: [
            { name: 'nextMeeting', label: 'Next meeting: day', type: 'date', admin: { width: '34%', date: { pickerAppearance: 'dayOnly', displayFormat: 'EEE, MMM d' } } },
            { name: 'nextMeetingTime', label: 'Time', type: 'text', maxLength: 40, admin: { width: '33%', placeholder: '7:00 PM' } },
            { name: 'nextMeetingPlace', label: 'Where', type: 'text', maxLength: 120, admin: { width: '33%', placeholder: 'Room 204' } },
          ],
        },
      ],
    },
    {
      name: 'order',
      label: 'Order on the page',
      type: 'number',
      defaultValue: 1,
      admin: { position: 'sidebar', description: '1 shows first.' },
      access: { update: isStaffField },
    },
    sampleField,
  ],
}
