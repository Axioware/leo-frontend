import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCan } from '@/hooks/useCan'
import { boardKeys, formatDecimalUsd, shouldRetryBoardRead } from '@/lib/board-view'
import {
  ACQUISITION_FIELDS, DISPOSITION_FIELDS, EDIT_CONFLICT_MESSAGE, acquisitionValue, acquisitionsBaselineOf, acquisitionsBody, acquisitionsChangedSince, acquisitionsDraftOf,
  classifyDealEditFailure, dealEditable, dealTypeChoices, dispositionsBaselineOf, dispositionsBody, dispositionsChangedSince, dispositionsDraftOf, isListingDeal, percentText,
  type AcquisitionKey, type AcquisitionsDraft, type Baseline, type DealEditFailure, type DispositionKey, type DispositionsDraft,
} from '@/lib/deal-editing'
import { calendarDate, reloadLead } from '@/lib/lead-detail'
import { beginLeadWrite } from '@/lib/lead-writes'
import { apiClient } from '@/services/api/client'
import { updateAcquisitions, updateDeal } from '@/services/api/dealEditing'
import { fetchMoveForms } from '@/services/api/moveForms'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'
import type { CurrentDeal, LeadDetail } from '@/types/api/lead'

const control = 'w-full rounded-lg border border-line bg-paper px-2.5 text-xs outline-none focus-visible:border-brand aria-invalid:border-danger'
const smallButton = 'h-7 rounded-md border border-line px-2.5 text-[11px] hover:bg-ink/10 disabled:opacity-50'
const primaryButton = 'h-7 rounded-md bg-brand-strong px-2.5 text-[11px] font-medium text-white disabled:opacity-50'

type Section = 'acquisitions' | 'dispositions'

/**
 * D2.3b-1: the current Deal's Acquisitions and Dispositions on the API Lead Detail page.
 *
 *   - Acquisitions: the 12 LEO fields with one Edit / Save / Cancel [LEO]. Save sends PATCH
 *     leads/{id}/acquisitions/ once, with only the changed fields, the lead's version, and the Deal's
 *     version when a Deal field changed. Under MAO (the server's calculation) is shown, never edited.
 *   - Dispositions: Buyer price and Revenue, Edit / Save / Cancel; PATCH leads/{id}/deals/{deal_id}/.
 *   - The answer is the full lead detail: it reaches the cached lead through lib/lead-writes.ts
 *     (ordered against tag and expense writes to the same lead). A conflict or
 *     a vanished deal reads the lead again; every failure is reported.
 *   - One section is edited at a time, so a save never meets a version the page itself just changed.
 *   - Each editing session keeps a frozen baseline of its own fields. Another write on the page (a tag,
 *     an expense) can bring someone else's change into the cached lead together with a newer version;
 *     if any field of the open form differs from the baseline at Save, nothing is sent and the form
 *     says so (Reload). Changes outside the form never block a save, which uses the latest versions.
 *   - Cancelled and closed deals are edited like open ones (the type too) [LEO].
 */
export function DealEditing({ lead, deal }: { lead: LeadDetail; deal: CurrentDeal }) {
  const [editing, setEditing] = useState<Section | null>(null)
  const canEdit = useCan('leads.edit') && dealEditable(deal)
  return (
    <>
      <Acquisitions lead={lead} deal={deal} canEdit={canEdit} editing={editing} setEditing={setEditing} />
      <Dispositions lead={lead} deal={deal} canEdit={canEdit} editing={editing} setEditing={setEditing} />
    </>
  )
}

interface SectionProps {
  lead: LeadDetail
  deal: CurrentDeal
  canEdit: boolean
  editing: Section | null
  setEditing: (s: Section | null) => void
}

/** The save plumbing both sections share: answer -> cache, failure -> message (and a fresh read). */
function useDealSave<Body>(lead: LeadDetail, send: (companyId: string, body: Body) => Promise<LeadDetail>, onDone: () => void) {
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const queryClient = useQueryClient()
  const [failure, setFailure] = useState<DealEditFailure | null>(null)
  const mutation = useMutation({
    onMutate: () => ({ write: companyId ? beginLeadWrite(queryClient, companyId, lead.id) : null }),
    mutationFn: (body: Body) => {
      if (!companyId) throw new Error('No workspace selected.')
      return send(companyId, body)
    },
    onSuccess: (detail, _body, ctx) => {
      ctx.write?.answered(detail)
      setFailure(null)
      onDone()
      useUiStore.getState().showToast('Saved.')
    },
    onError: (error, _body, ctx) => {
      ctx?.write?.abandoned()
      const f = classifyDealEditFailure(error)
      setFailure(f)
      useUiStore.getState().showToast(f.message)
      if (f.reload && companyId) {
        void reloadLead(queryClient, companyId, lead.id)
        onDone()
      }
    },
  })
  /** Read the lead again (the conflict's Reload). */
  const reload = () => { if (companyId) void reloadLead(queryClient, companyId, lead.id) }
  return { mutation, failure, setFailure, companyId, reload }
}

/**
 * A save refused because a field of this form changed since editing began (see deal-editing.ts,
 * "the editing session's baseline"). The draft stays until the user reloads or cancels; Reload ends
 * the session and reads the lead again, so the next Edit starts from the latest figures.
 */
function EditConflict({ testId, onReload }: { testId: string; onReload: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/40 px-2.5 py-2 text-xs text-danger" data-testid={testId}>
      <span>{EDIT_CONFLICT_MESSAGE}</span>
      <button type="button" className={smallButton} onClick={onReload}>Reload</button>
    </div>
  )
}

function money(value: string | null | undefined): string {
  return (typeof value === 'string' ? formatDecimalUsd(value) : null) ?? '—'
}

function Acquisitions({ lead, deal, canEdit, editing, setEditing }: SectionProps) {
  const open = editing === 'acquisitions'
  const [draft, setDraft] = useState<AcquisitionsDraft | null>(null)
  // The form's own fields as they were when editing began (frozen; never updated from the cache).
  const [baseline, setBaseline] = useState<Baseline<AcquisitionKey> | null>(null)
  const [conflict, setConflict] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const close = () => { setEditing(null); setDraft(null); setBaseline(null); setConflict(false); setErrors({}) }
  const { mutation, failure, setFailure, companyId, reload } = useDealSave<Parameters<typeof updateAcquisitions>[3]>(
    lead, (cid, body) => updateAcquisitions(apiClient.patch, cid, lead.id, body), close,
  )
  // The deal types to choose from (the Under Contract definition), read only while editing.
  const defs = useQuery({
    queryKey: boardKeys.moveForms(companyId ?? ''),
    queryFn: ({ signal }) => fetchMoveForms(apiClient.get, companyId as string, signal),
    enabled: open && companyId !== null,
    retry: shouldRetryBoardRead,
  })
  const choices = dealTypeChoices(defs.data, deal)
  const listing = isListingDeal(deal)

  const start = () => {
    setFailure(null); setErrors({}); setConflict(false)
    setDraft(acquisitionsDraftOf(lead, deal)); setBaseline(acquisitionsBaselineOf(lead, deal)); setEditing('acquisitions')
  }
  const save = () => {
    if (!draft || !baseline) return
    // Someone changed a field of this form since editing began: never send the draft over it.
    if (acquisitionsChangedSince(baseline, lead, deal).length > 0) { setConflict(true); return }
    setConflict(false)
    const built = acquisitionsBody(lead, deal, draft, choices)
    if (!built.ok) { setErrors(built.errors); return }
    setErrors({})
    if (built.body === null) { close(); return }
    mutation.mutate(built.body)
  }
  const fieldErrors = { ...(failure?.fields ?? {}), ...errors }

  const shown = (key: AcquisitionKey): string => {
    const v = acquisitionValue(lead, deal, key)
    if (key === 'deal_type') return deal.deal_type.label
    if (key === 'offer_pct') return percentText(v) ?? '—'
    if (key === 'under_contract_on') return calendarDate(v) ?? '—'
    return money(v)
  }
  /** The data-deal-field / data-lead-field name a row is found by (the price keeps the backend's variant name). */
  const attr = (key: AcquisitionKey) => (key === 'price' ? { 'data-deal-field': listing ? 'listed_at' : 'contract_price' }
    : ACQUISITION_FIELDS.find((f) => f.key === key)?.owner === 'deal' ? { 'data-deal-field': key } : { 'data-lead-field': key })

  return (
    <div className="mt-4 border-t border-line pt-3" data-testid="deal-acquisitions">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium">Acquisitions</h3>
        {canEdit && !open && <button type="button" className={smallButton} disabled={editing !== null} onClick={start} aria-label="Edit acquisitions">Edit</button>}
      </div>
      {!open || !draft ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {ACQUISITION_FIELDS.map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-muted">{f.label}</dt>
              <dd {...attr(f.key)}>{shown(f.key)}</dd>
            </div>
          ))}
          <dt className="text-muted">Under MAO</dt>
          <dd data-deal-field="under_mao">{money(deal.under_mao)}</dd>
        </dl>
      ) : (
        <form className="space-y-2" data-testid="acquisitions-form" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {ACQUISITION_FIELDS.map((f) => (
              <label key={f.key} className="block space-y-1 text-xs">
                <span className="text-muted">{f.label}</span>
                {f.kind === 'dealType' ? (
                  <select className={`${control} h-8`} value={draft.deal_type} aria-invalid={fieldErrors.deal_type ? true : undefined}
                    onChange={(e) => setDraft({ ...draft, deal_type: e.target.value })}>
                    {choices.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                ) : (
                  <input
                    className={`${control} h-8`} type={f.kind === 'date' ? 'date' : 'text'} inputMode={f.kind === 'date' ? undefined : 'decimal'}
                    value={draft[f.key]} aria-invalid={fieldErrors[f.key] ? true : undefined}
                    onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                  />
                )}
                {fieldErrors[f.key] && <span className="text-danger" data-error-for={f.key}>{fieldErrors[f.key]}</span>}
              </label>
            ))}
          </div>
          {conflict && <EditConflict testId="acquisitions-conflict" onReload={() => { close(); reload() }} />}
          <div className="flex justify-end gap-2">
            <button type="button" className={smallButton} onClick={close} disabled={mutation.isPending}>Cancel</button>
            <button type="submit" className={primaryButton} disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      )}
      {failure && !failure.fields && <p role="alert" className="mt-2 text-xs text-danger" data-testid="acquisitions-error">{failure.message}</p>}
    </div>
  )
}

function Dispositions({ lead, deal, canEdit, editing, setEditing }: SectionProps) {
  const open = editing === 'dispositions'
  const [draft, setDraft] = useState<DispositionsDraft | null>(null)
  const [baseline, setBaseline] = useState<Baseline<DispositionKey> | null>(null)
  const [conflict, setConflict] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({})
  const close = () => { setEditing(null); setDraft(null); setBaseline(null); setConflict(false); setErrors({}) }
  const { mutation, failure, setFailure, reload } = useDealSave<Parameters<typeof updateDeal>[4]>(
    lead, (cid, body) => updateDeal(apiClient.patch, cid, lead.id, deal.id, body), close,
  )
  const start = () => {
    setFailure(null); setErrors({}); setConflict(false)
    setDraft(dispositionsDraftOf(deal)); setBaseline(dispositionsBaselineOf(deal)); setEditing('dispositions')
  }
  const save = () => {
    if (!draft || !baseline) return
    if (dispositionsChangedSince(baseline, deal).length > 0) { setConflict(true); return }
    setConflict(false)
    const built = dispositionsBody(deal, draft)
    if (!built.ok) { setErrors(built.errors); return }
    setErrors({})
    if (built.body === null) { close(); return }
    mutation.mutate(built.body)
  }
  const fieldErrors = { ...(failure?.fields ?? {}), ...errors }

  return (
    <div className="mt-4 border-t border-line pt-3" data-testid="deal-dispositions">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium">Dispositions</h3>
        {canEdit && !open && <button type="button" className={smallButton} disabled={editing !== null} onClick={start} aria-label="Edit dispositions">Edit</button>}
      </div>
      {!open || !draft ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {DISPOSITION_FIELDS.map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-muted">{f.label}</dt>
              <dd data-deal-field={f.key}>{money(deal[f.key])}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <form className="space-y-2" data-testid="dispositions-form" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {DISPOSITION_FIELDS.map((f) => (
              <label key={f.key} className="block space-y-1 text-xs">
                <span className="text-muted">{f.label}</span>
                <input className={`${control} h-8`} inputMode="decimal" value={draft[f.key]} aria-invalid={fieldErrors[f.key] ? true : undefined}
                  onChange={(e) => setDraft({ ...draft, [f.key as DispositionKey]: e.target.value })} />
                {fieldErrors[f.key] && <span className="text-danger" data-error-for={f.key}>{fieldErrors[f.key]}</span>}
              </label>
            ))}
          </div>
          {conflict && <EditConflict testId="dispositions-conflict" onReload={() => { close(); reload() }} />}
          <div className="flex justify-end gap-2">
            <button type="button" className={smallButton} onClick={close} disabled={mutation.isPending}>Cancel</button>
            <button type="submit" className={primaryButton} disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      )}
      {failure && !failure.fields && <p role="alert" className="mt-2 text-xs text-danger" data-testid="dispositions-error">{failure.message}</p>}
    </div>
  )
}
