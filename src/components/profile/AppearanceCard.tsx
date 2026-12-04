import { SettingsCard } from '@/components/admin/SettingsCard'
import { RadioCardGroup } from '@/components/admin/RadioCardGroup'
import { ToggleRow } from '@/components/admin/ToggleRow'
import { useProfileStore } from '@/stores/profile.store'
import { useUiStore } from '@/stores/ui.store'

export function AppearanceCard() {
  const theme = useUiStore((s) => s.theme)
  const toggleTheme = useUiStore((s) => s.toggleTheme)
  const presentation = useUiStore((s) => s.presentationMode)
  const togglePresentation = useUiStore((s) => s.togglePresentationMode)
  const density = useProfileStore((s) => s.density)
  const patch = useProfileStore((s) => s.patch)
  return (
    <SettingsCard title="Appearance">
      <RadioCardGroup label="Theme" value={theme} onChange={(t) => { if (t !== theme) toggleTheme() }} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
      <RadioCardGroup label="Density" value={density} onChange={(d) => patch({ density: d })} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} />
      <ToggleRow label="Presentation mode" description="Hides phone numbers and emails for screen sharing." checked={presentation} onChange={() => togglePresentation()} />
    </SettingsCard>
  )
}
