import { z } from 'zod'

export const knowledgeArticleSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1, 'Title is required'),
  slug: z.string().min(1, 'Slug required'),
  content: z.string().min(1, 'Content required'),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})

export type KnowledgeArticle = z.infer<typeof knowledgeArticleSchema>

export const knowledgeArticleInsertSchema = knowledgeArticleSchema.omit({ id: true, created_at: true, updated_at: true })

export type KnowledgeArticleInsert = z.infer<typeof knowledgeArticleInsertSchema>