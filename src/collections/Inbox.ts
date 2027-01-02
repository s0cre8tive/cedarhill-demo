import { welcomeCanSend, welcomeOnArrival } from '../lib/welcome'
import type { Access, CollectionConfig, Where } from 'payload'
import { isAdmin, isStaff, hiddenForLeaders } from '../access'
import { linkResponseToPerson } from '../lib/crm'
import { addToEmailList } from '../lib/emailList'
import { logChange } from '../lib/changeLog'

export const FORM_TYPES = [
  { label: 'Plan a Visit', value: 'visit' },
  { label: 'New Member', value: 'member' },
  { label: 'Salvation', value: 'salvation' },
  { label: 'Prayer Request', value: 'prayer' },
  { label: 'Stay Connected (email sign-up)', value: 'connect' },
  { label: 'Connect Card', value: 'card' },
  { label: 'Ministry or Kids Sign-Up', value: 'interest' },
] as const

/** Editors see everything except prayer requests marked "Pastors only". */
const readInbox: Access = ({ req }) => {
  const user = req.user as { role?: string } | null
  if (!user) return false
  if (user.role === 'admin') return true
  if (user.role !== 'editor') return false
  const where: Where = {
    or: [{ formType: { not_equals: 'prayer' } }, { visibility: { not_equals: 'pastors' } }],
  }
  return where
}

export const Inbox: CollectionConfig = {
  slug: 'inbox',
  labels: { singular: 'Form Response', plural: 'Inbox' },
  admin: {
    hideAPIURL: true,
    group: 'People',
    useAsTitle: 'name',
    defaultColumns: ['name', 'formType', 'status', 'createdAt'],
    description:
      'Everything people send from the website lands here, except prayer requests, which have their own screen. Mark each one as you follow up.',
    listSearchableFields: ['name', 'email', 'phone'],
    hidden: hiddenForLeaders,
    // Prayer requests have a screen of their own (People and follow-up > Prayer requests).
    baseFilter: () => ({ formType: { not_equals: 'prayer' } }),
  },
  defaultSort: '-createdAt',
  access: {
    read: readInbox,
    // Responses only come in from the website forms.
    create: () => false,
    update: isStaff,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [
      // New guests from the website go straight into People with a follow-up.
      async ({ doc, operation, req, context }) => {
        if (operation !== 'create' || context?.noCrm) return doc
        // Saving related records with `context: { skipLog }` changes req.context for the rest of
        // this request, so remember the original setting and put it back for our own log entries.
        const skipLog = req.context?.skipLog
        try {
          await linkResponseToPerson(req, doc)
        } catch (err) {
          req.payload.logger.error({ err, msg: 'Could not add this response to People' })
        }
        req.context.skipLog = skipLog
        // Email sign-ups also go to the church's email service (Kit or Mailchimp), if one is connected.
        if (doc.formType === 'connect' && doc.email) {
          const [firstName, ...rest] = String(doc.name ?? '').split(/\s+/)
          const result = await addToEmailList({ email: doc.email, firstName, lastName: rest.join(' ') })
          if (result) {
            if (!result.ok) req.payload.logger.error({ msg: 'Email list sync failed', error: result.error })
            await logChange(req, {
              area: 'Email list',
              source: 'system',
              status: result.ok ? 'live' : 'blocked',
              summary: result.ok
                ? `${doc.name || doc.email} added to the ${result.service} email list`
                : `${doc.name || doc.email} couldn’t be added to ${result.service}. Check the API key in Vercel.`,
              href: `/admin/collections/inbox/${doc.id}`,
            })
          }
        }
        return doc
      },
      // The first welcome email, when the church has switched the series on.
      async ({ doc, operation, req, context }) => {
        if (operation !== 'create' || context?.noCrm) return doc
        try {
          await welcomeOnArrival(req.payload, doc)
        } catch (err) {
          req.payload.logger.error({ err, msg: 'Could not send the first welcome email' })
        }
        return doc
      },
      async ({ doc, operation, req }) => {
        // Optional: email a notification when something new comes in.
        if (operation !== 'create') return doc
        // The address the church gave at setup (Brand & Church Details), or the one set by Kingdom Kit.
        const brand = await req.payload.findGlobal({ slug: 'brand', depth: 0 }).catch(() => null)
        const to = (brand as { notifyEmail?: string | null } | null)?.notifyEmail || process.env.NOTIFY_EMAIL
        if (!to) return doc
        try {
          const type = FORM_TYPES.find((t) => t.value === doc.formType)?.label ?? 'Form'
          await req.payload.sendEmail({
            to,
            subject: `New ${type}: ${doc.name}`,
            text: `${doc.summary}\n\nOpen the inbox: ${process.env.NEXT_PUBLIC_SERVER_URL ?? ''}/admin/collections/inbox/${doc.id}`,
          })
        } catch (err) {
          req.payload.logger.error({ err, msg: 'Could not send inbox notification' })
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          label: 'Follow-up status',
          type: 'select',
          required: true,
          defaultValue: 'new',
          options: [
            { label: '🟣 New', value: 'new' },
            { label: '🟡 Following up', value: 'following-up' },
            { label: '✅ Done', value: 'done' },
          ],
          admin: { width: '50%', isClearable: false },
        },
        {
          name: 'formType',
          label: 'Form',
          type: 'select',
          required: true,
          options: FORM_TYPES.map((t) => ({ label: t.label, value: t.value })),
          admin: { readOnly: true, width: '50%' },
        },
      ],
    },
    {
      name: 'person',
      label: 'Person in People',
      type: 'relationship',
      relationTo: 'people',
      admin: { position: 'sidebar', description: 'Added automatically for every form except prayer requests.' },
    },
    {
      name: 'staffNotes',
      label: 'Notes for the team',
      type: 'textarea',
      admin: { description: 'Who reached out, when, and anything to remember.' },
    },
    {
      type: 'collapsible',
      label: 'What they sent',
      admin: { initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', label: 'Name', type: 'text', admin: { readOnly: true, width: '34%' } },
            { name: 'email', label: 'Email', type: 'text', admin: { readOnly: true, width: '33%' } },
            { name: 'phone', label: 'Phone', type: 'text', admin: { readOnly: true, width: '33%' } },
          ],
        },
        { name: 'summary', label: 'Their answers', type: 'textarea', admin: { readOnly: true, rows: 7 } },
        // Structured answers the system uses (connect card choices). Not shown to staff.
        { name: 'meta', type: 'json', admin: { hidden: true } },
        {
          name: 'visibility',
          label: 'Who may see this',
          type: 'select',
          defaultValue: 'team',
          options: [
            { label: 'Pastors only', value: 'pastors' },
            { label: 'Whole team', value: 'team' },
          ],
          admin: { readOnly: true },
        },
      ],
    },
    {
      name: 'arrivedAt',
      label: 'Arrived',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'EEE, MMM d, h:mm a' },
        condition: (data) => String(data?.formType) === 'visit' && Boolean(data?.arrivedAt),
        description: 'Filled in when the welcome team scans this guest’s welcome desk code.',
      },
    },
    {
      type: 'collapsible',
      label: 'Prayer board',
      admin: {
        initCollapsed: false,
        condition: (data) => String(data?.formType) === 'prayer' && Boolean(data?.board),
        description: 'This person asked to share their request on the prayer board. It shows there only after you tick the box below. Read it first, and take out anything that should stay private.',
      },
      fields: [
        { name: 'board', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
        { name: 'boardOk', label: 'Show this on the prayer board', type: 'checkbox', defaultValue: false },
        {
          type: 'row',
          fields: [
            { name: 'boardName', label: 'Name shown', type: 'text', maxLength: 40, admin: { width: '34%', description: 'First name only, or Anonymous.' } },
            { name: 'prayed', label: 'People who prayed', type: 'number', defaultValue: 0, min: 0, admin: { width: '33%', readOnly: true } },
          ],
        },
        { name: 'boardText', label: 'Words shown on the board', type: 'textarea', maxLength: 600, admin: { rows: 5, description: 'Starts as what they wrote. You can shorten it.' } },
      ],
    },
    {
      type: 'row',
      admin: { condition: (data) => ['visit', 'card', 'connect'].includes(String(data?.formType)) },
      fields: [
        { name: 'welcomeStep', label: 'Welcome emails sent', type: 'number', defaultValue: 0, admin: { readOnly: true, width: '40%', description: welcomeCanSend() ? undefined : 'Stays at 0 on this shared demo, which never sends email. On your own church site it counts up.' } },
        { name: 'welcomeStop', label: 'Stop welcome emails to this person', type: 'checkbox', defaultValue: false, admin: { width: '60%' } },
      ],
    },
  ],
}
