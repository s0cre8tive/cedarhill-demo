import React from 'react'
import { redirect } from 'next/navigation'
import { planningCenter } from '@/lib/planningCenter'
import { FormShell } from '../FormShell'
import { PcAside, PcButton, PcCard } from '../PlanningCenter'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Groups' }

/** The church's groups, from Planning Center Groups. */
export default async function GroupsPage() {
  const pc = await planningCenter()
  if (!pc) redirect('/')
  return (
    <FormShell decor="rays" kicker="Groups" title={<>Find your people</>} lede="Church is more than Sunday. Find a group that fits your week." aside={<PcAside current="/groups" sample={pc.sample} />}>
      <div className="pc-list">
        {pc.groups.map((g) => (
          <PcCard key={g.id} top={g.kind} title={g.name} lines={[g.meets, g.place]} about={g.about} action={g.open ? <PcButton link={g.link} label="Ask to join" /> : <span className="pc-pill">Full right now</span>} />
        ))}
      </div>
    </FormShell>
  )
}
