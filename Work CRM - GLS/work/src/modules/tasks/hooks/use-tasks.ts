import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { taskService } from '@/modules/tasks/services/task-service'
import { z } from 'zod'
import { taskInsertSchema } from '@/modules/tasks/schemas/task-schema'

export const useTasks = () => {
  const { data: tasks, isLoading, isError } = useQuery({
    queryKey: ['tasks'],
    queryFn: taskService.list,
    staleTime: 5 * 60 * 1000,
  })

  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: (task: z.infer<typeof taskInsertSchema>) => taskService.create(task),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, task }: { id: string; task: Partial<z.infer<typeof taskInsertSchema>> }) =>
      taskService.update(id, task),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => taskService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  return {
    tasks,
    isLoading,
    isError,
    createMutation,
    updateMutation,
    deleteMutation,
  }
}