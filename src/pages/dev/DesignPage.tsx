import { useState } from 'react'
import { MoneyTile } from '@/components/crm/money/MoneyTile'
import { MoneyRow } from '@/components/crm/money/MoneyRow'
import { SystemEventPill } from '@/components/crm/timeline/ConversationTimeline'
import { Avatar } from '@/components/crm/Avatar'
import { runDealMathChecks } from '@/lib/deal-math'
import { useCrmStore } from '@/stores/crm.store'
import { useBoardPrefs } from '@/stores/boardPrefs.store'
import { useUiStore } from '@/stores/ui.store'
import { demoNow } from '@/mocks/now'
import { Filter } from 'lucide-react'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { Badge } from '@/components/ui-shared/Badge'
import { Card } from '@/components/ui-shared/Card'
import { DataTable } from '@/components/ui-shared/DataTable'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { FilterSelect } from '@/components/ui-shared/FilterSelect'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { StatCard } from '@/components/ui-shared/StatCard'
import { StatusDot } from '@/components/ui-shared/StatusDot'

const swatches = [
  ['paper', 'bg-paper'], ['surface', 'bg-surface'], ['line', 'bg-line'], ['ink', 'bg-ink'], ['muted', 'bg-muted'],
  ['muted-2', 'bg-muted-2'], ['thead', 'bg-thead'], ['seg-track', 'bg-seg-track'], ['seg-active', 'bg-seg-active'],
  ['seg-active-ink', 'bg-seg-active-ink'], ['brand', 'bg-brand'], ['brand-strong', 'bg-brand-strong'],
  ['brand-soft', 'bg-brand-soft'], ['gold', 'bg-gold'], ['danger', 'bg-danger'], ['success', 'bg-success'],
]

interface Row { id: string; name: string; status: string }
const rows: Row[] = [
  { id: '1', name: 'Jane Doe', status: 'Active' },
  { id: '2', name: 'John Smith', status: 'Pending' },
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-eyebrow">{title}</h2>
      {children}
    </section>
  )
}

export function DesignPage() {
  const [seg, setSeg] = useState('day')
  const resetDemo = useCrmStore((s) => s.resetDemo)
  const toast = useUiStore((s) => s.showToast)
  const checks = runDealMathChecks()
  return (
    <PageContainer>
      <PageBand
        title="Design System"
        subtitle="December, updated live"
        showStatus
        actions={
          <FilterSelect label="Range" icon={Filter}>
            <option>This month</option>
            <option>Last month</option>
          </FilterSelect>
        }
      />
      <PageBody>
        <Section title="Color tokens">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {swatches.map(([name, cls]) => (
              <div key={name} className="space-y-1.5">
                <div className={`h-12 rounded-lg border border-line ${cls}`} />
                <p className="text-[10.5px] text-muted">{name}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section title="Typography">
          <Card className="space-y-3">
            <h1 className="text-page-title">Page title 22/700</h1>
            <p className="text-eyebrow">Eyebrow label</p>
            <p className="text-nav text-ink">Nav label 11.5/500</p>
            <p className="text-[10.5px] text-ink">Header control text 10.5px</p>
            <p className="font-numerals">1,284</p>
          </Card>
        </Section>
        <Section title="Cards & stats">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Card>Plain card</Card>
            <Card glow="gold">Card with gold glow</Card>
            <StatCard label="Contracts" value={12} target={20} info="Signed contracts this month" footnote="60% of target" glow="gold" />
          </div>
        </Section>
        <Section title="Controls">
          <div className="flex flex-wrap items-center gap-4">
            <SegmentedControl label="Range" value={seg} onChange={setSeg} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
            <Badge>Neutral</Badge>
            <Badge variant="accent">Accent</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="danger">Danger</Badge>
            <span className="flex items-center gap-2 text-xs"><StatusDot /> Live</span>
          </div>
        </Section>
        <Section title="Data table">
          <Card className="p-0">
            <DataTable columns={[{ key: 'n', header: 'Name', cell: (r: Row) => r.name }, { key: 's', header: 'Status', cell: (r: Row) => <Badge variant="accent">{r.status}</Badge> }]} rows={rows} rowKey={(r) => r.id} />
          </Card>
          <Card className="p-0">
            <DataTable<Row> columns={[{ key: 'n', header: 'Name', cell: (r) => r.name }]} rows={[]} rowKey={(r) => r.id} />
          </Card>
        </Section>
        <Section title="CRM components (Stage 3)">
          <Card className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3"><MoneyTile label="Under MAO" value={114674} variant="success" info="Cash MAO minus the contract price" /><MoneyTile label="Under MAO" value={-5000} variant="danger" /><MoneyTile label="Profit" value={null} /></div>
            <MoneyRow label="Cash MAO" value={539674} sub="Open at $512,690 (95%)" />
            <div className="flex items-center gap-2"><Avatar id="alex" /><Avatar name="Jamie Rivera" size={28} /></div>
            <SystemEventPill text="The lead came in to Discovery." variant="stage" at={demoNow()} />
            <div>
              <p className="text-eyebrow mb-2">Deal math checks</p>
              <ul className="space-y-1 text-xs">{checks.map((c) => <li key={c.name} className={c.pass ? 'text-success' : 'text-danger'}>{c.pass ? '✓' : '✗'} {c.name}</li>)}</ul>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { resetDemo(); useBoardPrefs.persist.clearStorage(); toast('Demo data reset') }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Reset demo data</button>
            </div>
          </Card>
        </Section>
        <Section title="Empty state">
          <Card><EmptyState title="Nothing here yet" description="Empty state description" /></Card>
        </Section>
      </PageBody>
    </PageContainer>
  )
}
