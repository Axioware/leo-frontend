import { useQuery } from '@tanstack/react-query'
import { getContacts } from '@/services/mock/contacts.service'

export function useContacts() {
  return useQuery({ queryKey: ['contacts'], queryFn: getContacts })
}
