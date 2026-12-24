import * as React from 'react'
import { format, parseISO } from 'date-fns'
import { Link2, MessageSquare, Send, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  OPS_TEAM,
  TASK_STATUS_META,
  type OpsTask,
  type Project,
  type TaskComment,
  type TaskPriority,
  type TaskStatus,
} from '@/modules/tasks/types/daily-ops'

interface TaskDetailDrawerProps {
  task: OpsTask | null
  projects: Project[]
  comments: TaskComment[]
  onClose: () => void
  onUpdate: (id: string, patch: Partial<Omit<OpsTask, 'id' | 'createdAt' | 'createdBy'>>) => void
  onDelete: (id: string) => void
  onAddComment: (taskId: string, body: string) => void
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  task,
  projects,
  comments,
  onClose,
  onUpdate,
  onDelete,
  onAddComment,
}) => {
  const [commentText, setCommentText] = React.useState('')

  if (!task) return null

  const taskComments = comments.filter((c) => c.taskId === task.id)

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return
    onAddComment(task.id, commentText)
    setCommentText('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/35"
      role="dialog"
      aria-modal="true"
      aria-label="Task detail"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#E5E7EB] bg-white/95 backdrop-blur-xl shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
          <div className="min-w-0 flex-1">
            <span
              className={cn(
                'inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium',
                TASK_STATUS_META[task.status].badge,
              )}
            >
              {TASK_STATUS_META[task.status].label}
            </span>
            <input
              type="text"
              value={task.title}
              onChange={(e) => onUpdate(task.id, { title: e.target.value })}
              className="mt-2 w-full bg-transparent text-[16px] font-semibold text-[#0F172A] focus:outline-none"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onDelete(task.id)
                onClose()
              }}
              aria-label="Delete task"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close task drawer"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                Status
              </label>
              <select
                value={task.status}
                onChange={(e) => onUpdate(task.id, { status: e.target.value as TaskStatus })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                Priority
              </label>
              <select
                value={task.priority}
                onChange={(e) => onUpdate(task.id, { priority: e.target.value as TaskPriority })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                Assignee
              </label>
              <select
                value={task.assignee}
                onChange={(e) => onUpdate(task.id, { assignee: e.target.value })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {OPS_TEAM.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                Due Date
              </label>
              <input
                type="date"
                value={task.dueDate}
                onChange={(e) => onUpdate(task.id, { dueDate: e.target.value })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] tabular-nums focus:border-brand-cyan/60 focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                Project
              </label>
              <select
                value={task.projectId ?? ''}
                onChange={(e) => onUpdate(task.id, { projectId: e.target.value || null })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                <option value="">No project (General)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {task.linkedEntity && (
            <div className="flex items-center gap-2 rounded-md border border-brand-cyan/25 bg-brand-cyan/10 px-3 py-2 text-[12px] text-brand-cyan">
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                Linked {task.linkedEntity.entityType}: <strong>{task.linkedEntity.label}</strong>
              </span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
              Notes / Details
            </label>
            <textarea
              rows={4}
              value={task.description}
              onChange={(e) => onUpdate(task.id, { description: e.target.value })}
              placeholder="Add acceptance criteria or context..."
              className="w-full glass-surface rounded-[24px] px-3 py-2 text-[13px] leading-relaxed text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
            />
          </div>

          {/* Comments */}
          <div className="border-t border-[#E5E7EB] pt-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
              <MessageSquare className="h-3.5 w-3.5" />
              Comments ({taskComments.length})
            </h3>
            <div className="mb-3 space-y-2">
              {taskComments.length === 0 ? (
                <p className="text-[12px] text-[#64748B]">No comments yet.</p>
              ) : (
                taskComments.map((cm) => (
                  <div key={cm.id} className="rounded border border-[#E5E7EB] bg-[#FFFFFF] p-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#0F172A]">{cm.author}</span>
                      <span className="text-[#64748B] tabular-nums">
                        {format(parseISO(cm.createdAt), 'MMM d, HH:mm')}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[#334155]">{cm.body}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSubmitComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded bg-[#E2E8F0] px-3 py-1.5 text-[12px] font-medium text-[#0F172A] hover:bg-[#E2E8F0]"
              >
                <Send className="h-3.5 w-3.5" />
                Post
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
