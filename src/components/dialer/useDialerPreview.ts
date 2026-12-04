import { useMemo } from 'react'
import { classifyLead, type PreviewBucket } from '@/lib/dialer-preview'
import { pipelines } from '@/mocks/crm/pipelines'
import { useCrmStore } from '@/stores/crm.store'
import { useDialerStore } from '@/stores/dialer.store'
import { subDays } from 'date-fns'
import { demoNow } from '@/mocks/now'
import type { Lead } from '@/types/crm'

export interface PreviewData {
  boardLeads: Lead[]
  stageCounts: Record<string, number>
  buckets: Record<PreviewBucket, number>
  cantReasons: Record<string, number>
  voicemail: number
  queue: Lead[]
}

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 3)

/** Candidate leads for the current "What to call" selection plus live-recomputed preview counts. */
export function useDialerPreview(): PreviewData {
  const leads = useCrmStore((s) => s.leads)
  const config = useDialerStore((s) => s.config)
  return useMemo(() => {
    const pipe = pipelines.find((p) => p.id === config.board)
    const stageIds = new Set(pipe?.stages.map((s) => s.id) ?? [])
    const boardLeads = leads.filter((l) => !l.archived && stageIds.has(l.stageId))
    const stageCounts: Record<string, number> = {}
    for (const l of boardLeads) stageCounts[l.stageId] = (stageCounts[l.stageId] ?? 0) + 1
    const cutoff = { any: -Infinity, '7d': subDays(demoNow(), 7).getTime(), '30d': subDays(demoNow(), 30).getTime(), never: Infinity }[config.lastContact]
    const filtered = boardLeads.filter((l) => {
      if (!config.stages.includes(l.stageId)) return false
      if (config.tags.length && !config.tags.some((t) => l.tags.includes(t))) return false
      if (config.sources.length && !config.sources.includes(l.source)) return false
      if (config.reps.length && !(l.ownerIds.acq && config.reps.includes(l.ownerIds.acq))) return false
      if (config.lastContact === 'never') return l.lastContactAt == null
      if (config.lastContact !== 'any') return (l.lastContactAt ?? 0) < cutoff
      return true
    })
    const buckets: Record<PreviewBucket, number> = { ready: 0, waiting: 0, resting: 0, exhausted: 0, callback: 0, cant: 0 }
    const cantReasons: Record<string, number> = {}
    let voicemail = 0
    const ready: Lead[] = []
    for (const l of filtered) {
      const r = classifyLead(l, config)
      buckets[r.bucket]++
      if (r.reason) cantReasons[r.reason] = (cantReasons[r.reason] ?? 0) + 1
      if (r.bucket === 'ready') { ready.push(l); if (r.canVoicemail) voicemail++ }
    }
    const ordered = config.order === 'newest' ? [...ready].sort((a, b) => b.createdAt - a.createdAt) : config.order === 'oldest' ? [...ready].sort((a, b) => a.createdAt - b.createdAt)
      : config.order === 'random' ? [...ready].sort((a, b) => hash(a.id) - hash(b.id)) : ready
    return { boardLeads, stageCounts, buckets, cantReasons, voicemail, queue: ordered }
  }, [leads, config])
}
