import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { knowledgeService } from '@/modules/knowledge/services/knowledge-service'
import { knowledgeArticleInsertSchema } from '@/modules/knowledge/schemas/knowledge-schema'

export const useKnowledge = () => {
  const { data: articles, isLoading, isError } = useQuery({
    queryKey: ['knowledge-articles'],
    queryFn: knowledgeService.list,
    staleTime: 5 * 60 * 1000,
  })

  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: (article: z.infer<typeof knowledgeArticleInsertSchema>) =>
      knowledgeService.create(article),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-articles'] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, article }: { id: string; article: Partial<z.infer<typeof knowledgeArticleInsertSchema>> }) =>
      knowledgeService.update(id, article),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-articles'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => knowledgeService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-articles'] })
    },
  })

  return {
    articles,
    isLoading,
    isError,
    createMutation,
    updateMutation,
    deleteMutation,
  }
}