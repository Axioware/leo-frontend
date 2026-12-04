import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { AtAGlance } from '@/components/setup/AtAGlance'
import { PhaseCard } from '@/components/setup/PhaseCard'
import { SavedForLater } from '@/components/setup/SavedForLater'
import { SetupHero } from '@/components/setup/SetupHero'
import { SetupSidebar } from '@/components/setup/SetupSidebar'
import { firstIncomplete, phaseSummary } from '@/components/setup/setupSelectors'
import { StepWizardDialog } from '@/components/setup/StepWizardDialog'
import { useSetupStore } from '@/stores/setup.store'
import type { SetupStep } from '@/types/admin'

export default function SetupPage() {
  const steps = useSetupStore((s) => s.steps)
  const resume = useSetupStore((s) => s.resume)
  const [queue, setQueue] = useState<SetupStep[]>([])
  const done = steps.filter((s) => s.done).length
  const openQueue = (q: SetupStep[]) => { if (q.length) setQueue(q) }
  const next = firstIncomplete(steps)
  return (
    <PageContainer>
      <PageBand icon={ListChecks} eyebrow="Atlas" title="Setup" subtitle="Everything setup covers, and where each one lives afterwards." actions={<><SimulatedBadge /><Link to="/leaderboard" className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10">Back to the app</Link></>} />
      <div className="flex flex-col lg:flex-row">
        <SetupSidebar steps={steps} onOpenGroup={(g) => openQueue(steps.filter((s) => s.group === g))} />
        <div className="min-w-0 flex-1 space-y-6 p-4 sm:p-6">
          <SetupHero done={done} total={steps.length} saved={steps.filter((s) => s.saved && !s.done).length} onContinue={() => openQueue(next ? steps.filter((s) => s.group === next.group && !s.done) : [])} />
          <div className="grid gap-3 md:grid-cols-[repeat(3,minmax(0,1fr))]">{phaseSummary(steps).map((p) => <PhaseCard key={p.phase} {...p} />)}</div>
          <SavedForLater onResume={(id) => { resume(id); openQueue(steps.filter((s) => s.id === id)) }} />
          <AtAGlance steps={steps} />
        </div>
      </div>
      <StepWizardDialog open={queue.length > 0} onOpenChange={(o) => !o && setQueue([])} queue={queue} />
    </PageContainer>
  )
}
