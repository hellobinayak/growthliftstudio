import { z } from 'zod'

export const integrationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['stripe', 'formspree', 'google-analytics', 'gtm', 'mailchimp', 'custom']),
  config: z.record(z.string(), z.string()),
  is_active: z.boolean().default(true),
})

export type Integration = z.infer<typeof integrationSchema> & { id: string }
export type IntegrationInsert = z.infer<typeof integrationSchema>

// Deprecated: use integrationSchema directly (pre-2.0 API)
export const integrationInsertSchema = integrationSchema