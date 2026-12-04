export interface Rotation {
  id: string
  name: string
  kind: string
  smart: boolean
  defaultOrder: string[]
}

export const rotations: Rotation[] = [
  { id: 'Team default', name: 'Team default', kind: 'round robin', smart: true, defaultOrder: ['marcus', 'jordan', 'priya', 'alex', 'elena', 'sam', 'taylor'] },
  { id: 'Referral partners', name: 'Referral partners', kind: 'round robin', smart: false, defaultOrder: ['jordan', 'priya', 'alex'] },
]
