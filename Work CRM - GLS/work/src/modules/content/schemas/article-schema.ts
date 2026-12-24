import { z } from 'zod'

export const articleSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  excerpt: z.string().min(1, 'Excerpt is required').max(500),
  content: z.string().min(1, 'Content is required'),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  type: z.enum(['article', 'case_study', 'blog_post']).default('article'),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  meta_title: z.string().max(60).optional(),
  meta_description: z.string().max(160).optional(),
})

export type ArticleSchema = z.infer<typeof articleSchema>

export const caseStudySchema = articleSchema.extend({
  client_name: z.string().min(1, 'Client name is required'),
  result: z.string().min(1, 'Result is required'),
})

export type CaseStudySchema = z.infer<typeof caseStudySchema>

export const blogPostSchema = articleSchema.extend({
  reading_time: z.number().int().optional(),
})

export type BlogPostSchema = z.infer<typeof blogPostSchema>