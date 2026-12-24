import { supabase } from '@/services/supabase/client'
import { z } from 'zod'
import { leadInsertSchema } from '@/modules/crm/schemas/lead-schema'

export type LeadInsert = z.infer<typeof leadInsertSchema>
export type Lead = LeadInsert & { id: string }

export const leadService = {
  async list() {
    const { data, error } = await supabase.from('leads')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as Lead[]
  },

  async get(id: string) {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data as Lead
  },

  async create(lead: LeadInsert) {
    const { data, error } = await supabase
      .from('leads')
      .insert([lead])
      .select()
      .single()

    if (error) throw error
    return data as Lead
  },

  async update(id: string, lead: Partial<LeadInsert>) {
    const { data, error } = await supabase
      .from('leads')
      .update(lead)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Lead
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}