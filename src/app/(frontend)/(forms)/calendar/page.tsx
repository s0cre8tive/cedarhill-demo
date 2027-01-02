import React from 'react'
import { redirect } from 'next/navigation'
import { planningCenter } from '@/lib/planningCenter'
import { FormShell } from '../FormShell'
import { getT } from '@/lib/langServer'
import { PcAside, PcButton, PcCard } from '../PlanningCenter'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Calendar' }

/** The church's public events, from Planning Center Calendar. */
export default async function CalendarPage() {
  const pc = await planningCenter()
  if (!pc) redirect('/')
  const t = await getT()
  const opens = t('opens the church’s Planning Center page')
  return (
    <FormShell decor="arc" kicker="Calendar" title={<>{t('What’s coming up')}</>} lede="Everything happening at church in the weeks ahead." aside={<PcAside current="/calendar" sample={pc.sample} t={t} />}>
      <div className="pc-list">
        {pc.events.map((e) => (
          <PcCard key={e.id} top={e.day} title={e.name} lines={[e.time, e.place]} about={e.about} action={e.signup ? <a className="btn btn--violet" href={e.link || '/signups'}>{t('Sign up')}</a> : undefined} />
        ))}
      </div>
    </FormShell>
  )
}
