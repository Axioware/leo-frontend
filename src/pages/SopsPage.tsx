import { useMemo, useState } from 'react'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { SopEmptyState } from '@/components/sops/SopEmptyState'
import { SopSidebar } from '@/components/sops/SopSidebar'
import { SopViewer } from '@/components/sops/SopViewer'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useSopsStore } from '@/stores/sops.store'
import type { SopCategory } from '@/types/records'

export default function SopsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { connected, sops } = useSopsStore()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [term, setTerm] = useState('')
  const [category, setCategory] = useState<SopCategory | null>(null)
  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase()
    return sops.filter((s) => (!category || s.category === category) && (!q || `${s.title} ${s.category} ${s.body}`.toLowerCase().includes(q)))
  }, [sops, term, category])
  const sop = sops.find((s) => s.id === id)
  const i = sop ? sops.indexOf(sop) : -1
  const showList = !mobile || !sop
  return (
    <PageContainer>
      <PageBand icon={BookOpen} title="SOPs" subtitle="Your team's playbook. Atlas answers from these." actions={<SimulatedBadge />} />
      <div className="flex h-[calc(100vh-52px-98px)] min-h-[480px]">
        {showList && <SopSidebar sops={filtered} activeId={id} term={term} onTerm={setTerm} category={category} onCategory={setCategory} connected={connected} />}
        {(!mobile || sop) && (
          <section aria-label="Document" className="flex min-w-0 flex-1 flex-col bg-paper">
            {mobile && sop && <button type="button" onClick={() => navigate('/sops')} className="m-3 inline-flex w-fit items-center gap-1 text-xs text-brand"><ArrowLeft className="size-3.5" aria-hidden />All SOPs</button>}
            {sop ? <SopViewer sop={sop} term={term} prev={sops[i - 1] ?? null} next={sops[i + 1] ?? null} /> : <SopEmptyState connected={connected} />}
          </section>
        )}
      </div>
    </PageContainer>
  )
}
