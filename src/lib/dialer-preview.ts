import type { DialerConfig } from '@/types/comms'
import type { Lead } from '@/types/crm'

export type PreviewBucket = 'ready' | 'waiting' | 'resting' | 'exhausted' | 'callback' | 'cant'
export interface PreviewResult { bucket: PreviewBucket; reason?: 'no phone' | 'DNC' | 'wrong number'; canVoicemail: boolean }

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17)

/** Deterministic per-lead dial readiness; the bands move with the config so the Preview recomputes live. */
export function classifyLead(lead: Lead, cfg: DialerConfig): PreviewResult {
  const h = hash(lead.id) % 100
  const phone = lead.contacts[0]?.phone
  if (!phone) return { bucket: 'cant', reason: 'no phone', canVoicemail: false }
  const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
  const cant = 5 + (cfg.numbers === 'primary' ? 3 : 0)
  const exhausted = clamp(15 - cfg.stopAfter, 2, 14)
  const resting = clamp(Math.round(cfg.restDays / 3), 2, 18)
  const callback = 3
  const waiting = clamp(cfg.waitHours * 2 - cfg.triesPerDay * 2 + 8, 3, 30)
  let edge = cant
  if (h < edge) return { bucket: 'cant', reason: h % 2 ? 'DNC' : 'wrong number', canVoicemail: false }
  edge += exhausted; if (h < edge) return { bucket: 'exhausted', canVoicemail: false }
  edge += resting; if (h < edge) return { bucket: 'resting', canVoicemail: false }
  edge += callback; if (h < edge) return { bucket: 'callback', canVoicemail: false }
  edge += waiting; if (h < edge) return { bucket: 'waiting', canVoicemail: false }
  return { bucket: 'ready', canVoicemail: h % 3 === 0 }
}
