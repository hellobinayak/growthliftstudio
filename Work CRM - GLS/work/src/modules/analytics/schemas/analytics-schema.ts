import { z } from 'zod'

export const analyticsEventSchema = z.object({
  name: z.string().min(1, 'Event name required'),
  category: z.string().min(1, 'Category required'),
  value: z.number(),
  metadata: z.record(z.string(), z.string()),
})

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>
export type AnalyticsEventInsert = z.infer<typeof analyticsEventSchema>