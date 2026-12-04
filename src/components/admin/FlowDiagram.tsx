import { ArrowDown } from 'lucide-react'
import { Fragment } from 'react'

export function FlowDiagram({ nodes }: { nodes: { label: string; title: string; detail?: string }[] }) {
  return (
    <ol className="space-y-1" aria-label="Flow">
      {nodes.map((n, i) => (
        <Fragment key={n.label}>
          <li className="rounded-xl border border-line bg-paper/50 p-3"><p className="text-eyebrow">{n.label}</p><p className="mt-0.5 text-sm font-semibold">{n.title}</p>{n.detail && <p className="text-[11px] text-muted">{n.detail}</p>}</li>
          {i < nodes.length - 1 && <li aria-hidden className="flex justify-center text-muted-2"><ArrowDown className="size-4" /></li>}
        </Fragment>
      ))}
    </ol>
  )
}
