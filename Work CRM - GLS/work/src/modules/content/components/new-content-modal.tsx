import * as React from 'react'
import { format } from 'date-fns'
import { X } from 'lucide-react'
import {
  CONTENT_STAGES,
  TEAM_MEMBERS,
  type Channel,
  type ContentObjective,
  type ContentPriority,
  type ContentStatus,
  type ContentType,
} from '@/modules/content/types/content-studio'
import type { CreateContentInput } from '@/modules/content/hooks/use-content-studio'

interface NewContentModalProps {
  open: boolean
  channels: Channel[]
  defaultStatus?: ContentStatus
  onClose: () => void
  onCreate: (input: CreateContentInput) => void
}

const CONTENT_TYPES: ContentType[] = ['Video', 'Blog', 'Social', 'Short', 'Case Study']
const OBJECTIVES: ContentObjective[] = [
  'Education',
  'Authority',
  'LeadGen',
  'BrandAwareness',
  'Testimonial',
]
const PRIORITIES: ContentPriority[] = ['Low', 'Normal', 'High']

export const NewContentModal: React.FC<NewContentModalProps> = ({
  open,
  channels,
  defaultStatus = 'Idea',
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [type, setType] = React.useState<ContentType>('Video')
  const [objective, setObjective] = React.useState<ContentObjective>('Education')
  const [status, setStatus] = React.useState<ContentStatus>(defaultStatus)
  const [priority, setPriority] = React.useState<ContentPriority>('Normal')
  const [channelId, setChannelId] = React.useState(channels[0]?.id ?? '')
  const [assignee, setAssignee] = React.useState<string>(TEAM_MEMBERS[0])
  const [dueDate, setDueDate] = React.useState(format(new Date(), 'yyyy-MM-dd'))
  const [tagsText, setTagsText] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (open) {
      setStatus(defaultStatus)
      setChannelId((prev) => prev || channels[0]?.id || '')
      setError(null)
    }
  }, [open, defaultStatus, channels])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    if (!channelId) {
      setError('Please select a primary channel.')
      return
    }
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    onCreate({
      title,
      description,
      type,
      objective,
      status,
      priority,
      primaryChannelId: channelId,
      assignee,
      dueDate,
      tags,
    })

    setTitle('')
    setDescription('')
    setTagsText('')
    setError(null)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create new content item"
    >
      <div className="w-full max-w-lg glass-surface rounded-[24px] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
          <h2 className="text-[14px] font-semibold text-[#0F172A]">New Content Item</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#B91C1C]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Google Ads Landing Page Breakdown"
              className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[13px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
              Description / Brief
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Core angle, target audience, and key takeaways..."
              className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[13px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Primary Channel *
              </label>
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name} ({ch.platform})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Content Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ContentType)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {CONTENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Stage
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {CONTENT_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ContentPriority)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Objective
              </label>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value as ContentObjective)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {OBJECTIVES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Assignee
              </label>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
              >
                {TEAM_MEMBERS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.04em] text-[#475569]">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Google Ads, SEO, Case Study"
              className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E5E7EB] bg-transparent px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-brand-navy px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-brand-navy/90"
            >
              Create Content
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
