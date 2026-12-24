import { useQuery, useMutation } from '@tanstack/react-query'
import { articleService } from '@/modules/content/services/article-service'

export const useArticles = (options: {
  status?: string
  type?: string
  category?: string
  search?: string
  page?: number
  limit?: number
}) => {
  const { data, isLoading } = useQuery({
    queryKey: ['articles', options],
    queryFn: () => articleService.list(options),
    staleTime: 5 * 60 * 1000,
    placeholderData: undefined,
  })

  return {
    data,
    isLoading,
  }
}

export const useCreateArticle = () => {
  return useMutation({
    mutationFn: (article: any) => articleService.create(article),
    onSuccess: () => {
      // Invalidate will be handled by caller
    },
  })
}

export const useUpdateArticle = (id: string) => {
  return useMutation({
    mutationFn: (article: any) => articleService.update(id, article),
    onSuccess: () => {
      // Invalidate will be handled by caller
    },
  })
}

export const useDeleteArticle = (_id: string) => {
  return useMutation({
    mutationFn: (_id: string) => articleService.remove(_id),
    onSuccess: () => {
      // Invalidate will be handled by caller
    },
  })
}