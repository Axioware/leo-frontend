import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { DollarSign } from 'lucide-react'
import { z } from 'zod'
import { CurrencyInput } from '@/components/crm/CurrencyInput'
import { DealTimeline } from '@/components/crm/money/DealTimeline'
import { ExpenseList, RetradeList } from '@/components/crm/money/ExpenseList'
import { MoneyRow } from '@/components/crm/money/MoneyRow'
import { MoneyTile } from '@/components/crm/money/MoneyTile'
import { NovationHistoryPopover } from '@/components/crm/money/NovationHistoryPopover'
import { CollapsibleCard, linkBtn } from '@/components/lead/CollapsibleCard'
import { InlineValue } from '@/components/lead/InlineValue'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { offerCalculator, offerPct, openAt, profit, projProfit, totalCosts, underMao } from '@/lib/deal-math'
import { formatMoney } from '@/lib/format'
import { dealTypes } from '@/mocks/crm/pipelines'
import { workspaceSettings } from '@/mocks/crm/settings'
import { personName } from '@/mocks/management/people'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import { format } from 'date-fns'
import type { Lead, Money } from '@/types/crm'

const num = z.number().min(0, 'Must be 0 or more').nullable()
const schema = z.object({ asking: num, lastOffer: num, arv: num, cashMao: num, rehab: num, novationMao: num, listPrice: num, contractPrice: num, projFee: num, buyerPrice: num, revenue: num, targetFee: num })

const fundingOptions = ['Select', 'Cash', 'Hard money', 'Conventional', 'Private lender']
const bar = <span className="mr-2 inline-block size-2.5 rounded-sm" />

export function DealCard({ lead }: { lead: Lead }) {
  const { updateField, patchLead, setDealType, addExpense, removeExpense, addRetrade, removeRetrade } = useCrmStore.getState()
  const [editing, setEditing] = useState(false)
  const [calc, setCalc] = useState(false)
  const { control, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm<Money>({ resolver: zodResolver(schema), values: lead.money })
  const live = watch()
  const m: Money = editing ? { ...lead.money, ...live } : lead.money
  const costs = totalCosts(lead.expenses)
  const under = underMao(m.cashMao, m.contractPrice)
  const prof = profit(m.revenue, costs)
  const field = (key: keyof Money, label: string) => (
    <Controller control={control} name={key} render={({ field }) => <CurrencyInput label={label} value={field.value} onChange={field.onChange} />} />
  )
  const save = handleSubmit((v) => {
    (Object.keys(v) as (keyof Money)[]).forEach((k) => { if (v[k] !== lead.money[k]) updateField(lead.id, `money.${k}`, v[k]) })
    if (v.novationMao != null && v.novationMao !== lead.money.novationMao) patchLead(lead.id, (l) => ({ novationHistory: [...l.novationHistory, { value: v.novationMao!, at: demoNow() }] }))
    setEditing(false)
  })
  const cancel = () => { reset(lead.money); setEditing(false) }
  const edit = <button type="button" onClick={() => (editing ? cancel() : setEditing(true))} className={linkBtn}>{editing ? 'Cancel' : 'Edit'}</button>
  const row = (key: keyof Money, label: string, extra?: Partial<React.ComponentProps<typeof MoneyRow>>) => <MoneyRow label={label} value={m[key]} editor={editing ? field(key, label) : undefined} {...extra} />
  const pct = offerPct(m.lastOffer, m.cashMao)
  const date = (k: 'underContractOn' | 'emdDue' | 'inspectionEnds' | 'closes', ts: number) => updateField(lead.id, `dates.${k}`, ts)
  const calcValue = offerCalculator(m.arv, m.rehab, m.targetFee)

  return (
    <CollapsibleCard title="Deal" icon={DollarSign} right={editing && <button type="button" onClick={save} className="h-7 rounded-md bg-brand-strong px-3 text-xs font-medium text-white">Save</button>}>
      <section aria-label="Acquisitions" className="space-y-3">
        <div className="flex items-center justify-between"><h3 className="text-eyebrow flex items-center">{bar}<span className="sr-only">marker</span>Acquisitions <span className="ml-2 normal-case tracking-normal text-ink">{personName(lead.ownerIds.acq, '—')}</span></h3><span className="flex gap-3"><button type="button" className={linkBtn} onClick={() => setEditing(true)}>Reorder</button>{edit}</span></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <MoneyTile label="Under contract" value={m.contractPrice} sub={lead.dates.underContractOn ? `${format(lead.dates.underContractOn, 'MMM d, yyyy')} · ${lead.dealType ?? 'No deal type'}` : undefined} editor={editing ? field('contractPrice', 'Contract price') : undefined} />
          <MoneyTile label="Projected fee" value={m.projFee} info="The Under Contract projection, not a fee a buyer has accepted." editor={editing ? field('projFee', 'Projected fee') : undefined} />
          <MoneyTile label="Under MAO" value={under} variant={under == null ? 'neutral' : under > 0 ? 'success' : under < 0 ? 'danger' : 'neutral'} info="Cash MAO minus the contract price. A deal above its MAO counts as $0 on the Leaderboard." />
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2">
          {row('asking', 'Asking price')}{row('lastOffer', 'Last offer')}
          {row('arv', 'ARV')}
          {row('cashMao', 'Cash MAO', { info: 'Where to open: 95% of the Cash MAO. Set in Settings → Deals → Offer Calculator.', sub: m.cashMao ? `Open at ${formatMoney(openAt(m.cashMao))} (${Math.round(workspaceSettings.openPct * 100)}%)` : undefined })}
          {row('rehab', 'Rehab costs')}
          {row('novationMao', 'Novation MAO', { info: 'The most you can pay on a novation.', extra: <NovationHistoryPopover history={lead.novationHistory} /> })}
          <MoneyRow label="Offer %" info="Last offer as a share of the Cash MAO (unverified formula)." display={pct == null ? '—' : `${Math.round(pct * 100)}%`} />
          {row('listPrice', 'List price', { info: 'The price the home is listed at.' })}
        </div>
        {editing && <button type="button" onClick={() => setCalc(true)} className={linkBtn}>Offer calculator (demo only, unverified)</button>}
        {Object.values(errors).length > 0 && <p className="text-[11px] text-danger">Amounts must be 0 or more.</p>}
      </section>

      <section aria-label="Dispositions" className="mt-6 space-y-3 border-t border-line pt-4">
        <div className="flex items-center justify-between"><h3 className="text-eyebrow flex items-center"><span className="mr-2 inline-block size-2.5 rounded-sm bg-success" />Dispositions <span className="ml-2 normal-case tracking-normal text-ink">{personName(lead.ownerIds.dispo, '—')}</span></h3><span className="flex gap-3"><button type="button" className={linkBtn} onClick={() => setEditing(true)}>Reorder</button>{edit}</span></div>
        <div className="grid gap-3 sm:grid-cols-3">
          <MoneyTile label="Buyer price" value={m.buyerPrice} info="What the buyer pays." editor={editing ? field('buyerPrice', 'Buyer price') : undefined} />
          <MoneyTile label="Revenue" value={m.revenue} info="The assignment fee the buyer accepted." editor={editing ? field('revenue', 'Revenue') : undefined} />
          <MoneyTile label="Profit" value={prof} info={prof == null ? 'Set the revenue to see profit.' : 'The accepted fee, less the costs logged.'} variant={prof != null && prof > 0 ? 'success' : 'neutral'} sub={m.projFee ? `Proj ${formatMoney(projProfit(m.projFee, costs))}` : undefined} />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-line bg-paper/40 px-3 py-2 text-xs"><span className="text-eyebrow">Deal type</span>
          <select aria-label="Deal type" value={lead.dealType ?? ''} onChange={(e) => setDealType(lead.id, e.target.value || null)} className="h-8 rounded-md border border-line bg-paper px-2 text-xs"><option value="">Select</option>{dealTypes.map((t) => <option key={t}>{t}</option>)}</select></div>
        <DealTimeline lead={lead} onDate={date} />
        <div>
          <p className="text-eyebrow mb-1">Transaction <span className="normal-case tracking-normal text-muted-2">Asked at Accepted Offer, or add it here</span></p>
          <div className="grid gap-x-8 sm:grid-cols-2">
            <div className="flex items-center justify-between border-b border-line py-2 text-xs"><span className="text-muted">Buyer funding</span><select aria-label="Buyer funding" value={lead.buyerFunding ?? 'Select'} onChange={(e) => updateField(lead.id, 'buyerFunding', e.target.value === 'Select' ? null : e.target.value)} className="h-7 rounded-md border border-line bg-paper px-2 text-xs">{fundingOptions.map((f) => <option key={f}>{f}</option>)}</select></div>
            <div className="flex items-center justify-between border-b border-line py-2 text-xs"><span className="text-muted">Buyer EMD</span><InlineValue type="currency" label="Buyer EMD" value={lead.buyerEmd} onSave={(v) => updateField(lead.id, 'buyerEmd', v)} /></div>
            <div className="flex items-center justify-between border-b border-line py-2 text-xs"><span className="text-muted">Lender</span><InlineValue type="text" label="Lender" value={lead.lender} onSave={(v) => updateField(lead.id, 'lender', v)} /></div>
            <div className="flex items-center justify-between border-b border-line py-2 text-xs"><span className="text-muted">EMD held by</span><InlineValue type="text" label="EMD held by" value={lead.emdHeldBy} onSave={(v) => updateField(lead.id, 'emdHeldBy', v)} /></div>
          </div>
          <ExpenseList items={lead.expenses} onAdd={(label, amount) => addExpense(lead.id, { label, amount })} onRemove={(id) => removeExpense(lead.id, id)} />
          <RetradeList items={lead.retrades} onAdd={(label, amount) => addRetrade(lead.id, { label, amount })} onRemove={(id) => removeRetrade(lead.id, id)} />
        </div>
      </section>

      <Dialog open={calc} onOpenChange={setCalc}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Offer calculator</DialogTitle>
          <DialogDescription>Demo-only and unverified: ARV × {Math.round(workspaceSettings.calculator.arvPct * 100)}% − rehab − target fee. Cash MAO is a stored field, not derived.</DialogDescription>
          <div className="space-y-2"><p className="text-xs text-muted">Target fee</p>{field('targetFee', 'Target fee')}</div>
          <p className="text-sm">Suggested Cash MAO: <b>{formatMoney(calcValue)}</b></p>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setCalc(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Close</button>
            <button type="button" disabled={calcValue == null} onClick={() => { setValue('cashMao', calcValue); setCalc(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Use as Cash MAO</button></div>
        </DialogContent>
      </Dialog>
    </CollapsibleCard>
  )
}
