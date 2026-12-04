import { format } from 'date-fns'
import { Avatar } from '@/components/crm/Avatar'
import { SignerStatusChip } from '@/components/contracts/SignerStatusChip'
import type { ContractDocument } from '@/types/records'

export function SigningStatusTimeline({ doc }: { doc: ContractDocument }) {
  return (
    <div className="space-y-4">
      <ol aria-label="Signers" className="space-y-3">
        {doc.signers.map((s) => (
          <li key={s.id} className="flex items-start gap-3 rounded-xl border border-line bg-paper/40 p-3 text-xs">
            <Avatar name={s.name} size={28} />
            <div className="min-w-0 flex-1"><p className="font-semibold">{s.name} <span className="font-normal text-muted">· {s.role}</span></p>
              <p className="text-[11px] text-muted">{s.viewedAt ? `Viewed ${format(s.viewedAt, 'MMM d · h:mm a')}` : 'Not viewed yet'}{s.signedAt && ` · Signed ${format(s.signedAt, 'MMM d · h:mm a')}`}</p></div>
            <SignerStatusChip status={s.status} />
          </li>
        ))}
      </ol>
      <div><p className="text-eyebrow mb-2">Audit trail</p>
        <ul className="space-y-1 border-l border-line pl-3 text-[11px]">{doc.audit.map((a, i) => <li key={i}><span className="text-muted">{format(a.at, 'MMM d, h:mm a')}</span> · {a.text}</li>)}</ul>
        <p className="mt-3 text-[10px] text-muted-2">Certificate of completion (simulated). No e-sign provider is connected.</p></div>
    </div>
  )
}
