import { openLeadByName } from '@/lib/openLead'
import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { format } from 'date-fns'
import { Sparkles } from 'lucide-react'
import { InfoPopover } from '@/components/management/InfoPopover'
import { PersonAvatar } from '@/components/management/PersonAvatar'
import { SectionCard } from '@/components/management/SectionCard'
import { TabHeader } from '@/components/management/TabHeader'
import { Badge } from '@/components/ui-shared/Badge'
import { Card } from '@/components/ui-shared/Card'
import { EmptyState } from '@/components/ui-shared/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { useManagementQuery } from '@/features/management/hooks'
import { formatDuration } from '@/lib/format'
import { personName } from '@/mocks/management/people'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui.store'

export function ManagerTab() {
  const toast = useUiStore((s) => s.showToast)
  const navigate = useNavigate()
  const q = useManagementQuery(['reviews'], (d) => ({ reviews: d.reviews, leads: new Map(d.leads.map((l) => [l.id, l])) }))
  const [repId, setRepId] = useState<string | null>(null)
  const [reviewId, setReviewId] = useState<string | null>(null)
  if (!q.data) return <Skeleton className="h-96 rounded-xl" />
  const { reviews, leads } = q.data
  const reps = [...new Set(reviews.map((r) => r.repId))]
  const activeRep = repId ?? reps[0]
  const repReviews = reviews.filter((r) => r.repId === activeRep)
  const review = repReviews.find((r) => r.id === reviewId) ?? repReviews[0]
  const lead = review ? leads.get(review.leadId) : undefined

  return (
    <>
      <TabHeader title="Call reviews">
        <span className="inline-flex items-center gap-2 text-xs text-muted"><Sparkles className="size-4 text-brand" aria-hidden /> {reviews.length} reviews across {new Set(reviews.map((r) => r.leadId)).size} leads <InfoPopover text="Calls graded automatically against your call criteria and scripts." /></span>
      </TabHeader>
      {reviews.length === 0 ? <Card><EmptyState title="No call reviews in this range." /></Card> : (
        <div className="grid gap-4 lg:grid-cols-[220px_260px_1fr]">
          <SectionCard title="Rep" eyebrow bodyClassName="p-2">
            {reps.map((id) => (
              <button key={id} type="button" onClick={() => { setRepId(id); setReviewId(null) }} aria-pressed={id === activeRep} className={cn('flex w-full items-center gap-2.5 rounded-lg p-2 text-left text-xs hover:bg-ink/5', id === activeRep && 'bg-brand/10')}>
                <PersonAvatar id={id} size={28} /><span className="flex-1"><span className="block font-medium">{personName(id)}</span><span className="text-[10px] text-muted">{reviews.filter((r) => r.repId === id).length} reviews</span></span>
              </button>
            ))}
          </SectionCard>
          <SectionCard title="Lead" eyebrow bodyClassName="p-2">
            {repReviews.map((r) => {
              const l = leads.get(r.leadId)
              return (
                <button key={r.id} type="button" onClick={() => setReviewId(r.id)} aria-pressed={r.id === review?.id} className={cn('block w-full rounded-lg p-2 text-left text-xs hover:bg-ink/5', r.id === review?.id && 'bg-brand/10')}>
                  <span className="block font-medium">{l?.name}</span><span className="text-[10px] text-muted">{l?.address} · {format(new Date(r.at), 'MMM d')}</span>
                </button>
              )
            })}
          </SectionCard>
          {review && lead && (
            <Card className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="text-base font-semibold">{lead.name}</h3><p className="mt-1 flex items-center gap-2 text-xs text-muted">{lead.address}, {lead.city} <Badge variant="accent">{lead.stage}</Badge></p></div>
                <button type="button" onClick={() => openLeadByName(navigate, lead.name, toast)} className="h-8 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10">Open the lead</button>
              </div>
              <Badge>{review.kind}</Badge>
              <p className="flex flex-wrap items-center gap-2 text-[11px] text-muted">Outbound call · {format(new Date(review.at), 'MMM d, h:mm a')} · {formatDuration(review.durationSec)} · <PersonAvatar id={review.repId} size={18} /> {personName(review.repId)}</p>
              <p className="text-[11px] text-muted-2">Graded against your Discovery call criteria and 1 script.</p>
              <div><p className="text-eyebrow mb-1">Overview</p><p className="text-xs leading-relaxed">{review.overview}</p></div>
              <div>
                <p className="text-eyebrow mb-2">In this review</p>
                {/* The per-criterion scoring UI was not fully observed; score pills here are a modest approximation. */}
                <ol className="grid gap-3 md:grid-cols-2">
                  {review.criteria.map((c, i) => (
                    <li key={c.name} className="rounded-lg border border-line p-3 text-xs"><div className="flex items-center justify-between gap-2"><span className="font-medium">{i + 1}. {c.name}</span><Badge variant={c.score >= 85 ? 'success' : c.score >= 70 ? 'accent' : 'danger'}>{c.score}</Badge></div><p className="mt-1 text-muted">{c.comment}</p></li>
                  ))}
                </ol>
              </div>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
