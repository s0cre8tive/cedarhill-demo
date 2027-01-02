import React from 'react'
import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/site'
import { currentChurch } from '@/churches/current'
import { boardItems, prayerBoardOn, SAMPLE_BOARD } from '@/lib/prayerBoard'
import { FormShell } from '../FormShell'
import { getT } from '@/lib/langServer'
import { PrayerBoard } from './PrayerBoard'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Prayer board' }

/** Requests people chose to share, with a count of people who prayed. */
export default async function PrayerBoardPage() {
  if (!(await prayerBoardOn())) redirect('/prayer')
  const [payload, church] = await Promise.all([getPayloadClient(), currentChurch()])
  const real = await boardItems(payload)
  const t = await getT()
  // The demo shows made-up examples until someone shares a real one. A church's own board starts empty.
  const items = real.length || church.fromSetup ? real : SAMPLE_BOARD
  return (
    <FormShell
      decor="glow"
      kicker="Prayer board"
      title={<>{t('Pray with us')}</>}
      lede="These are requests people chose to share. Read one, pray, and press the button so they know someone did."
      aside={
        <>
          <div className="info dark">
            <h3>{t('Need prayer?')}</h3>
            <p>{t('Share a request with our team. You choose whether it goes on this board or stays private.')}</p>
            <p>
              <a className="btn btn--violet" href="/prayer">
                {t('Share a request')}
              </a>
            </p>
          </div>
          <div className="info">
            <h3>{t('How the board works')}</h3>
            <p>{t('Only requests that people asked to share are here, by first name or as Anonymous. Our team reads each one first. Private requests never appear.')}</p>
          </div>
        </>
      }
    >
      <PrayerBoard items={items} />
    </FormShell>
  )
}
