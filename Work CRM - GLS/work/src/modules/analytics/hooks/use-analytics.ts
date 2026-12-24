import { useQuery, useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { analyticsService } from '@/modules/analytics/services/analytics-service'
import { analyticsEventSchema } from '@/modules/analytics/schemas/analytics-schema'

export const useAnalytics = () => {
  const { data: events, isLoading, isError } = useQuery({
    queryKey: ['analytics-events'],
    queryFn: analyticsService.list,
    staleTime: 5 * 60 * 1000,
  })

  const trackMutation = useMutation({
    mutationFn: (event: z.infer<typeof analyticsEventSchema>) =>
      analyticsService.track(event),
    onSuccess: () => {
      // Could refetch here if needed
    },
  })

  return {
    events,
    isLoading,
    isError,
    trackMutation,
  }
}