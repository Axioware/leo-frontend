/** Formats digits as (555) 123-4567; a leading + is preserved and left unformatted. */
export function formatPhoneInput(raw: string): string {
  if (raw.startsWith('+')) return `+${raw.slice(1).replace(/\D/g, '')}`
  const d = raw.replace(/\D/g, '').slice(0, 10)
  if (d.length <= 3) return d
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}
export const digitsOnly = (s: string) => s.replace(/\D/g, '')
export const samePhone = (a: string, b: string) => digitsOnly(a).slice(-10) === digitsOnly(b).slice(-10)
