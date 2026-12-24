import { supabase } from '@/services/supabase/client'
import { z } from 'zod'
import { analyticsEventSchema } from '@/modules/analytics/schemas/analytics-schema'

export const analyticsService = {
  async list() {
    const { data, error } = await supabase.from('analytics_events')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as AnalyticsEvent[]
  },

  async track(event: z.infer<typeof analyticsEventSchema>) {
    const result = analyticsEventSchema.safeParse(event)
    if (!result.success) throw new Error('Invalid analytics event data')

    const { data, error } = await supabase
      .from('analytics_events')
      .insert([result.data])
      .select()
      .single()

    if (error) throw error
    return data as AnalyticsEvent
  },
}

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema> & { id: string }