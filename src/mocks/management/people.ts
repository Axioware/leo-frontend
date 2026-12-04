export type Role = 'acq' | 'dispo' | 'tc' | 'manager'

export interface Person {
  id: string
  name: string
  initials: string
  role: Role
  team?: string
  isYou?: boolean
  /** Tailwind classes for the avatar tint. */
  tint: string
}

export const CURRENT_USER_ID = 'alex'

export const people: Person[] = [
  { id: 'alex', name: 'Alex Morgan', initials: 'AM', role: 'acq', team: 'Team A', isYou: true, tint: 'bg-emerald-500/20 text-emerald-300' },
  { id: 'jordan', name: 'Jordan Hayes', initials: 'JH', role: 'acq', team: 'Team A', tint: 'bg-sky-500/20 text-sky-300' },
  { id: 'priya', name: 'Priya Nair', initials: 'PN', role: 'acq', team: 'Team A', tint: 'bg-violet-500/20 text-violet-300' },
  { id: 'marcus', name: 'Marcus Lee', initials: 'ML', role: 'acq', team: 'Team A', tint: 'bg-amber-500/20 text-amber-300' },
  { id: 'elena', name: 'Elena Rossi', initials: 'ER', role: 'acq', team: 'Team B', tint: 'bg-rose-500/20 text-rose-300' },
  { id: 'sam', name: 'Sam Carter', initials: 'SC', role: 'acq', team: 'Team B', tint: 'bg-teal-500/20 text-teal-300' },
  { id: 'taylor', name: 'Taylor Brooks', initials: 'TB', role: 'acq', team: 'Team B', tint: 'bg-orange-500/20 text-orange-300' },
  { id: 'riley', name: 'Riley Quinn', initials: 'RQ', role: 'dispo', tint: 'bg-indigo-500/20 text-indigo-300' },
  { id: 'morgan', name: 'Morgan Ellis', initials: 'ME', role: 'dispo', tint: 'bg-pink-500/20 text-pink-300' },
  { id: 'drew', name: 'Drew Patel', initials: 'DP', role: 'tc', tint: 'bg-lime-500/20 text-lime-300' },
  { id: 'jamie', name: 'Jamie Fox', initials: 'JF', role: 'manager', tint: 'bg-cyan-500/20 text-cyan-300' },
]

export const acqReps = people.filter((p) => p.role === 'acq')
export const dispoReps = people.filter((p) => p.role === 'dispo')
export const tcs = people.filter((p) => p.role === 'tc')
export const teams = ['Team A', 'Team B']

export const personById = (id: string | null | undefined): Person | undefined => people.find((p) => p.id === id)
export const personName = (id: string | null | undefined, fallback = 'Unclaimed') => personById(id)?.name ?? fallback

export const roleLabels: Record<Role, string> = {
  acq: 'Acquisitions',
  dispo: 'Dispositions',
  tc: 'Transaction Coordinator',
  manager: 'Manager',
}
