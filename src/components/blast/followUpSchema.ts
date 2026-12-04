import { z } from 'zod'

export const followUpSchema = z.object({
  name: z.string().trim().min(1, 'Name it'),
  stopOnReply: z.boolean(),
  steps: z.array(z.object({
    channel: z.enum(['text', 'email']),
    subject: z.string().optional(),
    delayMinutes: z.number({ message: 'Enter minutes' }).min(1, 'At least 1 minute'),
    body: z.string().trim().min(1, 'Write the message'),
  })).min(1),
})
export type FollowUpFormValues = z.infer<typeof followUpSchema>

export const templateSchema = z.object({
  name: z.string().trim().min(1, 'Name it'),
  channel: z.enum(['text', 'email']),
  subject: z.string().optional(),
  body: z.string().trim().min(1, 'Write the message'),
}).refine((v) => v.channel === 'text' || !!v.subject?.trim(), { message: 'Email needs a subject', path: ['subject'] })
export type TemplateFormValues = z.infer<typeof templateSchema>

export const formatDelay = (min: number) => {
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60
  return `after ${[d && `${d}d`, h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ') || '0m'}`
}
