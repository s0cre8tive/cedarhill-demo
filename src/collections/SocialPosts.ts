import type { CollectionConfig } from 'payload'
import { isLoggedIn, isStaff, roleOf } from '../access'
import { logCollection } from '../lib/changeLog'
import { handToService, posterReady, takeBack, type PlannedPost } from '../lib/socialPoster'

/**
 * The social post planner (Marketing): what the church plans to post, where and when, with office approval.
 * With a posting service connected (lib/socialPoster.ts), an approved post goes out by itself at its time on
 * Facebook and Instagram. Without one, staff copy the caption, post it, and mark it posted.
 */
const LOG = logCollection({ area: 'Social posts', slug: 'social-posts', title: (d) => String(d.caption ?? '').slice(0, 60) })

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
      async ({ data, req, operation, originalDoc }) => {
        const u = req.user as unknown as { name?: string } | null
        if (operation === 'create') data.writtenBy = data.writtenBy || u?.name
        const was = originalDoc?.status as string | undefined
        // A ministry leader's post waits for the office. A leader may still mark an approved post as posted.
        if (roleOf(req) === 'leader') {
          const posting = (was === 'approved' || was === 'scheduled' || was === 'posted') && data.status === 'posted'
          if (!posting) data.status = (was === 'approved' || was === 'scheduled') && data.caption === originalDoc?.caption ? was : 'pending'
        }
        // With a posting service connected, an approved post is handed to it and goes out by itself at its time.
        if (!posterReady()) return data
        const next = { ...(originalDoc ?? {}), ...data } as PlannedPost & { status?: string; serviceId?: string | null }
        const changed = operation === 'update' && (['caption', 'date', 'kind', 'image', 'images', 'video', 'onFacebook', 'onInstagram'] as const).some((k) => k in data && JSON.stringify((data as Record<string, unknown>)[k]) !== JSON.stringify((originalDoc as Record<string, unknown> | undefined)?.[k]))
        const held = originalDoc?.serviceId as string | undefined
        const wants = next.status === 'approved' || next.status === 'scheduled'
        // Anything already handed over is taken back first when the post changed or is no longer approved.
        if (held && (changed || !wants) && next.status !== 'posted') {
          await takeBack(req.payload, held)
          data.serviceId = null
          if (!wants) data.serviceNote = null
        }
        if (wants && (!held || changed) && (next.status === 'approved' || changed)) {
          const r = await handToService(req.payload, { ...next, id: originalDoc?.id })
          data.serviceNote = r.note
          if (r.ok) {
            data.serviceId = r.id
            data.status = 'scheduled'
          } else data.status = 'approved'
        }
        return data
      },
    ],
    ...LOG,
    afterDelete: [
      ...(LOG.afterDelete ?? []),
      async ({ doc, req }) => {
        const held = (doc as { serviceId?: string | null; status?: string } | null)?.serviceId
        if (held && posterReady() && (doc as { status?: string }).status === 'scheduled') await takeBack(req.payload, held)
      },
    ],
  },
  fields: [
    { name: 'caption', label: 'What the post says', type: 'textarea', required: true, maxLength: 2200, admin: { description: 'Write it the way it should appear. You will copy this when it is time to post.' } },
    {
      name: 'kind',
      label: 'What kind of post?',
      type: 'select',
      defaultValue: 'post',
      required: true,
      options: [
        { label: 'Post (words, with one photo if you like)', value: 'post' },
        { label: 'Carousel (2 to 10 photos people swipe through)', value: 'carousel' },
        { label: 'Reel (one short video)', value: 'reel' },
        { label: 'Story (one photo or video, gone after 24 hours)', value: 'story' },
      ],
      admin: { description: 'A story does not show the words above; put any words in the picture itself.' },
    },
    { name: 'image', label: 'Photo or graphic', type: 'upload', relationTo: 'media', admin: { condition: (d) => !d?.kind || d.kind === 'post' || d.kind === 'story', description: 'Optional for a post. A story needs a photo here or a video below.' } },
    { name: 'images', label: 'Photos for the carousel, in order', type: 'upload', relationTo: 'media', hasMany: true, maxRows: 10, admin: { condition: (d) => d?.kind === 'carousel', description: 'Two to ten photos.' } },
    { name: 'video', label: 'Video (MP4)', type: 'upload', relationTo: 'media', admin: { condition: (d) => d?.kind === 'reel' || d?.kind === 'story' } },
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
        { label: '🗓️ Scheduled to post by itself', value: 'scheduled' },
        { label: '✅ Posted', value: 'posted' },
      ],
      admin: { position: 'sidebar', description: 'Ministry leaders’ posts wait here until the office approves them.' },
    },
    { name: 'link', label: 'Link to the post, once it is up (optional)', type: 'text' },
    { name: 'serviceNote', label: 'Automatic posting', type: 'text', admin: { readOnly: true, description: 'What the posting service was asked to do with this post.', condition: (d) => Boolean(d?.serviceNote) } },
    { name: 'serviceId', type: 'text', admin: { hidden: true } },
    { name: 'writtenBy', label: 'Written by', type: 'text', admin: { position: 'sidebar', readOnly: true } },
  ],
}
