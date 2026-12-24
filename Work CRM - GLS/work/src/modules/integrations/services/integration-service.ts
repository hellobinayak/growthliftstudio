import { supabase } from '@/services/supabase/client'
import { z } from 'zod'
import { integrationSchema, integrationInsertSchema } from '@/modules/integrations/schemas/integration-schema'

export const integrationService = {
  async list() {
    const { data, error } = await supabase.from('integrations')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as Integration[]
  },

  async create(integration: IntegrationInsert) {
    const result = integrationInsertSchema.safeParse(integration)
    if (!result.success) throw new Error('Invalid integration data')

    const { data, error } = await supabase
      .from('integrations')
      .insert([result.data])
      .select()
      .single()

    if (error) throw error
    return data as Integration
  },

  async update(id: string, integration: Partial<IntegrationInsert>) {
    const { data, error } = await supabase
      .from('integrations')
      .update(integration)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Integration
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('integrations')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}

export type Integration = z.infer<typeof integrationSchema>
export type IntegrationInsert = z.infer<typeof integrationInsertSchema>