import { Bell, CheckCircle2, MessageCircle, PhoneMissed, type LucideIcon } from 'lucide-react'

export const mockUser = {
  name: 'Alex Morgan',
  firstName: 'Alex',
  initials: 'AM',
  role: 'Admin',
  phone: '(555) 010-0100',
}

export interface MockNotification {
  id: string
  title: string
  description: string
  minutesAgo: number
  icon: LucideIcon
}

export const mockNotifications: MockNotification[] = [
  { id: 'n1', title: 'New message from a seller', description: '“Can we talk about the offer today?”', minutesAgo: 6, icon: MessageCircle },
  { id: 'n2', title: 'Task due soon', description: 'Follow up with Maple Court owner', minutesAgo: 42, icon: CheckCircle2 },
  { id: 'n3', title: 'Missed call', description: '(555) 010-0123 tried to reach you', minutesAgo: 190, icon: PhoneMissed },
  { id: 'n4', title: 'Weekly digest ready', description: 'Your team activity summary is available', minutesAgo: 1500, icon: Bell },
]

/** Ids of notifications that start out unread. */
export const initialUnreadIds: string[] = ['n1', 'n2', 'n3']

export const initialRecentSearches: string[] = ['5550100123', '100 Example St', '42 Sample Ave', 'Maple Court', 'Riverside']

export interface MockSearchResult {
  id: string
  label: string
  detail?: string
}

export const mockLeads: MockSearchResult[] = [
  { id: 'l1', label: '100 Example St', detail: 'Riverside · Offer sent' },
  { id: 'l2', label: '42 Sample Ave', detail: 'Maple Court · New lead' },
  { id: 'l3', label: '7 Demo Lane', detail: 'Under contract' },
]

export const mockContactResults: MockSearchResult[] = [
  { id: 'c1', label: 'Jane Doe', detail: '(555) 010-0123' },
  { id: 'c2', label: 'John Smith', detail: '(555) 010-0456' },
  { id: 'c3', label: 'Riverside Holdings LLC', detail: 'Buyer' },
]
