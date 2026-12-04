import { Badge } from '@/components/ui-shared/Badge'
import type { DocStatus, SignerStatus } from '@/types/records'

const signerMap: Record<SignerStatus, { label: string; variant: 'neutral' | 'accent' | 'success' | 'danger' }> = {
  pending: { label: 'Not sent', variant: 'neutral' }, sent: { label: 'Sent', variant: 'accent' }, viewed: { label: 'Viewed', variant: 'accent' }, signed: { label: 'Signed', variant: 'success' }, declined: { label: 'Declined', variant: 'danger' },
}
const docMap: Record<DocStatus, { label: string; variant: 'neutral' | 'accent' | 'success' | 'danger' }> = {
  draft: { label: 'Draft', variant: 'neutral' }, out: { label: 'Out for signature', variant: 'accent' }, partial: { label: 'Partially signed', variant: 'accent' }, signed: { label: 'Signed', variant: 'success' }, declined: { label: 'Declined', variant: 'danger' }, expired: { label: 'Expired', variant: 'neutral' },
}

export const SignerStatusChip = ({ status }: { status: SignerStatus }) => <Badge variant={signerMap[status].variant}>{signerMap[status].label}</Badge>
export const DocStatusChip = ({ status }: { status: DocStatus }) => <Badge variant={docMap[status].variant}>{docMap[status].label}</Badge>
