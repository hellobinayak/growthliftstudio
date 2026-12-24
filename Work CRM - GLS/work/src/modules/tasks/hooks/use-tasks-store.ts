import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { useAuth } from '@/app/auth'
import { createInitialTasksState } from '@/data/tasks-sample-data'
import type {
  OpsTask,
  Project,
  TaskLink,
  TaskPriority,
  TaskStatus,
  TasksStoreState,
} from '@/modules/tasks/types/daily-ops'

const STORAGE_KEY = 'work_gls_tasks_v1'

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function loadLocalState(): TasksStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as TasksStoreState
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.projects)) {
        return parsed
      }
    }
  } catch {
    // Fallback to seed
  }
  return createInitialTasksState()
}

export interface CreateTaskInput {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  assignee?: string
  dueDate: string
  projectId?: string | null
  linkedEntity?: TaskLink | null
}

function mapDbProject(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    owner: 'Binayak',
    status: row.status === 'completed' ? 'completed' : 'active',
    startDate: String(row.start_date ?? '').slice(0, 10),
    dueDate: String(row.due_date ?? '').slice(0, 10),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapDbTask(row: Record<string, unknown>): OpsTask {
  return {
    id: String(row.id),
    projectId: row.project_id ? String(row.project_id) : null,
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    status: (row.status as TaskStatus) ?? 'todo',
    priority: (row.priority as TaskPriority) ?? 'Normal',
    assignee: 'Binayak',
    dueDate: row.due_date ? String(row.due_date).slice(0, 10) : new Date().toISOString().slice(0, 10),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    linkedEntity: row.source && row.source !== 'manual'
      ? {
          entityType: 'general',
          entityId: String(row.external_event_id ?? ''),
          label: String(row.source).replace(/_/g, ' '),
        }
      : null,
    createdBy: 'Binayak',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  }
}

export function useTasksStore() {
  const { user } = useAuth()
  const [state, setState] = useState<TasksStoreState>(loadLocalState)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [isLiveSupabase, setIsLiveSupabase] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)

  // Save localStorage fallback when signed out
  useEffect(() => {
    if (isLiveSupabase) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors
    }
  }, [state, isLiveSupabase])

  // Load from Supabase when signed in
  useEffect(() => {
    let active = true
    if (!user?.id) {
      setIsLiveSupabase(false)
      setWorkspaceId(null)
      setSyncError(null)
      setState(loadLocalState())
      return
    }

    ;(async () => {
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!active) return
        if (!wsId) {
          setSyncError('No active workspace found for your account.')
          return
        }

        const [projRes, taskRes] = await Promise.all([
          supabase
            .from('projects')
            .select('*')
            .eq('workspace_id', wsId)
            .order('created_at', { ascending: false }),
          supabase
            .from('tasks')
            .select('*')
            .eq('workspace_id', wsId)
            .order('created_at', { ascending: false }),
        ])

        if (!active) return
        if (projRes.error) throw projRes.error
        if (taskRes.error) throw taskRes.error

        setWorkspaceId(wsId)
        setIsLiveSupabase(true)
        setSyncError(null)
        setState({
          projects: (projRes.data ?? []).map((r) => mapDbProject(r as Record<string, unknown>)),
          tasks: (taskRes.data ?? []).map((r) => mapDbTask(r as Record<string, unknown>)),
          comments: [],
        })
      } catch (err) {
        if (!active) return
        setSyncError(err instanceof Error ? err.message : 'Failed to load tasks from Supabase.')
      }
    })()

    return () => {
      active = false
    }
  }, [user?.id])

  const createTask = useCallback(
    (input: CreateTaskInput, actor = 'Weel'): OpsTask => {
      const now = new Date().toISOString()
      const status: TaskStatus = input.status ?? 'todo'
      const tempTask: OpsTask = {
        id: makeId('tsk'),
        projectId: input.projectId ?? null,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        status,
        priority: input.priority ?? 'Normal',
        assignee: input.assignee ?? actor,
        dueDate: input.dueDate,
        completedAt: status === 'done' ? now : null,
        linkedEntity: input.linkedEntity ?? null,
        createdBy: actor,
        createdAt: now,
        updatedAt: now,
      }

      setState((prev) => ({ ...prev, tasks: [tempTask, ...prev.tasks] }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('tasks')
          .insert({
            workspace_id: workspaceId,
            project_id: input.projectId || null,
            title: tempTask.title,
            description: tempTask.description,
            status: tempTask.status,
            priority: tempTask.priority,
            assigned_to: user.id,
            created_by: user.id,
            due_date: tempTask.dueDate || null,
            completed_at: tempTask.completedAt,
            source: 'manual',
          })
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSyncError(`Create task failed: ${error.message}`)
              setState((prev) => ({
                ...prev,
                tasks: prev.tasks.filter((t) => t.id !== tempTask.id),
              }))
              return
            }
            if (data) {
              const saved = mapDbTask(data as Record<string, unknown>)
              setState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) => (t.id === tempTask.id ? saved : t)),
              }))
            }
          })
      }

      return tempTask
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<Omit<OpsTask, 'id' | 'createdAt' | 'createdBy'>>) => {
      const now = new Date().toISOString()
      const previousTask = state.tasks.find((t) => t.id === id)
      let nextCompletedAt: string | null | undefined

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== id) return t
          const nextStatus = patch.status ?? t.status
          nextCompletedAt = nextStatus === 'done' ? (t.completedAt ?? now) : null
          return {
            ...t,
            ...patch,
            status: nextStatus,
            completedAt: nextCompletedAt,
            updatedAt: now,
          }
        }),
      }))

      if (isLiveSupabase && workspaceId) {
        const dbPatch: Record<string, unknown> = {}
        if (patch.title !== undefined) dbPatch.title = patch.title
        if (patch.description !== undefined) dbPatch.description = patch.description
        if (patch.status !== undefined) {
          dbPatch.status = patch.status
          dbPatch.completed_at = nextCompletedAt ?? null
        }
        if (patch.priority !== undefined) dbPatch.priority = patch.priority
        if (patch.dueDate !== undefined) dbPatch.due_date = patch.dueDate || null
        if (patch.projectId !== undefined) dbPatch.project_id = patch.projectId || null

        void supabase
          .from('tasks')
          .update(dbPatch)
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Update task failed: ${error.message}` : 'Update task failed: no rows modified (permission denied or item missing).',
              )
              if (previousTask) {
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) => (t.id === id ? previousTask : t)),
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.tasks, isLiveSupabase, workspaceId],
  )

  const toggleTaskDone = useCallback(
    (id: string) => {
      const current = state.tasks.find((t) => t.id === id)
      if (!current) return
      updateTask(id, { status: current.status === 'done' ? 'todo' : 'done' })
    },
    [state.tasks, updateTask],
  )

  const deleteTask = useCallback(
    (id: string) => {
      const previousTask = state.tasks.find((t) => t.id === id)
      const previousComments = state.comments.filter((c) => c.taskId === id)

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
        comments: prev.comments.filter((c) => c.taskId !== id),
      }))

      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('tasks')
          .delete()
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Delete task failed: ${error.message}` : 'Delete task failed: no rows removed (permission denied or item missing).',
              )
              if (previousTask) {
                setState((prev) => ({
                  ...prev,
                  tasks: [previousTask, ...prev.tasks],
                  comments: [...prev.comments, ...previousComments],
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.tasks, state.comments, isLiveSupabase, workspaceId],
  )

  const addComment = useCallback((taskId: string, body: string, author = 'Weel') => {
    if (!body.trim()) return
    setState((prev) => ({
      ...prev,
      comments: [
        ...prev.comments,
        {
          id: makeId('tc'),
          taskId,
          author,
          body: body.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    }))
  }, [])

  const createProject = useCallback(
    (input: { name: string; description: string; owner: string; dueDate: string }): Project => {
      const now = new Date().toISOString()
      const tempProj: Project = {
        id: makeId('proj'),
        name: input.name.trim(),
        description: input.description.trim(),
        owner: input.owner,
        status: 'active',
        startDate: now.slice(0, 10),
        dueDate: input.dueDate,
        createdAt: now,
      }
      setState((prev) => ({ ...prev, projects: [tempProj, ...prev.projects] }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('projects')
          .insert({
            workspace_id: workspaceId,
            name: tempProj.name,
            description: tempProj.description,
            status: 'active',
            owner_id: user.id,
            start_date: tempProj.startDate,
            due_date: tempProj.dueDate || null,
          })
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSyncError(`Create project failed: ${error.message}`)
              setState((prev) => ({
                ...prev,
                projects: prev.projects.filter((p) => p.id !== tempProj.id),
              }))
              return
            }
            if (data) {
              const saved = mapDbProject(data as Record<string, unknown>)
              setState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) => (p.id === tempProj.id ? saved : p)),
              }))
            }
          })
      }

      return tempProj
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const toggleProjectStatus = useCallback(
    (id: string) => {
      const current = state.projects.find((p) => p.id === id)
      if (!current) return
      const nextStatus = current.status === 'active' ? 'completed' : 'active'
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)),
      }))
      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('projects')
          .update({ status: nextStatus })
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Update project failed: ${error.message}` : 'Update project failed: no rows modified (permission denied or item missing).',
              )
              setState((prev) => ({
                ...prev,
                projects: prev.projects.map((p) => (p.id === id ? current : p)),
              }))
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.projects, isLiveSupabase, workspaceId],
  )

  const resetDemoData = useCallback(() => {
    if (isLiveSupabase) return
    setState(createInitialTasksState())
  }, [isLiveSupabase])

  return {
    state,
    isLiveSupabase,
    syncError,
    createTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    addComment,
    createProject,
    toggleProjectStatus,
    resetDemoData,
  }
}
