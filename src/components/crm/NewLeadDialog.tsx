import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { vendors } from '@/mocks/management/channels'
import { acqReps } from '@/mocks/management/people'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'

const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().optional(), phone: z.string().optional(), email: z.union([z.literal(''), z.email('Enter a valid email')]).optional(),
  address: z.string().optional(), city: z.string().optional(), state: z.string().optional(), zip: z.string().optional(),
  vendor: z.string(), assignTo: z.string(), asking: z.string().optional(),
})
type Form = z.infer<typeof schema>

const input = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand'
const money = (v: string) => { const d = v.replace(/\D/g, ''); return d ? Number(d).toLocaleString('en-US') : '' }

export function NewLeadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const addLead = useCrmStore((s) => s.addLead)
  const toast = useUiStore((s) => s.showToast)
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { firstName: '', vendor: 'None', assignTo: '', asking: '' } })
  const close = (o: boolean) => { onOpenChange(o); if (!o) reset() }
  const submit = handleSubmit((v) => {
    const asking = v.asking ? Number(v.asking.replace(/\D/g, '')) : null
    addLead({ ...v, assignTo: v.assignTo || undefined, asking })
    toast('Lead created')
    close(false)
    window.setTimeout(() => useCrmStore.getState().setHighlight(null), 2200)
  })
  const field = (name: keyof Form, label: string, placeholder?: string) => (
    <label className="block space-y-1"><span className="text-eyebrow">{label}</span><input {...register(name)} placeholder={placeholder} className={input} />{errors[name] && <span className="text-[10px] text-danger">{errors[name]?.message as string}</span>}</label>
  )
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>New Lead</DialogTitle>
        <DialogDescription>Adds a lead to New Leads. Nothing is sent.</DialogDescription>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">{field('firstName', 'First name *')}{field('lastName', 'Last name')}{field('phone', 'Phone', '(555) 123-4567')}{field('email', 'Email')}</div>
          {field('address', 'Property address', '123 Main St')}
          <div className="grid gap-3 sm:grid-cols-3">{field('city', 'City')}{field('state', 'State')}{field('zip', 'Zip')}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1"><span className="text-eyebrow">Vendor</span><select {...register('vendor')} className={input}><option>None</option>{vendors.map((v) => <option key={v.name}>{v.name}</option>)}</select></label>
            <label className="block space-y-1"><span className="text-eyebrow">Assign to</span><select {...register('assignTo')} className={input}><option value="">Unassigned</option>{acqReps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
          </div>
          <label className="block space-y-1"><span className="text-eyebrow">Asking price</span><input value={watch('asking') ?? ''} onChange={(e) => setValue('asking', money(e.target.value))} placeholder="450,000" inputMode="numeric" className={input} /></label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => close(false)} className="h-9 rounded-lg border border-line bg-surface px-4 text-xs hover:bg-ink/10">Cancel</button>
            <button type="submit" className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Create lead</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
