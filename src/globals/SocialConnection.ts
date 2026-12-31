import type { GlobalConfig } from 'payload'

/**
 * Where this church's link to the posting service is kept: the key of its profile there. It is a secret, so it
 * is never shown in the back office and never sent to a browser; only the server reads it (lib/socialPoster.ts).
 */
export const SocialConnection: GlobalConfig = {
  slug: 'social-connection',
  access: { read: () => false, update: () => false },
  admin: { hidden: true },
  fields: [
    { name: 'profileKey', type: 'text' },
    { name: 'title', type: 'text' },
  ],
}
