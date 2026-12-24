import { pinnedPackage } from '../lib/packageView'
import { asChurch, CHURCHES, type Church } from './churches'

/**
 * A real church's site (KIT_PACKAGE set in Vercel) is always one church, whatever design staff pick.
 * Until the setup questionnaire stores these answers in the back office, KIT_CHURCH names which
 * saved set to use (empty = Cedar Hill).
 *
 * No server-only imports here, so payload.config.ts and background jobs can use it.
 */
export const pinnedChurch = (): Church | null => (pinnedPackage() ? CHURCHES[asChurch(process.env.KIT_CHURCH) ?? 'cedar'] : null)

/** The church when there is no visitor to go by (emails sent by the nightly and weekly jobs, the database starter). */
export const siteChurch = (): Church => pinnedChurch() ?? CHURCHES.cedar

/** The name emails are sent under. */
export const mailName = () => process.env.EMAIL_FROM_NAME || siteChurch().name
