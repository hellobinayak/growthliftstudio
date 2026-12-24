import { useQuery, useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { integrationService } from '@/modules/integrations/services/integration-service'
import { integrationSchema } from '@/modules/integrations/schemas/integration-schema'

export const useIntegrations = () => {
  const { data: integrations, isLoading, isError } = useQuery({
    queryKey: ['integrations'],
    queryFn: integrationService.list,
    staleTime: 5 * 60 * 1000,
  })

  const createMutation = useMutation({
    mutationFn: (integration: z.infer<typeof integrationSchema>) =>
      integrationService.create(integration),
    onSuccess: () => {
      // Could refetch here if needed
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, integration }: { id: string; integration: Partial<z.infer<typeof integrationSchema>> }) =>
      integrationService.update(id, integration),
    onSuccess: () => {
      // Could refetch here if needed
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => integrationService.delete(id),
    onSuccess: () => {
      // Could refetch here if needed
    },
  })

  return {
    integrations,
    isLoading,
    isError,
    createMutation,
    updateMutation,
    deleteMutation,
  }
}