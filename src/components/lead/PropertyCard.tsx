import { useState } from 'react'
import { format } from 'date-fns'
import { Calculator, ExternalLink, Home, Loader2 } from 'lucide-react'
import { CurrencyInput } from '@/components/crm/CurrencyInput'
import { CollapsibleCard, linkBtn } from '@/components/lead/CollapsibleCard'
import { InfoPopover } from '@/components/management/InfoPopover'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { leadFullAddress } from '@/lib/crm'
import { formatMoney } from '@/lib/format'
import { propertyDetailRows } from '@/mocks/crm/templates'
import { demoNow } from '@/mocks/now'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import type { Lead } from '@/types/crm'

const fakeDetails: Record<string, string> = { 'Home type': 'Single family', Bedrooms: '3', Bathrooms: '2', 'Living area': '1,640 sqft', 'Year built': '1984', 'Lot size': '7,200 sqft', Stories: '1', County: 'Example County', Zoning: 'R-1', 'Parcel number (APN)': '000-000-000', 'Assessed value': '$212,000', 'Annual tax': '$2,840' }

export function PropertyCard({ lead }: { lead: Lead }) {
  const { patchLead, addComp, updateField } = useCrmStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [editAll, setEditAll] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [looking, setLooking] = useState(false)
  const [compOpen, setCompOpen] = useState(false)
  const [comp, setComp] = useState({ address: '', price: null as number | null, date: '' })
  const [addingProp, setAddingProp] = useState<string | null>(null)
  const prop = lead.properties[0]
  const first = lead.name.split(' ')[0]
  const setDetail = (k: string, v: string) => patchLead(lead.id, (l) => ({ properties: l.properties.map((p, i) => (i === 0 ? { ...p, details: { ...p.details, [k]: v } } : p)) }))
  const sim = (what: string) => toast(`${what} opens in the real app; simulated in the demo`)
  const lookup = () => {
    setLooking(true)
    window.setTimeout(() => {
      const empty = propertyDetailRows.filter((r) => !prop?.details[r] && fakeDetails[r])
      patchLead(lead.id, (l) => ({
        ownerLookup: { owner: lead.name, mailing: `PO Box 100, ${prop?.city ?? 'Springfield'}, ${prop?.state ?? 'ST'} 00000`, loanBalance: 118400, equity: 96200, foreclosure: 'None filed', liens: [{ type: 'Mortgage', amount: 118400 }, { type: 'Property tax', amount: 2840 }] },
        properties: l.properties.map((p, i) => (i === 0 ? { ...p, details: { ...Object.fromEntries(empty.map((r) => [r, fakeDetails[r]])), ...p.details } } : p)),
      }))
      setLooking(false)
      toast('Owner & liens filled with demo data')
    }, 600)
  }
  const avg = lead.comps.length ? Math.round(lead.comps.reduce((s, c) => s + c.soldPrice, 0) / lead.comps.length) : null

  return (
    <CollapsibleCard title="Property" icon={Home} right={<button type="button" onClick={() => setEditAll((e) => !e)} className={linkBtn}>{editAll ? 'Done' : 'Edit'}</button>}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        <Calculator className="size-4 text-brand" aria-hidden />
        <span className="flex-1 text-sm font-medium">{leadFullAddress(lead)}</span>
        {['Listing site', 'Search', 'Maps'].map((l) => <button key={l} type="button" aria-label={`${l} (simulated)`} onClick={() => sim(l)} className="flex size-7 items-center justify-center rounded-md border border-line text-muted hover:text-ink"><ExternalLink className="size-3.5" aria-hidden /></button>)}
      </div>
      {lead.properties.slice(1).map((p) => <p key={p.id} className="border-b border-line py-2 text-xs">Also: {p.address || 'No address yet'}</p>)}
      {addingProp !== null ? (
        <div className="flex gap-2 py-2"><input autoFocus aria-label="Second property address" value={addingProp} onChange={(e) => setAddingProp(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && addingProp.trim()) { patchLead(lead.id, (l) => ({ properties: [...l.properties, { id: `p_${demoNow()}`, address: addingProp.trim(), city: '', state: '', zip: '', details: {} }] })); setAddingProp(null) } if (e.key === 'Escape') setAddingProp(null) }} placeholder="Address, then Enter" className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" /></div>
      ) : <button type="button" onClick={() => setAddingProp('')} className={`${linkBtn} py-2`}>+ Add another property for {first}</button>}

      <div className="border-t border-line py-3">
        <div className="flex items-center justify-between"><p className="text-eyebrow flex items-center gap-1.5">Comps <InfoPopover text="Recent sales that support the ARV." /></p><button type="button" onClick={() => setCompOpen(true)} className={linkBtn}>Add comps</button></div>
        {lead.comps.length === 0 ? <p className="mt-1 text-xs text-muted">No comps on this deal yet, Add comps to put the sales behind the ARV on the record.</p> : (
          <table className="mt-2 w-full text-xs"><tbody>{lead.comps.map((c) => <tr key={c.id} className="border-b border-line"><td className="py-1">{c.address}</td><td className="text-right">{formatMoney(c.soldPrice)}</td><td className="pl-3 text-right text-muted">{format(c.soldOn, 'MMM d, yyyy')}</td></tr>)}
            <tr><td className="py-1 font-medium">Average</td><td className="text-right font-medium">{formatMoney(avg)}</td><td /></tr></tbody></table>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-line py-2 text-xs"><span className="flex items-center gap-1.5 text-muted">Payoff amount <InfoPopover text="What is owed to clear the existing loan." /></span>
        {editing === 'payoff' ? <span className="w-32"><CurrencyInput label="Payoff amount" value={lead.payoff} onChange={(v) => updateField(lead.id, 'payoff', v)} /></span> : lead.payoff ? <span>{formatMoney(lead.payoff)}</span> : <button type="button" onClick={() => setEditing('payoff')} className={linkBtn}>Add</button>}</div>

      <div className="border-t border-line pt-3">
        <p className="text-eyebrow mb-1 flex items-center gap-1.5">Property details <InfoPopover text="Facts about the house. Press Add on a row to type it in." /></p>
        <dl>
          {propertyDetailRows.map((row) => {
            const v = prop?.details[row]
            const isEditing = editAll || editing === row
            return (
              <div key={row} className="flex items-center justify-between border-b border-line py-1.5 text-xs">
                <dt className="text-muted">{row}</dt>
                <dd>
                  {isEditing ? <input aria-label={row} value={editAll ? v ?? '' : draft} onChange={(e) => (editAll ? setDetail(row, e.target.value) : setDraft(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter' && !editAll) { setDetail(row, draft); setEditing(null) } if (e.key === 'Escape') setEditing(null) }} autoFocus={!editAll} className="h-7 w-40 rounded-md border border-line bg-paper px-2 text-right text-xs" />
                    : v ? <span>{v}</span> : <button type="button" onClick={() => { setDraft(''); setEditing(row) }} className={linkBtn} disabled={!prop}>Add</button>}
                </dd>
              </div>
            )
          })}
        </dl>
        <p className="pt-2 text-[10px] text-muted-2">No property records for this house yet. Press Add on a row to type it in, or Edit for every row at once. Look up under Owner & liens fills them from county records.</p>
      </div>

      <div className="mt-3 border-t border-line pt-3">
        <div className="flex items-center justify-between"><p className="text-eyebrow flex items-center gap-1.5">Owner & liens <InfoPopover text="Owner of record, loan balance, equity, foreclosure and liens. Demo data only." /></p>
          <button type="button" onClick={lookup} disabled={looking} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs hover:bg-ink/10">{looking && <Loader2 className="size-3 animate-spin" />}Look up</button></div>
        {lead.ownerLookup ? (
          <dl className="mt-2 text-xs">
            {([['Owner of record', lead.ownerLookup.owner], ['Mailing address', lead.ownerLookup.mailing], ['Loan balance', formatMoney(lead.ownerLookup.loanBalance)], ['Estimated equity', formatMoney(lead.ownerLookup.equity)], ['Foreclosure', lead.ownerLookup.foreclosure]] as const).map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-1.5"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
            {lead.ownerLookup.liens.map((l) => <div key={l.type} className="flex justify-between border-b border-line py-1.5"><dt className="text-muted">Lien · {l.type}</dt><dd>{formatMoney(l.amount)}</dd></div>)}
          </dl>
        ) : <p className="mt-1 text-xs text-muted">Owner of record, loan balance, equity, foreclosure and liens, hit Look up.</p>}
      </div>

      <Dialog open={compOpen} onOpenChange={setCompOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Add a comp</DialogTitle><DialogDescription>A recent sale near the property.</DialogDescription>
          <input aria-label="Comp address" placeholder="Address" value={comp.address} onChange={(e) => setComp({ ...comp, address: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
          <CurrencyInput label="Sold price" value={comp.price} onChange={(price) => setComp({ ...comp, price })} className="h-9 text-left" />
          <input aria-label="Sold on" type="date" value={comp.date} onChange={(e) => setComp({ ...comp, date: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setCompOpen(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
            <button type="button" disabled={!comp.address || !comp.price || !comp.date} onClick={() => { addComp(lead.id, { address: comp.address, soldPrice: comp.price!, soldOn: new Date(`${comp.date}T12:00`).getTime() }); setComp({ address: '', price: null, date: '' }); setCompOpen(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Add comp</button></div>
        </DialogContent>
      </Dialog>
    </CollapsibleCard>
  )
}
