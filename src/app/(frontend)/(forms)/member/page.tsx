import React from 'react'
import { getT } from '@/lib/langServer'
import { getSiteInfo } from '@/lib/site'
import { FormShell, OtherSteps } from '../FormShell'
import { FormClient } from '../FormClient'
import { Chips, Consent, Field, NameEmail, Section } from '../fields'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Become a member' }

export default async function MemberPage() {
  const t = await getT()
  const { info } = await getSiteInfo()
  const sunday = info.services[0]
  return (
    <FormShell
      decor="arc"
      kicker={t('Become a Member')}
      title={
        <>
          {t('Find your place')}
          <br />
          {t('in the')}{' '}<em>{t('family.')}</em>
        </>
      }
      lede={t('Fill out this simple form and one of our ministry leaders will reach out to welcome you, answer your questions, and help you take your next step in community.')}
      aside={
        <>
          <div className="info dark">
            <h3>{t('What happens next')}</h3>
            <ol className="steps">
              <li>
                <b>{t('A leader reaches out')}</b>{' '}{t('to welcome you and answer your questions.')}
              </li>
              <li>
                <b>{t('Meet the pastors')}</b>{' '}{t('and learn the heart and vision of {short}.')}
              </li>
              <li>
                <b>{t('Find your fit')}</b>{' '}{t('— connect with a ministry where you can grow and serve.')}
              </li>
            </ol>
          </div>
          <div className="info">
            <h3>{t('Questions?')}</h3>
            <p>
              {t('Call us at')}{' '}{info.phone}
              {sunday ? ' ' + t('or talk with a greeter after {service} at {time}.').replace('{service}', t(sunday.name)).replace('{time}', sunday.time.replace(':00', '')) : '.'}
            </p>
          </div>
          <OtherSteps current="/member" />
        </>
      }
    >
      <FormClient
        type="member"
        label={t('Membership form')}
        submitLabel="Become a Member"
        fine="Fields marked * are required. Your information stays with {short} leadership."
        successTitle="Welcome home, {name}."
        successText="We’re so glad you’re joining the {short} family. A ministry leader will reach out within the week to welcome you and walk you through your next steps."
      >
        <Section n="01" title={t('Your information')}>
          <NameEmail phoneRequired />
          <Field label={t('Street address')}>
            <input className="inp" type="text" name="address" autoComplete="street-address" />
          </Field>
          <div className="row3">
            <Field label={t('City')}>
              <input className="inp" type="text" name="city" autoComplete="address-level2" />
            </Field>
            <Field label={t('State')}>
              <input className="inp" type="text" name="state" autoComplete="address-level1" defaultValue="MD" />
            </Field>
            <Field label={t('ZIP')}>
              <input className="inp" type="text" name="zip" inputMode="numeric" autoComplete="postal-code" />
            </Field>
          </div>
          <Field label={t('Birthday')} hint={t('month & day — so we can celebrate you')}>
            <input className="inp" type="text" name="birthday" placeholder={t('e.g. March 14')} />
          </Field>
        </Section>
        <Section n="02" title={t('Your journey')}>
          <Field label={t('How long have you been attending {short}?')}>
            <select className="inp" name="attending" defaultValue="">
              <option value="">{t('Select one')}</option>
              {['This is my first time', 'Less than 6 months', '6 months – 1 year', 'More than a year', 'I watch online'].map((o) => (
                <option key={o} value={o}>
                    {t(o)}
                  </option>
              ))}
            </select>
          </Field>
          <Chips
            legend={t('Have you accepted Jesus Christ as your Lord and Savior?')}
            name="saved"
            options={[['Yes', 'Yes'], ['Not yet', 'Not yet'], ['Would like to talk with someone', 'I’d like to talk with someone']]}
          />
          <Chips legend={t('Have you been baptized?')} name="baptized" options={[['Yes', 'Yes'], ['No', 'No'], ['Interested', 'I’m interested']]} />
          <Chips
            legend={t('I’m joining by')}
            name="join_type"
            options={[
              ['Profession of faith', 'Profession of faith'],
              ['Transfer from another church', 'Transfer from another church'],
              ['Returning member', 'Returning member'],
            ]}
          />
        </Section>
        <Section n="03" title={t('Where you’d love to serve')}>
          <Chips
            name="serve"
            type="checkbox"
            options={[
              ['Neighbors Outreach', 'Neighbors Outreach'],
              ['Hospitality & greeting', 'Hospitality & greeting'],
              ['Media & tech', 'Media & tech'],
              ['Worship & music', 'Worship & music'],
              ['Youth mentoring', 'Youth mentoring'],
              ['Tutoring & education', 'Tutoring & education'],
              ['Prayer team', 'Prayer team'],
              ['Cedar Kids', 'Cedar Kids'],
            ]}
          />
          <Field label={t('Family members joining with you')} hint={t('optional — names & ages of children')}>
            <textarea className="inp" name="family" />
          </Field>
        </Section>
        <Consent name="covenant">
          {t('I would like to become a member of {church} and agree to be contacted by a ministry leader.')}
        </Consent>
      </FormClient>
    </FormShell>
  )
}
