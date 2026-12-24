export type TaskStatus = 'todo' | 'in-progress' | 'done'
export type TaskPriority = 'Low' | 'Normal' | 'High' | 'Urgent'
export type ProjectStatus = 'active' | 'completed'

export interface Project {
  id: string
  name: string
  description: string
  owner: string
  status: ProjectStatus
  startDate: string
  dueDate: string
  createdAt: string
}

export interface TaskLink {
  entityType: 'content' | 'lead' | 'general'
  entityId: string
  label: string
}

export interface TaskComment {
  id: string
  taskId: string
  author: string
  body: string
  createdAt: string
}

export interface OpsTask {
  id: string
  projectId: string | null
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  assignee: string
  dueDate: string // YYYY-MM-DD
  completedAt: string | null
  linkedEntity: TaskLink | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface TasksStoreState {
  projects: Project[]
  tasks: OpsTask[]
  comments: TaskComment[]
}

export type TasksTab = 'my-tasks' | 'team' | 'projects'

export const OPS_TEAM = ['Weel', 'Alex', 'Maya', 'Sam'] as const

export const TASK_STATUS_META: Record<TaskStatus, { label: string; dot: string; badge: string }> = {
  todo: {
    label: 'To Do',
    dot: 'bg-[#64748B]',
    badge: 'border-[#E5E7EB] bg-[#F8FAFC] text-[#475569]',
  },
  'in-progress': {
    label: 'In Progress',
    dot: 'bg-brand-cyan',
    badge: 'border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490]',
  },
  done: {
    label: 'Done',
    dot: 'bg-[#34D399]',
    badge: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
}

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; className: string }> = {
  Low: { label: 'Low', className: 'text-[#64748B]' },
  Normal: { label: 'Normal', className: 'text-[#475569]' },
  High: { label: 'High', className: 'text-[#D97706]' },
  Urgent: { label: 'Urgent', className: 'text-[#DC2626]' },
}
