import { useQuery } from '@tanstack/react-query'
import { leadService } from '@/modules/crm/services/lead-service'

export const useLeads = () => {
  const { data: leads, isLoading, isError } = useQuery({
    queryKey: ['leads'],
    queryFn: leadService.list,
    staleTime: 5 * 60 * 1000,
  })

  return {
    leads,
    isLoading,
    isError,
  }
}

export type LeadInsert = {
  name: string
  company: string
  email: string
  phone?: string
  status: string
  source: string
  value?: number
  notes?: string
}