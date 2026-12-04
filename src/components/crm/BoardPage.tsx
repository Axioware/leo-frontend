import { useMemo, useState } from 'react'
import { ArrowUpDown, Phone, Plus, Rows3, type LucideIcon } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BoardPageSkeleton } from '@/components/crm/BoardSkeleton'
import { CreatedFilter, PinMenu, PipelineTabs, SavedFiltersMenu, ViewToggle, pillTrigger } from '@/components/crm/BoardControls'
import { CardFieldsPopover, ColumnsPopover } from '@/components/crm/FieldPicker'
import { KanbanBoard } from '@/components/crm/KanbanBoard'
import { LeadTable } from '@/components/crm/LeadTable'
import { NewLeadDialog } from '@/components/crm/NewLeadDialog'
import { TaskDialog } from '@/components/crm/TaskDialog'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { applyFilters, boardLeads, groupOptions, hasActiveFilters, leadsInPipeline, sortLeads, sortOptions } from '@/lib/crm-filters'
import { channels, vendors, vendorsOf } from '@/mocks/management/channels'
import { acqReps, dispoReps, people, teams } from '@/mocks/management/people'
import { dealTypes, leadTagOptions, listingTagOptions, pipelines, stageById } from '@/mocks/crm/pipelines'
import { defaultColumns, useBoardPrefs, type BoardId } from '@/stores/boardPrefs.store'
import { emptyFilters, useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import { formatMoney } from '@/lib/format'
import { projProfit, totalCosts } from '@/lib/deal-math'
import { format, addMonths } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import type { BoardFilters, Lead, Task } from '@/types/crm'

interface BoardPageProps { board: BoardId; title: string; icon: LucideIcon; noun: string }

export function BoardPage({ board, title, noun }: BoardPageProps) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const leads = useCrmStore((s) => s.leads)
  const saved = useCrmStore((s) => s.savedFilters)
  const highlight = useCrmStore((s) => s.highlightId)
  const { moveLead, patchLead, clearOpen, saveFilter, deleteFilter, updateField } = useCrmStore.getState()
  const prefs = useBoardPrefs((s) => s.boards[board])
  const setPrefs = useBoardPrefs((s) => s.setPrefs)
  const setOverride = useBoardPrefs((s) => s.setColumnOverride)
  const toast = useUiStore((s) => s.showToast)
  const [filters, setFilters] = useState<BoardFilters>(emptyFilters())
  const [newOpen, setNewOpen] = useState(false)
  const [task, setTask] = useState<{ leadId: string; taskId: string | null } | null>(null)
  const [closing, setClosing] = useState<{ lead: Lead; revenue: string } | null>(null)

  const boardPipes = useMemo(() => {
    const own = pipelines.filter((p) => p.board === board)
    return prefs.pipelineOrder.map((id) => own.find((p) => p.id === id)).filter((p): p is (typeof own)[number] => !!p).concat(own.filter((p) => !prefs.pipelineOrder.includes(p.id)))
  }, [board, prefs.pipelineOrder])
  const requested = params.get('board')
  const pipeline = boardPipes.find((p) => p.id === requested) ?? boardPipes[0]
  const view = (params.get('view') as 'board' | 'table' | null) ?? prefs.view
  const sort = prefs.pinnedSort ?? prefs.sort
  const group = prefs.pinnedGroup ?? prefs.group

  const filtered = useMemo(() => sortLeads(applyFilters(leads, filters), sort), [leads, filters, sort])
  const visible = useMemo(() => leadsInPipeline(filtered, pipeline), [filtered, pipeline])
  const stageIds = new Set(pipeline.stages.map((s) => s.id))
  void stageIds
  const setView = (v: 'board' | 'table') => { setPrefs(board, { view: v }); setParams((p) => { p.set('view', v); return p }, { replace: true }) }
  const patchFilters = (p: Partial<BoardFilters>) => setFilters((f) => ({ ...f, ...p }))

  const doMove = (leadId: string, toStageId: string) => {
    const lead = leads.find((l) => l.id === leadId)
    if (!lead || lead.stageId === toStageId) return
    if (toStageId === 'z-closed') { setClosing({ lead, revenue: String(lead.money.projFee ?? '') }); return }
    const prev = { stageId: lead.stageId, stageEnteredAt: lead.stageEnteredAt, len: lead.timeline.length }
    moveLead(leadId, toStageId)
    toast(`Moved to ${stageById(toStageId)?.name}`, { label: 'Undo', onClick: () => patchLead(leadId, (l) => ({ stageId: prev.stageId, stageEnteredAt: prev.stageEnteredAt, timeline: l.timeline.slice(0, prev.len) })) })
  }

  const tabs = boardPipes.map((p) => ({ id: p.id, name: p.name, count: leadsInPipeline(leads, p).length }))
  const total = boardLeads(leads, board)

  // Dispositions header stats.
  const stats = useMemo(() => {
    if (board !== 'dispo') return null
    const deals = leads.filter((l) => !l.archived && pipelines.find((p) => p.id === 'deals')!.stages.some((s) => s.id === l.stageId))
    const inEscrow = deals.filter((l) => l.stageId === 'd-escrow').reduce((s, l) => s + (l.money.projFee ?? 0), 0)
    const forMonth = (d: Date) => deals.filter((l) => l.dates.closes && format(l.dates.closes, 'yyyy-MM') === format(d, 'yyyy-MM')).reduce((s, l) => s + (projProfit(l.money.projFee, totalCosts(l.expenses)) ?? 0), 0)
    return { inEscrow, m1: forMonth(DEMO_NOW), m2: forMonth(addMonths(DEMO_NOW, 1)) }
  }, [board, leads])

  const optList = (arr: string[]) => [{ options: arr.map((x) => ({ id: x, label: x })) }]
  const ownerPool = board === 'dispo' ? [...dispoReps, ...acqReps] : people.filter((p) => p.role !== 'manager' || true)

  return (
    <PageContainer>
      <PageBand compact title={title} subtitle={`${total.toLocaleString()} ${noun}`}
        tabs={<PipelineTabs tabs={tabs} active={pipeline.id} onSelect={(id) => setParams((p) => { p.set('board', id); return p })} onReorder={(ids) => setPrefs(board, { pipelineOrder: ids })} />}
        actions={
          <>
            {stats && (
            <div className="hidden gap-5 lg:flex">
              <div><p className="text-eyebrow">In escrow</p><p className="font-numerals !text-[22px] text-success">{formatMoney(stats.inEscrow)}</p></div>
              <div><p className="text-eyebrow">Proj profit {format(DEMO_NOW, 'MMMM')} · {format(addMonths(DEMO_NOW, 1), 'MMMM')}</p><p className="font-numerals !text-[22px]">{formatMoney(stats.m1)} <span className="text-muted">·</span> {formatMoney(stats.m2)}</p></div>
            </div>
          )}
            <ViewToggle value={view} onChange={setView} />
            {board === 'acq' && (
              <button type="button" aria-label="Dial this board" onClick={() => navigate('/dialer')} className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:bg-ink/10 hover:text-ink"><Phone className="size-4" aria-hidden /></button>
            )}
            {board === 'acq' && <button type="button" onClick={() => setNewOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-strong px-3 text-xs font-medium text-white hover:bg-brand-strong/90"><Plus className="size-4" aria-hidden />New Lead</button>}
          </>
        } />
      <div className="flex h-[calc(100vh-52px-53px)] min-h-[480px] flex-col">
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6 [&>*]:shrink-0">
          <input value={filters.search} onChange={(e) => patchFilters({ search: e.target.value })} aria-label="Search" placeholder="Search name, address, phone…" className="h-9 w-56 rounded-lg border border-line bg-surface px-3 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand" />
          <SavedFiltersMenu saved={saved} board={board} onApply={setFilters} onSave={(name, shared) => saveFilter({ name, shared, board, filters })} onDelete={deleteFilter} />
          <MultiSelectPopover label="Channel / Vendor" anyText="Any channel or vendor" value={[...filters.channels.map((c) => `c:${c}`), ...filters.vendors.map((v) => `v:${v}`)]} onChange={(n) => patchFilters({ channels: n.filter((x) => x.startsWith('c:')).map((x) => x.slice(2)), vendors: n.filter((x) => x.startsWith('v:')).map((x) => x.slice(2)) })} groups={[{ title: 'Channels', options: channels.map((c) => ({ id: `c:${c}`, label: c, sub: vendorsOf(c).map((v) => v.name).join(', ') })) }, { title: 'Vendors', options: vendors.map((v) => ({ id: `v:${v.name}`, label: v.name, sub: v.channel })) }]} />
          <MultiSelectPopover label="Owner" anyText="Anyone" value={filters.owners} onChange={(owners) => patchFilters({ owners })} groups={[{ options: ownerPool.map((p) => ({ id: p.id, label: p.name })) }]} />
          <MultiSelectPopover label="Team / manager" anyText="Any team" value={filters.teams} onChange={(t) => patchFilters({ teams: t })} groups={optList(teams)} />
          <MultiSelectPopover label="Temp" anyText="Any temperature" value={filters.temps} onChange={(t) => patchFilters({ temps: t })} groups={[{ options: [{ id: 'hot', label: 'Hot' }, { id: 'warm', label: 'Warm' }, { id: 'cold', label: 'Cold' }, { id: 'none', label: 'None' }] }]} />
          <CreatedFilter value={filters.created} onChange={(created) => patchFilters({ created })} />
          <MultiSelectPopover label="Tags" anyText="Any tag" value={filters.tags} onChange={(t) => patchFilters({ tags: t })} groups={optList([...leadTagOptions, ...listingTagOptions])} />
          {board === 'dispo' && <MultiSelectPopover label="Deal type" anyText="Any deal type" value={filters.dealTypes} onChange={(t) => patchFilters({ dealTypes: t })} groups={optList(dealTypes)} />}
          <div className="ml-auto flex items-center gap-2">
            {view === 'board' ? (
              <>
                <PinMenu label="Sort" icon={ArrowUpDown} options={sortOptions} value={sort} pinned={prefs.pinnedSort} onChange={(v) => setPrefs(board, { sort: v, pinnedSort: prefs.pinnedSort === v ? v : null })} onPin={(v) => setPrefs(board, { pinnedSort: v, ...(v ? { sort: v } : {}) })} />
                <CardFieldsPopover value={prefs.cardFields} onChange={(cardFields) => setPrefs(board, { cardFields })} />
              </>
            ) : (
              <>
                <PinMenu label="Sort" icon={ArrowUpDown} options={sortOptions} value={sort} pinned={prefs.pinnedSort} onChange={(v) => setPrefs(board, { sort: v, pinnedSort: prefs.pinnedSort === v ? v : null })} onPin={(v) => setPrefs(board, { pinnedSort: v, ...(v ? { sort: v } : {}) })} />
                <PinMenu label="Group" icon={Rows3} options={groupOptions(board)} value={group} pinned={prefs.pinnedGroup} onChange={(v) => setPrefs(board, { group: v, pinnedGroup: prefs.pinnedGroup === v ? v : null })} onPin={(v) => setPrefs(board, { pinnedGroup: v, ...(v ? { group: v } : {}) })} />
                <ColumnsPopover value={prefs.columns} onChange={(columns) => setPrefs(board, { columns })} defaults={defaultColumns[board]} />
              </>
            )}
          </div>
        </div>
        <div className="min-h-0 flex-1 pt-1">
          {visible.length === 0 && hasActiveFilters(filters) ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center"><p className="text-sm">No {noun} match these filters.</p><button type="button" onClick={() => setFilters(emptyFilters())} className={pillTrigger}>Clear filters</button></div>
          ) : view === 'board' ? (
            <KanbanBoard
              board={board} pipeline={pipeline} leads={filtered} fields={prefs.cardFields} overrides={prefs.columnOverrides} highlightId={highlight}
              ucFolded={prefs.ucFolded} onToggleFold={() => setPrefs(board, { ucFolded: !prefs.ucFolded })} onOpen={(l) => navigate(`/leads/${l.id}`)}
              onTask={(l, t: Task) => setTask({ leadId: l.id, taskId: t.id })} onClearOpen={(l) => clearOpen(l.id)} onMove={doMove} onEditColumn={(id, p) => setOverride(board, id, p)}
            />
          ) : (
            <div className="h-full overflow-auto pb-4">
              <LeadTable leads={visible} columns={prefs.columns} board={board} group={group} onOpen={(l) => navigate(`/leads/${l.id}`)} onTask={(l, t) => setTask({ leadId: l.id, taskId: t?.id ?? null })} onMove={doMove} onReorder={(columns) => setPrefs(board, { columns })} />
            </div>
          )}
        </div>
      </div>
      <NewLeadDialog open={newOpen} onOpenChange={setNewOpen} />
      <TaskDialog leadId={task?.leadId ?? null} taskId={task?.taskId ?? null} open={!!task} onOpenChange={(o) => !o && setTask(null)} />
      <Dialog open={!!closing} onOpenChange={(o) => !o && setClosing(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Move to Closed</DialogTitle>
          <DialogDescription>Enter the revenue (the assignment fee the buyer accepted) for {closing?.lead.name}.</DialogDescription>
          <input aria-label="Revenue" inputMode="numeric" value={closing?.revenue ?? ''} onChange={(e) => closing && setClosing({ ...closing, revenue: e.target.value.replace(/\D/g, '') })} className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs" placeholder="Revenue" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setClosing(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" onClick={() => { if (!closing) return; updateField(closing.lead.id, 'money.revenue', closing.revenue ? Number(closing.revenue) : null); moveLead(closing.lead.id, 'z-closed'); toast('Moved to Closed'); setClosing(null) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Move to Closed</button></div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
export { BoardPageSkeleton }
