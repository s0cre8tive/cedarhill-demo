import type { CollectionConfig } from 'payload'
import { isStaff } from '../access'

/**
 * How many times the writing helper ("Help me write") was used each month. One row per month.
 * The helper stops at the plan's monthly number so its cost stays covered by the plan (lib/aiWriter.ts).
 */
export const AiUsage: CollectionConfig = {
  slug: 'ai-usage',
  labels: { singular: 'Writing helper month', plural: 'Writing helper use' },
  admin: { hidden: true, hideAPIURL: true, useAsTitle: 'month' },
  // Only the helper itself writes here.
  access: { read: isStaff, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'month', type: 'text', required: true, index: true, admin: { readOnly: true, description: 'Year and month, like 2026-12.' } },
    { name: 'count', type: 'number', required: true, defaultValue: 0, admin: { readOnly: true } },
  ],
}
