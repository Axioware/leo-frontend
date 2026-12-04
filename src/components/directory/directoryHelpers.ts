import { fullName } from '@/stores/directory.store'
import type { DirectoryContact } from '@/types/records'

export const displayName = (c: DirectoryContact) => fullName(c) || c.company || 'Unknown caller'
export const location = (c: DirectoryContact) => [c.city, c.state].filter(Boolean).join(', ')
