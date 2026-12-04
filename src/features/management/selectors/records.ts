import { formatCurrency } from '@/lib/format'
import { personName } from '@/mocks/management/people'
import type { Lead } from '@/mocks/management/types'

export interface RecordRow {
  id: string
  primary: string
  secondary?: string
  value?: string
}

export interface RecordsSpec {
  title: string
  rows: RecordRow[]
}

/** Builds the "records behind this number" listing from leads. */
export function leadRecords(title: string, leads: Lead[]): RecordsSpec {
  return {
    title,
    rows: leads.slice(0, 200).map((l) => ({
      id: l.id,
      primary: `${l.address}, ${l.city}`,
      secondary: `${l.name} · ${personName(l.repId)} · ${l.stage}`,
      value: l.deal ? formatCurrency(l.deal.fee) : undefined,
    })),
  }
}
