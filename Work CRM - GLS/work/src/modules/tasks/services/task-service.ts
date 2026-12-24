import { supabase } from '@/services/supabase/client'
import { z } from 'zod'
import { taskInsertSchema } from '@/modules/tasks/schemas/task-schema'

export type TaskInsert = z.infer<typeof taskInsertSchema>
export type Task = TaskInsert & { id: string }

export const taskService = {
  async list() {
    const { data, error } = await supabase.from('tasks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as Task[]
  },

  async get(id: string) {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data as Task
  },

  async create(task: TaskInsert) {
    const result = taskInsertSchema.safeParse(task)
    if (!result.success) throw new Error('Invalid task data')

    const { data, error } = await supabase
      .from('tasks')
      .insert([result.data])
      .select()
      .single()

    if (error) throw error
    return data as Task
  },

  async update(id: string, task: Partial<TaskInsert>) {
    const { data, error } = await supabase
      .from('tasks')
      .update(task)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as Task
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)

    if (error) throw error
  },
}