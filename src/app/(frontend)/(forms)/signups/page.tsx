import React from 'react'
import { redirect } from 'next/navigation'
import { planningCenter } from '@/lib/planningCenter'
import { FormShell } from '../FormShell'
import { getT } from '@/lib/langServer'
import { PcAside, PcButton, PcCard } from '../PlanningCenter'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sign-ups' }

/** What people can sign up for right now, from Planning Center Registrations. */
export default async function SignupsPage() {
  const pc = await planningCenter()
  if (!pc) redirect('/')
  const t = await getT()
  const opens = t('opens the church’s Planning Center page')
  return (
    <FormShell decor="glow" kicker="Sign-ups" title={<>{t('Save your spot')}</>} lede="Everything you can sign up for right now." aside={<PcAside current="/signups" sample={pc.sample} t={t} />}>
      <div className="pc-list">
        {pc.signups.map((s) => (
          <PcCard key={s.id} top={s.when} title={s.name} lines={[s.cost, s.closes ? t('Sign up by {day}').replace('{day}', s.closes) : undefined]} about={s.about} action={<PcButton link={s.link} label={t('Sign up')} note={opens} />} />
        ))}
      </div>
    </FormShell>
  )
}
