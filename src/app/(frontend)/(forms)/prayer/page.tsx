import React from 'react'
import { getT } from '@/lib/langServer'
import { getSiteInfo } from '@/lib/site'
import { FormShell, OtherSteps } from '../FormShell'
import { FormClient } from '../FormClient'
import { Chips, Field, Section } from '../fields'
import { PrayerAbout } from './PrayerFields'
import { prayerBoardOn } from '@/lib/prayerBoard'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Prayer request' }

export default async function PrayerPage() {
  const t = await getT()
  const { info } = await getSiteInfo()
  const boardOn = await prayerBoardOn()
  const bible = info.services.find((s) => /group|bible|wednesday/i.test(s.name))
  return (
    <FormShell
      decor="glow"
      kicker={t('Prayer Request')}
      title={
        <>
          {t('You don’t have to')}
          <br />
          {t('carry it')}{' '}<em>{t('alone.')}</em>
        </>
      }
      lede={t('Whether you need prayer for strength, healing, direction, or peace, we are here for you. Share as much or as little as you’d like — our prayer team will lift you up.')}
      aside={
        <>
          <div className="info dark">
            <p className="v">“Casting all your care upon him; for he careth for you.”</p>
            <small>1 Peter 5:7 (KJV)</small>
          </div>
          <div className="info">
            <h3>{t('Pray with us')}</h3>
            <p>
              {bible ? t('Join us {days} at {time} for groups and prayer, or call {phone}.').replace('{days}', bible.day ? t(bible.day + 's') : '').replace('{time}', bible.time.replace(':00', '')).replace('{phone}', info.phone) : `${t('Call us at')} ${info.phone}.`}
            </p>
          </div>
          <OtherSteps current="/prayer" />
        </>
      }
    >
      <FormClient
        type="prayer"
        label={t('Prayer request form')}
        submitLabel="Send My Request"
        fine="Prayer requests are handled with care and kept confidential."
        successTitle="We’re praying with you."
        successText="Your request has been received and our team will lift it up in prayer. You are seen, you are loved, and you are not alone."
      >
        <Section n="01" title={t('What can we pray for?')}>
          <Chips
            name="category"
            type="checkbox"
            options={[
              ['Healing', 'Healing'],
              ['Strength', 'Strength'],
              ['Family', 'Family'],
              ['Direction', 'Direction'],
              ['Peace', 'Peace'],
              ['Finances', 'Finances'],
              ['Work', 'Work'],
              ['Salvation of a loved one', 'Salvation of a loved one'],
              ['Thanksgiving & praise', 'Thanksgiving & praise'],
            ]}
          />
          <Field label={t('Your prayer request')} req>
            <textarea className="inp" name="request" required placeholder={t('Share what’s on your heart…')} style={{ minHeight: 180 }} />
          </Field>
        </Section>
        <Section n="02" title={t('About you')}>
          <PrayerAbout />
          {boardOn && (
            <>
              <Chips legend={t('Your request is private. Would you like to share it openly?')} name="share" options={[['private', 'Keep it private'], ['board', 'Share it on the prayer board']]} defaultValue="private" />
              <p className="fine">
                {t('The prayer board is a page on our website where others can read your request and pray. It shows your first name only, or Anonymous, and only after our team has read it.')}{' '}
                <a href="/prayer-board">{t('See the prayer board')}</a>
              </p>
            </>
          )}
          <Chips
            legend={t('Who may see this request?')}
            name="visibility"
            options={[['pastors', 'Pastors only'], ['team', 'Pastors & prayer team']]}
            defaultValue="pastors"
          />
        </Section>
      </FormClient>
    </FormShell>
  )
}
