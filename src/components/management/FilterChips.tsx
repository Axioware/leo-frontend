import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { channels, vendors, vendorsOf } from '@/mocks/management/channels'
import { acqReps, teams } from '@/mocks/management/people'
import { cameInByOptions } from '@/mocks/management/channels'
import type { Filters } from '@/features/management/selectors/metrics'

interface ChipProps {
  filters: Filters
  onChange: (patch: Partial<Filters>) => void
}

export function ChannelVendorChip({ filters, onChange, accent }: ChipProps & { accent?: boolean }) {
  const value = [...filters.channels.map((c) => `c:${c}`), ...filters.vendors.map((v) => `v:${v}`)]
  return (
    <MultiSelectPopover
      label="Channel / Vendor" accent={accent} value={value} anyText="Any channel or vendor"
      onChange={(next) => onChange({ channels: next.filter((x) => x.startsWith('c:')).map((x) => x.slice(2)), vendors: next.filter((x) => x.startsWith('v:')).map((x) => x.slice(2)) })}
      groups={[
        { title: 'Channels', options: channels.map((c) => ({ id: `c:${c}`, label: c, sub: vendorsOf(c).map((v) => v.name).join(', ') })) },
        { title: 'Vendors', options: vendors.map((v) => ({ id: `v:${v.name}`, label: v.name, sub: v.channel })) },
      ]}
    />
  )
}

export function ReportChips({ filters, onChange }: ChipProps) {
  return (
    <>
      <MultiSelectPopover label="Channel" anyText="Any channel" value={filters.channels} onChange={(channels_) => onChange({ channels: channels_ })} groups={[{ options: channels.map((c) => ({ id: c, label: c, sub: vendorsOf(c).map((v) => v.name).join(', ') })) }]} />
      <MultiSelectPopover label="Vendor" anyText="Any vendor" value={filters.vendors} onChange={(v) => onChange({ vendors: v })} groups={[{ options: vendors.map((v) => ({ id: v.name, label: v.name, sub: v.channel })) }]} />
      <MultiSelectPopover label="Team" anyText="Any team" value={filters.teams} onChange={(t) => onChange({ teams: t })} groups={[{ options: teams.map((t) => ({ id: t, label: t })) }]} />
      <MultiSelectPopover label="Rep" anyText="Any rep" value={filters.reps} onChange={(r) => onChange({ reps: r })} groups={[{ options: acqReps.map((r) => ({ id: r.id, label: r.name, sub: r.team })) }]} />
      <MultiSelectPopover label="Came in by" anyText="Any source" value={filters.cameInBy} onChange={(c) => onChange({ cameInBy: c })} groups={[{ options: cameInByOptions.map((c) => ({ id: c, label: c })) }]} />
    </>
  )
}
