import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import {
  blockedFields, blockedMessage, buildForm, fieldLabel, fieldMessage, formFor, isPick, isRequired, isShown, localErrors, needsOptionReload, optionsFor, presetValues, sanitizeValues,
  changeValue, withoutRefusedOptions, type FieldErrors, type FormValues,
} from '@/lib/move-forms'
import { boardKeys, classifyBoardFailure, shouldRetryBoardRead } from '@/lib/board-view'
import { cn } from '@/lib/utils'
import { apiClient } from '@/services/api/client'
import { fetchMoveForms } from '@/services/api/moveForms'
import type { MoveFormSubmission } from '@/types/api/lead'
import type { MoveFormField } from '@/types/api/moveForms'

/** What became of a submission, as the board page reports it back to the dialog. */
export type GatedSubmitResult =
  /** The move started (moved, changed, unresolved, or refused for a reason the board reports): the page closes the dialog. */
  | { kind: 'done' }
  /** The form was refused: stay open, show the field errors (and `message` when no field explains it). */
  | { kind: 'refused'; errors: FieldErrors; message: string | null }

interface GatedMoveDialogProps {
  companyId: string
  gateKey: string
  /** The LEO-observed title ("Move to Cancelled", "Move to Nurture"; see dialogTitle). */
  title: string
  leadNumber: number
  targetName: string
  /** The destination stage's key: a Dead move into Sold / Not Selling opens with that reason chosen (presetValues). */
  targetKey?: string
  onCancel: () => void
  onSubmit: (form: MoveFormSubmission) => Promise<GatedSubmitResult>
}

const control = 'w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand aria-invalid:border-danger'

/**
 * D2.2c: the form a gated move needs, built from the backend's definitions (GET move-forms/, read
 * fresh every time the dialog opens). Nothing is sent while a required field is empty; the button
 * stays enabled and says what is missing. Opening and cancelling change nothing on the board: the
 * move starts only when the page's `onSubmit` sends it. Field wording is neutral: LEO's validation
 * messages are unknown.
 *
 * D2.2c-4: the same dialog is the Under Contract hand-off ("Move to Under Contract"): the deal type
 * (the company's enabled types, in their order), the amounts and dates of the chosen type's variant
 * (Retail Listing: "Listed at" / "Listing agreement sent on"), the projected fee, Dispo and TC (only
 * the members the server would accept; the company's defaults preselected when still offered) and
 * an optional note. Every rule comes from the definition (lib/move-forms.ts).
 */
export function GatedMoveDialog({ companyId, gateKey, title, leadNumber, targetName, targetKey, onCancel, onSubmit }: GatedMoveDialogProps) {
  const ids = useId()
  const defs = useQuery({
    queryKey: boardKeys.moveForms(companyId),
    queryFn: ({ signal }) => fetchMoveForms(apiClient.get, companyId, signal),
    staleTime: 0,
    retry: shouldRetryBoardRead,
  })
  const form = formFor(defs.data, gateKey)
  // null until the first change: until then the form shows its preset values (presetValues).
  const [raw, setRaw] = useState<FormValues | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const values = form ? sanitizeValues(form, raw ?? presetValues(gateKey, form, targetKey)) : raw ?? {}
  // Required choices with nothing to choose (L1): explained at form level, and nothing is sent.
  const blocked = form ? blockedFields(form, values) : []
  const blockedId = `${ids}-blocked`

  const change = (field: MoveFormField, value: string) => {
    if (!form) return
    setRaw(changeValue(form, values, field.name, value))
    setErrors((e) => {
      const next = { ...e }
      delete next[field.name]
      return next
    })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form || submitting) return
    const local = localErrors(form, values)
    if (blocked.length > 0 || Object.keys(local).length > 0) {
      setErrors(local)
      // A required field that is not shown can't show its own error: say so at form level, so
      // pressing the button never does nothing silently (the blocked message covers its own case).
      const hidden = Object.keys(local).some((name) => !form.fields.some((f) => f.name === name && isShown(form, f, values)))
      setFormError(blocked.length === 0 && hidden ? "Some required choices are unavailable, so this move can't be completed." : null)
      return
    }
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    const result = await onSubmit(buildForm(gateKey, form, values))
    if (result.kind === 'done') return // the page closes the dialog
    setSubmitting(false)
    const shownFields = new Set(form.fields.map((f) => f.name))
    const explained = Object.keys(result.errors).some((n) => shownFields.has(n))
    setErrors(result.errors)
    setRaw(withoutRefusedOptions(form, values, result.errors))
    setFormError(explained ? null : result.message ?? "The form wasn't accepted, so the lead was not moved.")
    if (needsOptionReload(result.errors) || !explained) void defs.refetch()
  }

  let body: React.ReactNode
  if (defs.isPending) {
    body = <p role="status" className="text-xs text-muted">Loading the form…</p>
  } else if (defs.isError) {
    const failure = classifyBoardFailure(defs.error)
    body = (
      <div role="alert" className="space-y-2 text-xs">
        <p className="text-danger">The form couldn't be loaded.{failure.kind === 'error' ? ` ${failure.message}` : ''}</p>
        <button type="button" onClick={() => void defs.refetch()} className="h-8 rounded-lg border border-line px-3 hover:bg-ink/10">Try again</button>
      </div>
    )
  } else if (!form) {
    body = <p role="alert" className="text-xs text-danger">This move's form isn't available, so the lead can't be moved here.</p>
  } else {
    body = form.fields.filter((f) => isShown(form, f, values)).map((field) => {
      const id = `${ids}-${field.name}`
      const errorId = `${id}-error`
      const code = errors[field.name]
      const required = isRequired(form, field, values)
      const common = {
        id, 'aria-invalid': code ? true : undefined, 'aria-describedby': code ? errorId : undefined, 'aria-required': required || undefined,
        disabled: submitting,
      }
      return (
        <div key={field.name} className="space-y-1" data-field={field.name}>
          <label htmlFor={id} className="text-eyebrow">{fieldLabel(field.name)}{required && ' (required)'}</label>
          {isPick(field) ? (
            <select {...common} value={values[field.name] ?? ''} onChange={(e) => change(field, e.target.value)} className={cn(control, 'h-9')}>
              <option value="">{field.type === 'member' ? 'Choose a member…' : 'Choose…'}</option>
              {optionsFor(form, field, values).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          ) : field.type === 'decimal' ? (
            <input {...common} type="text" inputMode="decimal" autoComplete="off" placeholder="0.00" value={values[field.name] ?? ''} onChange={(e) => change(field, e.target.value)} className={cn(control, 'h-9')} />
          ) : field.type === 'date' ? (
            <input {...common} type="date" value={values[field.name] ?? ''} onChange={(e) => change(field, e.target.value)} className={cn(control, 'h-9')} />
          ) : (
            <Textarea {...common} value={values[field.name] ?? ''} onChange={(e) => change(field, e.target.value)} rows={3} className={cn(control, 'py-2')} />
          )}
          {code && <p id={errorId} role="alert" className="text-[11px] text-danger">{fieldMessage(field, code)}</p>}
        </div>
      )
    })
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !submitting) onCancel() }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md" data-testid="gated-move-dialog" data-gate={gateKey}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Lead #{leadNumber} to {targetName}.</DialogDescription>
        <form onSubmit={submit} className="space-y-3" noValidate>
          {body}
          {blocked.length > 0 && (
            <p id={blockedId} role="alert" className="text-[11px] text-danger" data-testid="gated-move-blocked">{blockedMessage(blocked)}</p>
          )}
          {formError && <p role="alert" className="text-[11px] text-danger" data-testid="gated-move-error">{formError}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onCancel} disabled={submitting} className="h-9 rounded-lg border border-line bg-surface px-4 text-xs hover:bg-ink/10 disabled:opacity-60">Cancel</button>
            <button type="submit" disabled={!form || submitting} aria-busy={submitting} aria-describedby={blocked.length > 0 ? blockedId : undefined} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-60">
              {submitting ? 'Moving…' : 'Move lead'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
