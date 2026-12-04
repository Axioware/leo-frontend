import type { Distribution, Invite, Member, TeamGroup } from '@/types/admin'

const P = ['Activity', 'Reports', 'Team', 'Settings', 'Automations', 'AI', 'Lead distribution']
export const allPages = P
const m = (id: string, name: string, roles: string[], access: Member['access'], own: boolean, phone: string | null, login: string, teamId: string | null, pages: string[] = ['Activity', 'Reports']): Member => ({
  id, name, email: `${name.split(' ')[0].toLowerCase()}@example.invalid`, roles, access, ownOnly: own, phone, lastLogin: login, pages, desks: ['General'], teamId, self: id === 'alex',
})
export const seedMembers = (): Member[] => [
  m('alex', 'Alex Morgan', ['Acquisitions', 'Manager'], 'admin', false, '(555) 010-0100', 'today', 'tm1', P), m('jordan', 'Jordan Hayes', ['Acquisitions'], 'user', true, '(555) 010-0101', 'today', 'tm1'),
  m('priya', 'Priya Nair', ['Acquisitions'], 'user', true, '(555) 010-0102', 'today', 'tm1'), m('marcus', 'Marcus Lee', ['Acquisitions'], 'user', true, '(555) 010-0103', '2d ago', 'tm1'),
  m('elena', 'Elena Rossi', ['Acquisitions'], 'user', true, null, '14d ago', 'tm2'), m('sam', 'Sam Carter', ['Acquisitions', 'VA'], 'user', false, '(555) 010-0105', 'today', 'tm2'),
  m('riley', 'Riley Quinn', ['Dispositions'], 'user', false, '(555) 010-0106', 'today', null), m('morgan', 'Morgan Ellis', ['Dispositions', 'Transaction Coordinator'], 'admin', false, '(555) 010-0107', '3d ago', null),
  m('taylor', 'Taylor Brooks', ['Underwriter', 'HR'], 'readonly', false, null, 'never', null),
]
export const seedTeams = (): TeamGroup[] => [{ id: 'tm1', name: 'Team A' }, { id: 'tm2', name: 'Team B' }]
export const seedInvites = (): Invite[] => [{ id: 'iv1', email: 'newhire@example.invalid', access: 'user', roles: ['Acquisitions'], sentAt: Date.UTC(2026, 11, 1), link: 'https://demo.invalid/invite/DEMO-4F7K2' }]
export const seedDistribution = (): Distribution => ({
  mode: 'round', order: ['jordan', 'priya', 'marcus', 'alex', 'elena', 'sam'], enabled: { jordan: true, priya: true, marcus: true, alex: true, elena: true, sam: false }, weights: { jordan: 20, priya: 20, marcus: 20, alex: 20, elena: 10, sam: 10 },
  smart: true, teamsRR: false, callIn: { jordan: true, priya: true, marcus: false, alex: true, elena: true, sam: false }, defaults: { underwriter: '', dispo: 'riley', tc: 'morgan' },
})
export const roleOptions = ['Acquisitions', 'Dispositions', 'Underwriter', 'Transaction Coordinator', 'VA', 'Manager', 'HR']
export const accessHelp: Record<string, string> = { admin: 'Admin - Full control of the workspace, including settings and billing.', user: 'User - Works the CRM and edits their own deals.', readonly: 'Read Only - Can look but not change anything.' }
