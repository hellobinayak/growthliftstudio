import { supabase } from '@/services/supabase/client'
import { z } from 'zod'
import { knowledgeArticleInsertSchema } from '@/modules/knowledge/schemas/knowledge-schema'

export type KnowledgeArticleInsert = z.infer<typeof knowledgeArticleInsertSchema>
export type KnowledgeArticle = KnowledgeArticleInsert & { id: string }

export const knowledgeService = {
  async list() {
    const { data, error } = await supabase.from('knowledge_articles')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as KnowledgeArticle[]
  },

  async get(id: string) {
    const { data, error } = await supabase
      .from('knowledge_articles')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data as KnowledgeArticle
  },

  async create(article: KnowledgeArticleInsert) {
    const result = knowledgeArticleInsertSchema.safeParse(article)
    if (!result.success) throw new Error('Invalid knowledge article data')

    const { data, error } = await supabase
      .from('knowledge_articles')
      .insert([result.data])
      .select()
      .single()

    if (error) throw error
    return data as KnowledgeArticle
  },

  async update(id: string, article: Partial<KnowledgeArticleInsert>) {
    const { data, error } = await supabase
      .from('knowledge_articles')
      .update(article)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as KnowledgeArticle
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('knowledge_articles')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}