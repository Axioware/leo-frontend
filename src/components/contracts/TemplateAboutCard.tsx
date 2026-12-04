import { Controller, type UseFormReturn } from 'react-hook-form'
import { FormField, inputCls } from '@/components/forms/FormField'
import { MergeFieldTextarea } from '@/components/forms/MergeFieldTextarea'
import { fileNameTokens, renderFileName, type TemplateFormValues } from '@/components/contracts/templateSchema'
import { Card } from '@/components/ui-shared/Card'
import { kindLabels, roleOptions } from '@/mocks/records'
import type { ContractKind } from '@/types/records'
import { cn } from '@/lib/utils'

const toggleCard = (on: boolean) => cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs', on ? 'border-brand bg-brand/10' : 'border-line')

export function TemplateAboutCard({ form }: { form: UseFormReturn<TemplateFormValues> }) {
  const { register, control, watch, formState: { errors } } = form
  const name = watch('fileNameTemplate')
  const seller = watch('sellerName')
  return (
    <Card className="space-y-4">
      <h2 className="text-sm font-semibold">About this template</h2>
      <FormField label="Name" hint="What your team picks when sending." error={errors.name?.message}><input aria-label="Name" {...register('name')} className={inputCls} /></FormField>
      <FormField label="Kind"><select aria-label="Kind" {...register('kind')} className={inputCls}>{(Object.keys(kindLabels) as ContractKind[]).map((k) => <option key={k} value={k}>{kindLabels[k]}</option>)}</select></FormField>
      <FormField label="File name" error={errors.fileNameTemplate?.message} hint={`Saved as: ${renderFileName(name)} (Preliminary).pdf`}>
        <Controller control={control} name="fileNameTemplate" render={({ field }) => <MergeFieldTextarea single label="File name" value={field.value} onChange={field.onChange} items={[...fileNameTokens]} className="h-9 w-full resize-none rounded-lg border border-line bg-paper px-3 py-2 text-xs outline-none focus-visible:border-brand" />} />
      </FormField>
      <FormField label="Seller-facing name" hint={`Sellers see: ${seller.trim() ? renderFileName(seller) : renderFileName(name)}`}><input aria-label="Seller-facing name" placeholder="Blank mirrors the file name" {...register('sellerName')} className={inputCls} /></FormField>
      <FormField label="Sellers on this contract" hint="Each seller after the first can be turned off when you send."><select aria-label="Sellers on this contract" {...register('maxSellers', { valueAsNumber: true })} className={inputCls}><option value={1}>1 seller</option><option value={2}>Up to 2 sellers</option><option value={3}>Up to 3 sellers</option></select></FormField>
      <FormField label="Who else signs" hint="Each signs in their own spot, so Atlas can tell the signatures apart.">
        <Controller control={control} name="extraRoles" render={({ field }) => (
          <div className="grid gap-1.5 sm:grid-cols-2">{roleOptions.map((r) => <label key={r} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs"><input type="checkbox" checked={field.value.includes(r)} onChange={() => field.onChange(field.value.includes(r) ? field.value.filter((x) => x !== r) : [...field.value, r])} className="accent-[var(--brand-strong)]" />{r}</label>)}</div>
        )} />
      </FormField>
      <FormField label="Show it on"><select aria-label="Show it on" {...register('showOn')} className={inputCls}><option>Every deal</option><option>Wholesale deals only</option><option>Novation deals only</option><option>Acquisitions pipeline only</option></select></FormField>
      <Controller control={control} name="requiresSignature" render={({ field }) => (
        <label className={toggleCard(field.value)}><input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="mt-0.5 accent-[var(--brand-strong)]" /><span><b>Does this document require signatures?</b><span className="block text-muted">Yes: from a deal, Generate document fills it and sends it out for signature.</span></span></label>
      )} />
      <Controller control={control} name="movesToUnderContract" render={({ field }) => (
        <label className={toggleCard(field.value)}><input type="checkbox" checked={field.value} onChange={(e) => field.onChange(e.target.checked)} className="mt-0.5 accent-[var(--brand-strong)]" /><span><b>Move the deal to Under Contract when everyone has signed</b><span className="block text-muted">When the last signer signs, the deal moves on its own and the team is notified. Turn it off for addenda and invoices.</span></span></label>
      )} />
    </Card>
  )
}
