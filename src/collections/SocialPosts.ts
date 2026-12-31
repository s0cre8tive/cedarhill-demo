import type { CollectionConfig } from 'payload'
import { isLoggedIn, isStaff, roleOf } from '../access'
import { logCollection } from '../lib/changeLog'

/**
 * The social post planner (Marketing): what the church plans to post, where and when, with office approval.
 * Kingdom Kit does not post to Facebook or Instagram itself yet: staff copy the caption, post it, and mark it posted.
 * A posting service can be plugged in behind this list later without changing how staff plan.
 */
export const SocialPosts: CollectionConfig = {
  slug: 'social-posts',
  labels: { singular: 'Social post', plural: 'Social posts' },
  admin: {
    hideAPIURL: true,
    group: 'Marketing',
    useAsTitle: 'caption',
    defaultColumns: ['caption', 'date', 'status'],
    description: 'Plan what you will post, where and when. Posts written by ministry leaders wait for the office to approve them.',
  },
  defaultSort: 'date',
  // Planning is for the team only; nothing here shows on the website.
  access: { read: isLoggedIn, create: isLoggedIn, update: isLoggedIn, delete: isStaff },
  hooks: {
    beforeChange: [
      ({ data, req, operation, originalDoc }) => {
        const u = req.user as unknown as { name?: string } | null
        if (operation === 'create') data.writtenBy = data.writtenBy || u?.name
        // A ministry leader's post waits for the office. A leader may still mark an approved post as posted.
        if (roleOf(req) === 'leader') {
          const was = originalDoc?.status
          const posting = (was === 'approved' || was === 'posted') && data.status === 'posted'
          if (!posting) data.status = was === 'approved' && data.caption === originalDoc?.caption ? 'approved' : 'pending'
        }
        return data
      },
    ],
    ...logCollection({ area: 'Social posts', slug: 'social-posts', title: (d) => String(d.caption ?? '').slice(0, 60) }),
  },
  fields: [
    { name: 'caption', label: 'What the post says', type: 'textarea', required: true, maxLength: 2200, admin: { description: 'Write it the way it should appear. You will copy this when it is time to post.' } },
    { name: 'image', label: 'Photo or graphic (optional)', type: 'upload', relationTo: 'media' },
    { name: 'date', label: 'When to post it', type: 'date', required: true, defaultValue: () => new Date(Date.now() + 864e5).toISOString(), admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    {
      type: 'row',
      fields: [
        { name: 'onFacebook', label: 'Facebook', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
        { name: 'onInstagram', label: 'Instagram', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
        { name: 'onTikTok', label: 'TikTok', type: 'checkbox', defaultValue: false, admin: { width: '25%' } },
        { name: 'onYouTube', label: 'YouTube', type: 'checkbox', defaultValue: false, admin: { width: '25%' } },
      ],
    },
    {
      name: 'status',
      label: 'Where it stands',
      type: 'select',
      defaultValue: 'draft',
      required: true,
      options: [
        { label: '✏️ Draft', value: 'draft' },
        { label: '🟡 Waiting for approval', value: 'pending' },
        { label: '🟢 Approved, ready to post', value: 'approved' },
        { label: '✅ Posted', value: 'posted' },
      ],
      admin: { position: 'sidebar', description: 'Ministry leaders’ posts wait here until the office approves them.' },
    },
    { name: 'link', label: 'Link to the post, once it is up (optional)', type: 'text' },
    { name: 'writtenBy', label: 'Written by', type: 'text', admin: { position: 'sidebar', readOnly: true } },
  ],
}
