import React from 'react'
import { redirect } from 'next/navigation'
import { planningCenter } from '@/lib/planningCenter'
import { FormShell } from '../FormShell'
import { PcAside, PcButton, PcCard } from '../PlanningCenter'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Calendar' }

/** The church's public events, from Planning Center Calendar. */
export default async function CalendarPage() {
  const pc = await planningCenter()
  if (!pc) redirect('/')
  return (
    <FormShell decor="arc" kicker="Calendar" title={<>What’s coming up</>} lede="Everything happening at church in the weeks ahead." aside={<PcAside current="/calendar" sample={pc.sample} />}>
      <div className="pc-list">
        {pc.events.map((e) => (
          <PcCard key={e.id} top={e.day} title={e.name} lines={[e.time, e.place]} about={e.about} action={e.signup ? <a className="btn btn--violet" href={e.link || '/signups'}>Sign up</a> : undefined} />
        ))}
      </div>
    </FormShell>
  )
}
