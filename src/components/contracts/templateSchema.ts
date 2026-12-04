import { z } from 'zod'

export const templateFormSchema = z.object({
  name: z.string().trim().min(1, 'Name the template'),
  kind: z.enum(['purchase', 'assignment', 'addendum', 'novation', 'creative', 'indemnification', 'invoice']),
  fileNameTemplate: z.string().trim().min(1, 'File name is required'),
  sellerName: z.string(),
  maxSellers: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  extraRoles: z.array(z.string()),
  showOn: z.string(),
  requiresSignature: z.boolean(),
  movesToUnderContract: z.boolean(),
})
export type TemplateFormValues = z.infer<typeof templateFormSchema>

export const fileNameTokens = ['property_full_address', 'seller_name', 'purchase_price', 'closing_date', 'today_date'] as const
const sample: Record<string, string> = { property_full_address: '100 Example Lane, Springfield, ST 00000', seller_name: 'Jamie Rivera', purchase_price: '$425,000', closing_date: 'Dec 15, 2026', today_date: 'Dec 2, 2026' }
export const renderFileName = (tpl: string) => tpl.replace(/\{(\w+)\}/g, (w, k: string) => sample[k] ?? w)
