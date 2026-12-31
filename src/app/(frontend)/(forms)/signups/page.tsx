import React from 'react'
import { redirect } from 'next/navigation'
import { planningCenter } from '@/lib/planningCenter'
import { FormShell } from '../FormShell'
import { PcAside, PcButton, PcCard } from '../PlanningCenter'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sign-ups' }

/** What people can sign up for right now, from Planning Center Registrations. */
export default async function SignupsPage() {
  const pc = await planningCenter()
  if (!pc) redirect('/')
  return (
    <FormShell decor="glow" kicker="Sign-ups" title={<>Save your spot</>} lede="Everything you can sign up for right now." aside={<PcAside current="/signups" sample={pc.sample} />}>
      <div className="pc-list">
        {pc.signups.map((s) => (
          <PcCard key={s.id} top={s.when} title={s.name} lines={[s.cost, s.closes ? `Sign up by ${s.closes}` : undefined]} about={s.about} action={<PcButton link={s.link} label="Sign up" />} />
        ))}
      </div>
    </FormShell>
  )
}
