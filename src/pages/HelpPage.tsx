import { BookMarked, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { helpArticles } from '@/mocks/help/articles'

export default function HelpPage() {
  const [q, setQ] = useState('')
  const list = useMemo(() => helpArticles.filter((a) => `${a.title} ${a.body} ${a.section}`.toLowerCase().includes(q.trim().toLowerCase())), [q])
  const sections = [...new Set(list.map((a) => a.section))]
  return (
    <PageContainer>
      <PageBand icon={BookMarked} eyebrow="HELP" title="User Manual" subtitle={`${helpArticles.length} short guides`} actions={<SimulatedBadge />} />
      <PageBody>
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
          <input aria-label="Search the manual" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the manual" className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs" />
        </div>
        {list.length === 0 ? <EmptyState icon={Search} title="No guides match" description="Try a different word." /> : sections.map((s) => (
          <section key={s} aria-label={s} className="space-y-2">
            <h2 className="text-eyebrow">{s}</h2>
            <ul className="grid gap-3 md:grid-cols-2">{list.filter((a) => a.section === s).map((a) => (
              <li key={a.id} className="rounded-xl border border-line bg-surface p-4 text-xs"><h3 className="text-sm font-semibold">{a.title}</h3><p className="mt-1 text-muted">{a.body}</p><Link to={a.to} className="mt-2 inline-block text-brand hover:underline">Open this page</Link></li>
            ))}</ul>
          </section>
        ))}
      </PageBody>
    </PageContainer>
  )
}
