import React from 'react'
import { teamCommOn } from '../../lib/package'
import { currentChurch } from '../../churches/current'
import type { Church } from '../../churches/churches'
import { FONTS, fontHref } from '../../churches/fonts'
import { pinnedChurch } from '../../churches/pinned'

/**
 * In the demo the back office wears Kingdom Kit's own name, mark and colors, and each sample church
 * (Cedar Hill included) is simply the church being looked at. A real church's dashboard keeps that
 * church's own logo, colors and name.
 */
const KIT = { mark: '/kingdom-kit/mark.svg', colors: { main: '#5b3fd9', mainDeep: '#4a31c2', ink: '#16112b', accent: '#c2410c' } }
export const kitBrand = (church: Church) => !church.fromSetup && !pinnedChurch()
const markStyle = { display: 'block', objectFit: 'contain', background: '#fff', borderRadius: 8, padding: 3 } as const

/**
 * The church's own colors for the dashboard: buttons, links, headings and small labels.
 * Rendered with the logo and the corner icon, so it is on the sign-in screen and every dashboard page.
 */
const BrandColors = ({ church }: { church: Church }) => {
  const kit = kitBrand(church)
  const c = kit ? KIT.colors : church.colors
  // Fonts: the dashboard's own choice, or the website's (already folded together in church.dash).
  const fonts = kit ? {} : { head: church.dash?.head, body: church.dash?.body }
  const href = fontHref(fonts)
  const head = fonts.head && FONTS[fonts.head]?.css
  const body = fonts.body && FONTS[fonts.body]?.css
  const css = `:root{--ch-violet:${c.main};--ch-violet-2:${c.mainDeep};--ch-ink:${c.ink};--ch-coral:${c.accent}${head ? `;--ch-display:${head}` : ''}${body ? `;--font-body:${body}` : ''}}`
  return (
    <>
      {href && <link rel="stylesheet" href={href} />}
      <style style={{ display: 'none' }} dangerouslySetInnerHTML={{ __html: css }} />
    </>
  )
}

/** Login-screen logo */
export const Logo = async () => {
  const church = await currentChurch()
  if (kitBrand(church))
    return (
      <div className="ch-logo">
        <BrandColors church={church} />
        <img src={KIT.mark} alt="" width={72} height={72} style={{ ...markStyle, borderRadius: 16, padding: 8 }} />
        <div>
          <strong>Kingdom Kit</strong>
          <span>Back Office · demo church: {church.short}</span>
        </div>
      </div>
    )
  return (
    <div className={`ch-logo${church.logo.onLight ? ' ch-logo--full' : ''}`}>
      <BrandColors church={church} />
      {church.logo.onLight ? <img className="ch-logo__full" src={church.logo.onLight} alt={church.name} /> : <img src={church.logo.mark} alt="" width={72} height={72} />}
      <div>
        {!church.logo.onLight && <strong>{church.short}</strong>}
        <span>{church.dash?.name || 'Website Dashboard'}</span>
      </div>
    </div>
  )
}

/** Small icon in the top-left of the dashboard */
export const Icon = async () => {
  const church = await currentChurch()
  return (
    <>
      <BrandColors church={church} />
      {kitBrand(church) ? (
        <img src={KIT.mark} alt="Kingdom Kit" width={30} height={30} style={markStyle} />
      ) : (
        <img src={church.logo.mark} alt={church.short} width={30} height={30} style={{ display: 'block', objectFit: 'contain' }} />
      )}
    </>
  )
}

/** Pinned at the top of the side menu. Volunteers (Cathedral) only get the team links. */
export const PipelineLink = ({ user }: { user?: { role?: string } | null }) => {
  const volunteer = user?.role === 'volunteer'
  return (
    <div className="ch-navlinks">
      {!volunteer && (
        <a className="ch-navpipe" href="/admin/pipeline">
          <span aria-hidden="true">▦</span> Pipeline board
        </a>
      )}
      {teamCommOn() && (
        <>
          <a className={`ch-navpipe${volunteer ? '' : ' ch-navpipe--alt'}`} href="/admin/teams">
            <span aria-hidden="true">◎</span> Teams
          </a>
          <a className="ch-navpipe ch-navpipe--alt" href="/admin/notifications">
            <span aria-hidden="true">◔</span> My notifications
          </a>
        </>
      )}
      {(user?.role === 'admin' || user?.role === 'editor') && (
        <a className="ch-navpipe ch-navpipe--alt" href="/admin/wording">
          <span aria-hidden="true">✎</span> Website wording
        </a>
      )}
      {!volunteer && (
        <>
          <a className="ch-navpipe ch-navpipe--alt" href="/admin/check-in">
            <span aria-hidden="true">✓</span> Sunday check-in
          </a>
          <a className="ch-navpipe ch-navpipe--alt" href="/admin/connect-card">
            <span aria-hidden="true">▣</span> Connect card QR
          </a>
        </>
      )}
    </div>
  )
}

/** Extra links at the bottom of the side menu */
export const ViewSiteLink = () => (
  <div className="ch-navfoot">
    <a className="ch-viewsite" href="/" target="_blank" rel="noopener">
      View the website ↗
    </a>
    <span className="ch-powered">
      Powered by <b>Kingdom Kit</b>
    </span>
  </div>
)

/** Shown under the login form. On the demo it lists the two shareable logins. */
export const LoginHelp = () => {
  if (process.env.DEMO_RESET === 'off')
    return <p className="ch-loginhelp">Forgot your password or need access? Ask the church office.</p>
  return (
    <div className="ch-demo-logins">
      <p className="ch-demo-logins__title">Trying the demo? Sign in as {teamCommOn() ? 'any' : 'either'} of these.</p>
      <div className="ch-demo-logins__grid">
        <div>
          <strong>Tasha · Church office</strong>
          <span>Edits the website and approves posts</span>
          <code>office@cedarhill.demo</code>
        </div>
        <div>
          <strong>Marcus · Youth leader</strong>
          <span>Posts youth events for approval</span>
          <code>youth@cedarhill.demo</code>
        </div>
        {teamCommOn() && (
          <div>
            <strong>Priya · Kids volunteer</strong>
            <span>Sees only her teams and announcements</span>
            <code>volunteer@cedarhill.demo</code>
          </div>
        )}
      </div>
      <p className="ch-demo-logins__pw">
        Password for {teamCommOn() ? 'all three' : 'both'}: <code>CedarHill2026</code>
      </p>
      <p className="ch-demo-logins__fine">The demo resets itself every night, so feel free to change anything.</p>
    </div>
  )
}
