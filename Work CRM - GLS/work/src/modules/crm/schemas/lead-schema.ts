import { z } from 'zod'

export const leadSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Name is required'),
  company: z.string().min(1, 'Company is required'),
  email: z.string().email('Valid email required'),
  phone: z.string().optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'proposal', 'closed-lost', 'client']),
  source: z.enum(['website', 'referral', 'social', 'event', 'cold-outreach', 'purchase']),
  value: z.number().optional(),
  notes: z.string().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})

export type Lead = z.infer<typeof leadSchema>

export const leadInsertSchema = leadSchema.omit({ id: true, created_at: true, updated_at: true })

export type LeadInsert = z.infer<typeof leadInsertSchema>