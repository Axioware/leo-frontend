import { InfoCallout } from '@/components/admin/InfoCallout'
import { BusinessInfoForm } from '@/components/settings/BusinessInfoForm'
import { LinksSection, LogoSection, NameInTexts, WizardSection } from '@/components/settings/BusinessOtherSections'
import { HoursTimeZoneForm } from '@/components/settings/HoursTimeZoneForm'

export default function BusinessTab({ sub }: { sub: string }) {
  return (
    <>
      <InfoCallout variant="success">Everything's on file. Texting registration uses these details; nothing is submitted in the demo.</InfoCallout>
      {sub === 'texts' ? <NameInTexts /> : sub === 'logo' ? <LogoSection /> : sub === 'hours' ? <HoursTimeZoneForm /> : sub === 'links' ? <LinksSection /> : sub === 'wizard' ? <WizardSection /> : <BusinessInfoForm />}
      <p className="text-[10.5px] text-muted-2">Workspace: Atlas Homes · ID demo-0001 (read-only)</p>
    </>
  )
}
