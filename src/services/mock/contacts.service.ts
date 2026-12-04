import { mockContacts } from '@/data/mock/contacts'
import type { Contact } from '@/types/contact'

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Mock service. Keep this function signature stable so it can later be
 * swapped for `apiClient.get<Contact[]>('/contacts')`.
 */
export async function getContacts(): Promise<Contact[]> {
  await delay()
  return mockContacts
}
