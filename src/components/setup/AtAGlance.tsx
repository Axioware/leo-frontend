import { Link } from 'react-router-dom'
import { groupSummary } from '@/components/setup/setupSelectors'
import { setupGroups } from '@/mocks/admin'
import type { SetupStep } from '@/types/admin'

export function AtAGlance({ steps }: { steps: SetupStep[] }) {
  return (
    <section aria-label="Everything at a glance" className="space-y-2"><h2 className="text-sm font-semibold">Everything at a glance</h2>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface"><table className="w-full text-left text-xs"><caption className="sr-only">Where each setup group lives afterwards</caption>
        <thead className="bg-thead-bg"><tr><th scope="col" className="text-thead p-2">Group</th><th scope="col" className="text-thead p-2">Done</th><th scope="col" className="text-thead p-2">Where it lives afterwards</th></tr></thead>
        <tbody>{setupGroups.map((g) => { const s = groupSummary(steps, g.id); return <tr key={g.id} className="border-t border-line"><td className="p-2 font-medium">{g.title}</td><td className="p-2 tabular-nums">{s.done}/{s.total}</td><td className="p-2"><Link to={g.to} className="text-brand hover:underline">{g.where}</Link></td></tr> })}</tbody></table></div></section>
  )
}
