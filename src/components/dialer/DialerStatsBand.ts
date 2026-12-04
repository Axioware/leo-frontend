import { isSameDay } from 'date-fns'
import { DEMO_NOW } from '@/mocks/now'
import type { DialerSession, LiveSession } from '@/types/comms'

export interface DialerStats { dials: number; conversations: number; talkMin: number; voicemails: number }

/** Today's totals from saved sessions plus the running session, if any. */
export function dialerStats(sessions: DialerSession[], live: LiveSession | null): DialerStats {
  const today = sessions.filter((s) => isSameDay(s.at, DEMO_NOW))
  const sum = (k: 'dials' | 'conversations' | 'voicemails' | 'talkSec') => today.reduce((a, s) => a + s[k], 0) + (live ? live[k] : 0)
  return { dials: sum('dials'), conversations: sum('conversations'), voicemails: sum('voicemails'), talkMin: Math.round(sum('talkSec') / 60) }
}

export const statsSubtitle = (s: DialerStats) => `${s.dials} dials today · ${s.conversations} conversations · ${s.talkMin}m talk · ${s.voicemails} voicemails`
