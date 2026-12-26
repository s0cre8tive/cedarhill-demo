'use client'
import { useRowLabel } from '@payloadcms/ui'

export const BeliefRowLabel = () => {
  const { data, rowNumber } = useRowLabel<{ title?: string; text?: string }>()
  return <span>{data?.title || (data?.text ? `${data.text.slice(0, 48)}…` : `Belief ${(rowNumber ?? 0) + 1}`)}</span>
}
