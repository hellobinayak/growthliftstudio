import { z } from 'zod'
import { articleSchema } from '@/modules/content/schemas/article-schema'
import { supabase } from '@/services/supabase/client'

export const articleService = {
  async list(options: {
    status?: string
    type?: string
    category?: string
    search?: string
    page?: number
    limit?: number
  } = {}) {
    let query = supabase.from('content_articles').select('*', { count: 'exact' })

    if (options.status) {
      query = query.eq('status', options.status)
    }
    if (options.type) {
      query = query.eq('type', options.type)
    }
    if (options.category) {
      query = query.eq('category', options.category)
    }
    if (options.search) {
      query = query.or(`title.ilike.%${options.search}%,excerpt.ilike.%${options.search}%`)
    }

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(
        (options.page ? options.page - 1 : 0) * (options.limit || 10),
        (options.page ? options.page - 1 : 0) * (options.limit || 10) + (options.limit || 10) - 1
      )

    if (error) throw error
    return { data, count, error }
  },

  async getBySlug(slug: string) {
    const { data, error } = await supabase.from('content_articles').select('*').eq('slug', slug).single()
    if (error) throw error
    return data
  },

  async create(article: z.infer<typeof articleSchema>) {
    const result = articleSchema.safeParse(article)
    if (!result.success) throw new Error('Validation failed')

    const { data, error } = await supabase.from('content_articles').insert(result.data).select().single()
    if (error) throw error
    return data
  },

  async update(id: string, article: Partial<z.infer<typeof articleSchema>>) {
    const result = articleSchema.partial().safeParse(article)
    if (!result.success) throw new Error('Validation failed')

    const { data, error } = await supabase.from('content_articles').update(result.data).eq('id', id).select().single()
    if (error) throw error
    return data
  },

  async remove(id: string) {
    const { error } = await supabase.from('content_articles').delete().eq('id', id)
    if (error) throw error
  },
}