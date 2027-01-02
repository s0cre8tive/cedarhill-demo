import React from 'react'
import { redirect } from 'next/navigation'
import { getSiteInfo } from '@/lib/site'
import { currentChurch } from '@/churches/current'
import { FormShell } from '../FormShell'
import { getT } from '@/lib/langServer'
import { giveWay } from '@/lib/giving'
import { viewHas } from '@/lib/viewPackage'
import { GiveButton } from '@/components/GiveButton'
import { Field, Section } from '../fields'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Give' }

/**
 * Demo only: where a sample church's Give button goes. A real church's Give button opens its own giving
 * provider (Tithe.ly, Pushpay, Planning Center and the like), so on a real site this page steps aside.
 * Nothing is charged and no card or bank details are asked for.
 */
export default async function GivePage({ searchParams }: { searchParams: Promise<{ amount?: string; fund?: string }> }) {
  const [church, { info }, q] = await Promise.all([currentChurch(), getSiteInfo(), searchParams])
  if (church.fromSetup) {
    // Embark and Cathedral, with "Keep giving on our website" on: the church's own Give page.
    const way = info.givingProvider ? giveWay(info.givingProvider) : null
    if (!way) redirect(info.givingLink && info.givingLink !== '/give' ? info.givingLink : '/')
    const over = way.kind !== 'link'
    const t = await getT()
    return (
      <FormShell
        decor="glow"
        kicker="Give"
        title={<>{t('Give to {short}')}</>}
        lede="Thank you for giving. Every gift helps us serve our neighbors."
        aside={
          <div className="info dark">
            <h3>{t('Your gift is secure')}</h3>
            <p>
              {t('Giving is handled by {provider}, our giving provider.').replace('{provider}', way.name)} {over ? t('Its secure form opens right here, over this page.') : t('The button opens its secure page in a new tab.')} {t('We never see or store your card or bank details.')}
            </p>
          </div>
        }
      >
        <div className="info">
          <h3>{over ? t('Give without leaving this page') : t('Give through {provider}').replace('{provider}', way.name)}</h3>
          <p>{over ? t('Press the button and choose an amount. You can give once or set up a regular gift.') : t('Press the button, choose an amount, and you are done in a minute.')}</p>
          <p>
            <GiveButton way={way} label={t('Give now')} />
          </p>
        </div>
      </FormShell>
    )
  }
  const onSite = await viewHas('givingPage')
  const amount = /^\d{1,5}$/.test(q.amount ?? '') ? q.amount : ''
  return (
    <FormShell
      decor="glow"
      kicker="Give"
      title={<>Give to {church.short}</>}
      lede="Every gift helps us serve our neighbors. This is a sample giving page: nothing is charged, and no card or bank details are asked for."
      aside={
        <div className="info dark">
          <h3>On a real church’s site</h3>
          <p>The church pastes its giving link once and every Give button follows it. It works with Tithe.ly, Pushpay, Planning Center Giving, Givelify and any other provider.</p>
          <p>
            {onSite
              ? 'On Embark and Cathedral, a church can keep giving on its own website: Give buttons open a Give page like this one, and with Tithe.ly or Planning Center Giving the secure form opens right over it.'
              : 'On this package the Give button opens the church’s giving provider. Embark and Cathedral can keep giving on the church’s own website, on a page like this one.'}
          </p>
        </div>
      }
    >
      {amount ? (
        <div className="info">
          <h3>Thank you.</h3>
          <p>
            On a live site you would now be on the church’s giving provider to give ${amount}
            {q.fund ? ` to ${String(q.fund).slice(0, 40)}` : ''}. This sample stops here, and nothing was charged.
          </p>
          <p>
            <a href="/give">Start again</a> · <a href="/">Back to the home page</a>
          </p>
        </div>
      ) : (
        <form action="/give" method="get" aria-label="Sample giving form">
          <Section n="01" title="Your gift">
            <Field label="Amount" req>
              <select className="inp" name="amount" required defaultValue="50">
                {['25', '50', '100', '250', '500'].map((a) => (
                  <option key={a} value={a}>
                    ${a}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Give to">
              <select className="inp" name="fund" defaultValue="Tithes and offerings">
                {['Tithes and offerings', 'Missions', 'Building fund', 'Benevolence'].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
          </Section>
          <button className="btn btn--violet" type="submit">
            Continue
          </button>
          <p className="fine">Sample only. Giving on a real site happens on the church’s own secure giving provider.</p>
        </form>
      )}
    </FormShell>
  )
}
