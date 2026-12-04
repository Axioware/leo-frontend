import type { CommsUser, Line } from '@/types/comms'

export const CURRENT_COMMS_USER = 'blake'
export const commsUsers: CommsUser[] = [
  { id: 'blake', name: 'Blake Foster', role: 'acquisitions', team: 'Team A' },
  { id: 'hunter', name: 'Hunter Petersen', role: 'acquisitions', team: 'Team A' },
  { id: 'dana', name: 'Dana Ruiz', role: 'dispositions', team: 'Team B' },
]
export const userById = (id: string | null | undefined) => commsUsers.find((u) => u.id === id)

export const lines: Line[] = [
  { id: 'line-blake', label: "Blake's line", number: '(949) 555-0142', kind: 'personal' },
  { id: 'line-leads', label: 'Property Leads', number: '(949) 555-0143', kind: 'vendor' },
  { id: 'line-bot', label: 'Bot, Drip & Dialer line', number: '(949) 555-0144', kind: 'bot' },
  { id: 'line-rei', label: 'REI Transfer', number: '(949) 555-0145', kind: 'vendor' },
]
export const lineById = (id: string) => lines.find((l) => l.id === id) ?? lines[0]
export const lineBadge = (id: string) => ({ 'line-blake': 'BF', 'line-leads': 'PL', 'line-bot': 'BD', 'line-rei': 'RT' } as Record<string, string>)[id] ?? 'LN'
