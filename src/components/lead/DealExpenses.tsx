import { useId, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { useCan } from '@/hooks/useCan'
import {
  EXPENSE_CATEGORIES, EXPENSE_NOTE_MAX, amountFromPercent, categoryLabel, checkDraft, classifyExpenseFailure, closingCostsSuggestion, createBody,
  draftOf, emptyDraft, expenseFigures, moneyText, parsePercent, percentHelperOf, updateBody, type ExpenseDraft, type ExpenseFailure,
} from '@/lib/deal-expenses'
import { reloadLead } from '@/lib/lead-detail'
import { beginLeadWrite, type LeadWrite } from '@/lib/lead-writes'
import { apiClient } from '@/services/api/client'
import { addExpense, deleteExpense, updateExpense } from '@/services/api/expenses'
import { useAuthStore } from '@/stores/auth.store'
import { useUiStore } from '@/stores/ui.store'
import type { CurrentDeal, DealExpense, ExpenseCategory, LeadDetail } from '@/types/api/lead'

const control = 'w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand aria-invalid:border-danger'
const smallButton = 'h-7 rounded-md border border-line px-2.5 text-[11px] hover:bg-ink/10 disabled:opacity-50'
const primaryButton = 'h-7 rounded-md bg-brand-strong px-2.5 text-[11px] font-medium text-white disabled:opacity-50'

type Editing = { mode: 'add' } | { mode: 'edit'; expense: DealExpense } | null

/**
 * D2.3b-2: the current Deal's Expenses and Profit on the API Lead Detail page.
 *
 *   - Figures: the expenses, total and Profit come from the lead detail (no separate expenses read).
 *     The total and Profit are the server's; Profit is "—" when the deal has no revenue.
 *   - Writes (leads.edit): POST / PATCH / DELETE .../deals/{deal_id}/expenses/; each is sent once and
 *     answers the full lead detail, which reaches the cached lead through lib/lead-writes.ts (it
 *     is ordered against tag and deal writes to the same lead).
 *     PATCH and DELETE carry the expense's own version.
 *   - Any deal status (open, cancelled, closed) can be edited [LEO].
 *   - A refusal showing the figures are out of date (version conflict, deal no longer current, expense
 *     gone) reads the lead again; every failure is reported, none is swallowed.
 */
export function DealExpenses({ lead, deal }: { lead: LeadDetail; deal: CurrentDeal }) {
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const queryClient = useQueryClient()
  const canEdit = useCan('leads.edit')
  const [editing, setEditing] = useState<Editing>(null)
  const [failure, setFailure] = useState<ExpenseFailure | null>(null)
  const [deleting, setDeleting] = useState<DealExpense | null>(null)
  const figures = expenseFigures(deal)

  const onFailure = (error: unknown) => {
    const f = classifyExpenseFailure(error)
    setFailure(f)
    useUiStore.getState().showToast(f.message)
    if (f.reload && companyId) {
      void reloadLead(queryClient, companyId, lead.id)
      setEditing(null)
    }
  }
  const onWritten = (write: LeadWrite | null, detail: LeadDetail, message: string) => {
    write?.answered(detail)
    setFailure(null)
    setEditing(null)
    useUiStore.getState().showToast(message)
  }

  const begin = () => ({ write: companyId ? beginLeadWrite(queryClient, companyId, lead.id) : null })
  const save = useMutation({
    onMutate: begin,
    mutationFn: async (draft: ExpenseDraft) => {
      if (!companyId) throw new Error('No workspace selected.')
      const checked = checkDraft(draft)
      if (!checked.ok) throw new DraftError(checked.errors)
      if (editing?.mode === 'edit') {
        const body = updateBody(editing.expense, draft, checked.amount, checked.note)
        if (!body) return null
        return updateExpense(apiClient.patch, companyId, lead.id, deal.id, editing.expense.id, body)
      }
      return addExpense(apiClient.post, companyId, lead.id, deal.id, createBody(draft, checked.amount, checked.note))
    },
    onSuccess: (detail, _draft, ctx) => {
      if (detail === null) { ctx.write?.abandoned(); setEditing(null); setFailure(null); return }
      onWritten(ctx.write, detail, editing?.mode === 'edit' ? 'Expense updated.' : 'Expense added.')
    },
    onError: (error, _draft, ctx) => {
      ctx?.write?.abandoned()
      if (error instanceof DraftError) { setFailure({ message: 'Check the highlighted fields.', reload: false, fields: error.fields }); return }
      onFailure(error)
    },
  })
  const remove = useMutation({
    onMutate: begin,
    mutationFn: (expense: DealExpense) => {
      if (!companyId) throw new Error('No workspace selected.')
      return deleteExpense(apiClient.delete, companyId, lead.id, deal.id, expense.id, expense.version)
    },
    onSuccess: (detail, _expense, ctx) => onWritten(ctx.write, detail, 'Expense deleted.'),
    onError: (error, _expense, ctx) => { ctx?.write?.abandoned(); onFailure(error) },
  })
  const busy = save.isPending || remove.isPending
  const editable = canEdit && figures.supported

  return (
    <div className="mt-4 border-t border-line pt-3" data-testid="deal-expenses">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium">Expenses</h3>
        <span className="text-xs" data-testid="expenses-total">{moneyText(figures.total)}</span>
      </div>

      {!figures.supported ? <p className="text-xs text-muted">Expenses are not available yet.</p> : figures.expenses.length === 0 ? (
        <p className="text-xs text-muted" data-testid="expenses-empty">None yet</p>
      ) : (
        <ul className="space-y-1">
          {figures.expenses.map((expense) => (
            editing?.mode === 'edit' && editing.expense.id === expense.id ? (
              <li key={expense.id}>
                <ExpenseForm
                  key={`edit-${expense.id}-${expense.version}`} deal={deal} initial={draftOf(expense)} submitLabel="Save" pending={save.isPending}
                  fieldErrors={failure?.fields} onCancel={() => { setEditing(null); setFailure(null) }} onSubmit={(d) => save.mutate(d)}
                />
              </li>
            ) : (
              <li key={expense.id} className="flex items-start justify-between gap-2 text-xs" data-expense-id={expense.id}>
                <div className="min-w-0">
                  <p data-expense-field="category">{expense.category_label || categoryLabel(expense.category)}</p>
                  {expense.note && <p className="whitespace-pre-line break-words text-muted" data-expense-field="note">{expense.note}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span data-expense-field="amount">{moneyText(expense.amount)}</span>
                  {editable && (
                    <>
                      <button type="button" className={smallButton} disabled={busy || editing !== null} onClick={() => { setFailure(null); setEditing({ mode: 'edit', expense }) }} aria-label={`Edit ${categoryLabel(expense.category)} expense`}>Edit</button>
                      <button type="button" className={smallButton} disabled={busy || editing !== null} onClick={() => setDeleting(expense)} aria-label={`Delete ${categoryLabel(expense.category)} expense`}>Delete</button>
                    </>
                  )}
                </div>
              </li>
            )
          ))}
        </ul>
      )}

      {editing?.mode === 'add' ? (
        <div className="mt-2">
          <ExpenseForm
            key="add" deal={deal} initial={emptyDraft()} submitLabel="Add expense" pending={save.isPending}
            fieldErrors={failure?.fields} onCancel={() => { setEditing(null); setFailure(null) }} onSubmit={(d) => save.mutate(d)}
          />
        </div>
      ) : editable && (
        <button type="button" className={`${smallButton} mt-2`} disabled={busy || editing !== null} onClick={() => { setFailure(null); setEditing({ mode: 'add' }) }}>+ Add</button>
      )}

      {failure && !failure.fields && <p role="alert" className="mt-2 text-xs text-danger" data-testid="expense-error">{failure.message}</p>}

      <dl className="mt-3 grid grid-cols-2 gap-x-4 text-xs">
        <dt className="font-medium">Profit</dt>
        <dd data-deal-field="profit" className={figures.profit?.startsWith('-') ? 'text-danger' : undefined}>{moneyText(figures.profit)}</dd>
      </dl>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => { if (!open) setDeleting(null) }}
        title="Delete expense?"
        description={deleting ? `${categoryLabel(deleting.category)} · ${moneyText(deleting.amount)} will be removed from this deal.` : ''}
        confirmLabel="Delete"
        onConfirm={() => { if (deleting) { setFailure(null); remove.mutate(deleting) } }}
      />
    </div>
  )
}

/** A draft that failed the local check: shown on the form, nothing sent. */
class DraftError extends Error {
  readonly fields: { amount?: string; note?: string }
  constructor(fields: { amount?: string; note?: string }) {
    super('Check the highlighted fields.')
    this.fields = fields
  }
}

interface FormProps {
  deal: CurrentDeal
  initial: ExpenseDraft
  submitLabel: string
  pending: boolean
  fieldErrors?: { category?: string; amount?: string; note?: string }
  onCancel: () => void
  onSubmit: (draft: ExpenseDraft) => void
}

/**
 * The inline Add / Edit form: Category, Amount (required), Note. For Closing costs and Commission an
 * optional percentage of the Buyer price fills Amount (the percentage is never sent); Closing costs
 * also suggests 2% of the contract price. A typed amount is kept until a helper is used.
 */
function ExpenseForm({ deal, initial, submitLabel, pending, fieldErrors, onCancel, onSubmit }: FormProps) {
  const id = useId()
  const [draft, setDraft] = useState<ExpenseDraft>(initial)
  const [percent, setPercent] = useState('')
  const helper = percentHelperOf(draft.category)
  const buyerPrice = deal.buyer_price ?? null
  const parsedPercent = parsePercent(percent)
  const fromPercent = helper ? amountFromPercent(buyerPrice, parsedPercent) : null
  const suggestion = draft.category === 'closing_costs' ? closingCostsSuggestion(deal.contract_price) : null

  const changePercent = (value: string) => {
    setPercent(value)
    const amount = amountFromPercent(buyerPrice, parsePercent(value))
    if (amount !== null) setDraft((d) => ({ ...d, amount: amount.replace(/\.00$/, '') }))
  }

  return (
    <form
      className="space-y-2 rounded-lg border border-line p-2.5"
      data-testid="expense-form"
      noValidate
      onSubmit={(e) => { e.preventDefault(); onSubmit(draft) }}
    >
      <label className="block space-y-1 text-xs">
        <span className="text-muted">Category</span>
        <select
          id={`${id}-category`} className={`${control} h-8`} value={draft.category} aria-invalid={fieldErrors?.category ? true : undefined}
          onChange={(e) => { setDraft((d) => ({ ...d, category: e.target.value as ExpenseCategory })); setPercent('') }}
        >
          {EXPENSE_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
        {fieldErrors?.category && <span className="text-danger">{fieldErrors.category}</span>}
      </label>

      {helper && (
        <div className="space-y-1 text-xs" data-testid="expense-percent-helper">
          <label className="block space-y-1">
            <span className="text-muted">Percent of buyer price (optional)</span>
            <input
              className={`${control} h-8`} inputMode="decimal" value={percent} disabled={buyerPrice === null}
              placeholder={buyerPrice === null ? 'Set the buyer price first' : 'e.g. 3'} onChange={(e) => changePercent(e.target.value)}
            />
          </label>
          {buyerPrice === null && <p className="text-muted">No buyer price on this deal, so the amount can’t be calculated from a percentage.</p>}
          {buyerPrice !== null && percent.trim() !== '' && parsedPercent === null && <p className="text-danger">Enter the percentage as a number, like 3 or 2.5.</p>}
          {fromPercent !== null && <p className="text-muted" data-testid="expense-percent-amount">{percent.trim()}% of {moneyText(buyerPrice)} = {moneyText(fromPercent)}</p>}
          {draft.category === 'closing_costs' && (suggestion !== null ? (
            <p className="text-muted" data-testid="expense-closing-suggestion">
              Suggested: {moneyText(suggestion)} (2% of the contract price){' '}
              <button type="button" className="underline" onClick={() => { setPercent(''); setDraft((d) => ({ ...d, amount: suggestion.replace(/\.00$/, '') })) }}>Use</button>
            </p>
          ) : <p className="text-muted">No contract price on this deal, so there is no suggested amount.</p>)}
        </div>
      )}

      <label className="block space-y-1 text-xs">
        <span className="text-muted">Amount</span>
        <input
          className={`${control} h-8`} inputMode="decimal" aria-required="true" value={draft.amount} placeholder="0.00" aria-invalid={fieldErrors?.amount ? true : undefined}
          onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
        />
        {fieldErrors?.amount && <span className="text-danger" data-testid="expense-amount-error">{fieldErrors.amount}</span>}
      </label>

      <label className="block space-y-1 text-xs">
        <span className="text-muted">Note (optional)</span>
        <textarea
          className={`${control} min-h-14 py-1.5`} value={draft.note} maxLength={EXPENSE_NOTE_MAX} aria-invalid={fieldErrors?.note ? true : undefined}
          onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
        />
        {fieldErrors?.note && <span className="text-danger">{fieldErrors.note}</span>}
      </label>

      <div className="flex justify-end gap-2">
        <button type="button" className={smallButton} onClick={onCancel} disabled={pending}>Cancel</button>
        <button type="submit" className={primaryButton} disabled={pending}>{pending ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  )
}
