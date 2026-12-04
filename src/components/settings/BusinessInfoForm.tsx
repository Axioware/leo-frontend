import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { DirtyGuard } from '@/components/admin/DirtyGuard'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { FormField, inputCls } from '@/components/forms/FormField'
import { useSettingsStore, type BusinessValues } from '@/stores/settings.store'

const url = z.string().refine((v) => v === '' || v.startsWith('https://'), 'Must start with https://')
const schema = z.object({
  legalName: z.string().trim().min(1, 'Required'), dba: z.string(), ein: z.string().regex(/^\d{2}-\d{7}$/, 'Use the format 00-0000000'), type: z.string(), website: url, complianceEmail: z.email('Enter a valid email'), hosted: z.boolean(),
  privacy: url, terms: url, smsTerms: url, leadForm: url, street: z.string(), city: z.string(), state: z.string(), zip: z.string(), repFirst: z.string(), repLast: z.string(), repEmail: z.string().refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email'),
  repPhone: z.string().trim().min(7, 'Phone is required'), repTitle: z.string(), repPosition: z.string(),
})

export function BusinessInfoForm() {
  const business = useSettingsStore((s) => s.business)
  const patch = useSettingsStore((s) => s.patch)
  const { register, handleSubmit, watch, setValue, reset, formState: { errors, isDirty } } = useForm<BusinessValues>({ resolver: zodResolver(schema), values: business })
  const f = (k: keyof BusinessValues, label: string, hint?: string) => <FormField label={label} error={errors[k]?.message as string | undefined} hint={hint}><input aria-label={label} {...register(k as never)} className={inputCls} /></FormField>
  const save = handleSubmit((v) => { patch({ business: v }); reset(v) })
  return (
    <div className="space-y-4">
      <DirtyGuard dirty={isDirty} />
      <SettingsCard title="Business information" description="Everything's on file. Carriers use this to register your texting.">
        <div className="grid gap-3 sm:grid-cols-2">{f('legalName', 'Legal business name')}{f('dba', 'Doing business as')}{f('ein', 'EIN', 'Demo format: 00-0000000')}
          <FormField label="Business type"><select aria-label="Business type" {...register('type')} className={inputCls}>{['LLC', 'Corporation', 'Sole proprietor', 'Partnership'].map((t) => <option key={t}>{t}</option>)}</select></FormField>{f('website', 'Website')}{f('complianceEmail', 'Compliance contact email *')}</div>
        <p className="text-eyebrow">Website compliance links</p>
        <ToggleRow label="We built and host our website" checked={watch('hosted')} onChange={(b) => setValue('hosted', b, { shouldDirty: true })} />
        <div className="grid gap-3 sm:grid-cols-2">{f('privacy', 'Privacy policy URL')}{f('terms', 'Terms of use URL')}{f('smsTerms', 'SMS terms URL')}{f('leadForm', 'Lead form page URL')}</div>
        <p className="text-eyebrow">Business address</p><div className="grid gap-3 sm:grid-cols-4"><div className="sm:col-span-2">{f('street', 'Street')}</div>{f('city', 'City')}<div className="grid grid-cols-2 gap-2">{f('state', 'State')}{f('zip', 'ZIP')}</div></div>
        <p className="text-eyebrow">Authorized representative</p><div className="grid gap-3 sm:grid-cols-2">{f('repFirst', 'First name')}{f('repLast', 'Last name')}{f('repEmail', 'Email')}{f('repPhone', 'Phone *')}{f('repTitle', 'Title')}
          <FormField label="Position"><select aria-label="Position" {...register('repPosition')} className={inputCls}>{['Owner', 'CEO', 'Director', 'Manager'].map((t) => <option key={t}>{t}</option>)}</select></FormField></div>
      </SettingsCard>
      <SaveBar dirty={isDirty} onSave={() => void save()} label="Save business info" sticky />
    </div>
  )
}
