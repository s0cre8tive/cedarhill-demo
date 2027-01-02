import React from 'react'
import { redirect } from 'next/navigation'
import { planningCenter } from '@/lib/planningCenter'
import { FormShell } from '../FormShell'
import { getT } from '@/lib/langServer'
import { PcAside, PcButton, PcCard } from '../PlanningCenter'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Groups' }

/** The church's groups, from Planning Center Groups. */
export default async function GroupsPage() {
  const pc = await planningCenter()
  if (!pc) redirect('/')
  const t = await getT()
  const opens = t('opens the church’s Planning Center page')
  return (
    <FormShell decor="rays" kicker="Groups" title={<>{t('Find your people')}</>} lede="Church is more than Sunday. Find a group that fits your week." aside={<PcAside current="/groups" sample={pc.sample} t={t} />}>
      <div className="pc-list">
        {pc.groups.map((g) => (
          <PcCard key={g.id} top={g.kind} title={g.name} lines={[g.meets, g.place]} about={g.about} action={g.open ? <PcButton link={g.link} label={t('Ask to join')} note={opens} /> : <span className="pc-pill">{t('Full right now')}</span>} />
        ))}
      </div>
    </FormShell>
  )
}
