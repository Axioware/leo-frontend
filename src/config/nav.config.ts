import {
  Activity, BarChart3, Bell, BookMarked, BookOpen, CheckCircle2, CircleHelp, Database, FileText,
  Gift, Inbox, LineChart, ListChecks, Megaphone, MessageCircle, PenLine, PhoneCall, Settings,
  Sparkles, Target, Trophy, Users, Zap, type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  id: string
  label: string
  to: string
  icon: LucideIcon
  badge?: number
  highlight?: boolean
  /** Active for nested routes too (e.g. /automations/drips). */
  matchPrefix?: boolean
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    id: 'management',
    label: 'Management',
    items: [
      { id: 'leaderboard', label: 'Leaderboard', to: '/leaderboard', icon: Trophy },
      { id: 'my-kpis', label: 'My KPIs', to: '/my-kpis', icon: Target },
      { id: 'reports', label: 'Reports', to: '/reports', icon: LineChart },
      { id: 'activity', label: 'Activity', to: '/activity', icon: Activity },
    ],
  },
  {
    id: 'team',
    label: 'Team',
    items: [
      { id: 'inbox', label: 'Inbox', to: '/inbox', icon: Inbox },
      { id: 'acquisitions', label: 'Acquisitions', to: '/pipeline', icon: BarChart3 },
      { id: 'dispositions', label: 'Dispositions', to: '/transactions', icon: FileText },
      { id: 'buyer-blast', label: 'Buyer Blast', to: '/buyer-blast', icon: Megaphone },
      { id: 'dialer', label: 'Dialer', to: '/dialer', icon: PhoneCall },
      { id: 'contracts', label: 'Contracts', to: '/contracts', icon: PenLine },
      { id: 'tasks', label: 'Tasks', to: '/tasks', icon: CheckCircle2, highlight: true },
      { id: 'contacts', label: 'Seller Contacts', to: '/contacts', icon: Users },
      { id: 'database', label: 'Dispo Database', to: '/database', icon: Database },
      { id: 'assistant-chat', label: 'Assistant Chat', to: '/atlas-chat', icon: MessageCircle },
      { id: 'sops', label: 'SOPs', to: '/sops', icon: BookOpen },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    items: [
      { id: 'setup', label: 'Setup', to: '/setup', icon: ListChecks, badge: 2 },
      { id: 'notifications', label: 'My Notifications', to: '/settings/notifications', icon: Bell },
      { id: 'support', label: 'Support', to: '/settings/support', icon: CircleHelp },
      { id: 'ai', label: 'AI', to: '/settings/ai', icon: Sparkles },
      { id: 'refer', label: 'Refer a Client', to: '/settings/refer', icon: Gift },
      { id: 'automations', label: 'Automations', to: '/automations', icon: Zap, matchPrefix: true },
      { id: 'user-manual', label: 'User Manual', to: '/help', icon: BookMarked },
      { id: 'settings', label: 'Settings', to: '/settings', icon: Settings, matchPrefix: true },
    ],
  },
]

export const allNavItems: NavItem[] = navGroups.flatMap((group) => group.items)
