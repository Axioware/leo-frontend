import { useEffect, useState } from 'react'
import { SaveBar } from '@/components/admin/SaveBar'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { inputCls } from '@/components/forms/FormField'
import { useProfileStore } from '@/stores/profile.store'

export function ProfileInfoCard() {
  const saved = useProfileStore((s) => s.info)
  const patch = useProfileStore((s) => s.patch)
  const [d, setD] = useState(saved)
  const [photo, setPhoto] = useState<string | null>(null)
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])
  const emailOk = /^\S+@\S+\.\S+$/.test(d.email)
  return (
    <div className="space-y-4"><SettingsCard title="Your information">
      <div className="flex items-center gap-4"><span className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-lg font-medium">{photo ? <img src={photo} alt="Your photo preview" className="size-full object-cover" /> : d.name.split(' ').map((p) => p[0]).join('')}</span><label className="cursor-pointer rounded-lg border border-line px-3 py-2 text-xs">Change photo<input type="file" accept="image/*" hidden aria-label="Change photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)) }} /></label></div>
      <label className="block space-y-1 text-xs"><span className="text-eyebrow">Name</span><input aria-label="Name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className={inputCls} /></label>
      <label className="block space-y-1 text-xs"><span className="text-eyebrow">Email</span><input aria-label="Email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value })} className={inputCls} />{!emailOk && <span role="alert" className="text-danger">Enter a valid email</span>}</label></SettingsCard>
      <SaveBar dirty={JSON.stringify(d) !== JSON.stringify(saved)} disabled={!emailOk || !d.name.trim()} onSave={() => patch({ info: d })} /></div>
  )
}
