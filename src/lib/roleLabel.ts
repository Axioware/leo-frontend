/** Display names for comms role ids. The ids stay unchanged so saved filters keep working. */
const labels: Record<string, string> = { acquisitions: 'sales', dispositions: 'operations', tc: 'Transaction Coordinator' }
export const roleLabel = (role: string): string => labels[role] ?? role
