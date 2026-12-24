import { z } from 'zod'

export const taskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  status: z.enum(['todo', 'in-progress', 'review', 'done', 'blocked']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  assignee: z.string().optional(),
  due_date: z.string().datetime().optional(),
  project_id: z.string().uuid().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})

export type Task = z.infer<typeof taskSchema>

export const taskInsertSchema = taskSchema.omit({ id: true, created_at: true, updated_at: true })

export type TaskInsert = z.infer<typeof taskInsertSchema>