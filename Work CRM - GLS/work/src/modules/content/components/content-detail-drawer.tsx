import * as React from 'react'
import { format, parseISO } from 'date-fns'
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  History,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CONTENT_STAGES,
  DEFAULT_YOUTUBE_CHECKLIST,
  STATUS_META,
  TEAM_MEMBERS,
  type ContentItem,
  type ContentPriority,
  type ContentStatus,
  type ContentStudioState,
  type ContentType,
  type FormatTemplate,
} from '@/modules/content/types/content-studio'

interface ContentDetailDrawerProps {
  itemId: string | null
  state: ContentStudioState
  onClose: () => void
  onSelectItem: (id: string) => void
  onUpdate: (id: string, patch: Partial<Omit<ContentItem, 'id' | 'createdAt' | 'createdBy'>>) => void
  onDelete: (id: string) => void
  onSaveVersion: (contentId: string, body: string) => void
  onAddComment: (contentId: string, body: string) => void
  onRecordPublication: (input: {
    contentId: string
    channelId: string
    status: 'Scheduled' | 'Published'
    date: string
    url: string
  }) => void
  onCreateDerivative: (parentId: string, channelId: string, type: ContentType) => ContentItem | null
}

type DrawerTab = 'brief' | 'draft' | 'repurpose' | 'publish' | 'activity'

export const ContentDetailDrawer: React.FC<ContentDetailDrawerProps> = ({
  itemId,
  state,
  onClose,
  onSelectItem,
  onUpdate,
  onDelete,
  onSaveVersion,
  onAddComment,
  onRecordPublication,
  onCreateDerivative,
}) => {
  const item = state.items.find((i) => i.id === itemId) ?? null
  const [tab, setTab] = React.useState<DrawerTab>('brief')
  const [draftText, setDraftText] = React.useState('')
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null)
  const [commentText, setCommentText] = React.useState('')
  const [derivChannel, setDerivChannel] = React.useState(state.channels[0]?.id ?? '')
  const [derivType, setDerivType] = React.useState<ContentType>('Short')
  const [pubStatus, setPubStatus] = React.useState<'Scheduled' | 'Published'>('Scheduled')
  const [pubDate, setPubDate] = React.useState('')
  const [pubUrl, setPubUrl] = React.useState('')
  const [newVariant, setNewVariant] = React.useState('')

  const checklist = item?.prePublishChecklist?.length
    ? item.prePublishChecklist
    : DEFAULT_YOUTUBE_CHECKLIST
  const titleVariants = item?.titleVariants ?? []

  React.useEffect(() => {
    if (item) {
      setDraftText(item.draftBody)
      setPubDate(item.dueDate)
      setPubStatus(item.status === 'Published' ? 'Published' : 'Scheduled')
      const existingPub = state.publications.find((p) => p.contentId === item.id)
      setPubUrl(existingPub?.url ?? '')
      setSavedMsg(null)
    }
  }, [item?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) return null

  const parent = item.parentContentId
    ? state.items.find((i) => i.id === item.parentContentId)
    : null
  const children = state.items.filter((i) => i.parentContentId === item.id)
  const versions = state.versions
    .filter((v) => v.contentId === item.id)
    .sort((a, b) => b.versionNumber - a.versionNumber)
  const history = state.history.filter((h) => h.contentId === item.id)
  const comments = state.comments.filter((c) => c.contentId === item.id)
  const publications = state.publications.filter((p) => p.contentId === item.id)
  const channelMap = new Map(state.channels.map((ch) => [ch.id, ch]))

  const handleSaveVersion = () => {
    onSaveVersion(item.id, draftText)
    setSavedMsg('Saved new version')
    window.setTimeout(() => setSavedMsg(null), 2000)
  }

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return
    onAddComment(item.id, commentText)
    setCommentText('')
  }

  const handlePublishSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const incomplete = checklist.filter((c) => !c.done).length
    if (pubStatus === 'Scheduled' && incomplete > 0) {
      setSavedMsg(`Complete all ${checklist.length} pre-publish checklist items before scheduling (${incomplete} left).`)
      window.setTimeout(() => setSavedMsg(null), 3500)
      return
    }
    onRecordPublication({
      contentId: item.id,
      channelId: item.primaryChannelId,
      status: pubStatus,
      date: pubDate,
      url: pubUrl,
    })
    setSavedMsg(pubStatus === 'Published' ? 'Marked as Published' : 'Schedule updated')
    window.setTimeout(() => setSavedMsg(null), 2000)
  }

  const handleCreateChild = () => {
    if (!derivChannel) return
    const child = onCreateDerivative(item.id, derivChannel, derivType)
    if (child) {
      setSavedMsg(`Created derivative: ${child.type}`)
      window.setTimeout(() => setSavedMsg(null), 2500)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/35" role="dialog" aria-modal="true" aria-label="Content detail">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#E5E7EB] bg-white/95 backdrop-blur-xl shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className={cn('rounded border px-1.5 py-0.5 text-[10px] font-medium', STATUS_META[item.status].badge)}>
                {STATUS_META[item.status].label}
              </span>
              <span className="text-[11px] text-[#64748B]">{item.type}</span>
              {parent && (
                <button
                  type="button"
                  onClick={() => onSelectItem(parent.id)}
                  className="inline-flex items-center gap-1 rounded border border-brand-cyan/25 bg-brand-cyan/10 px-1.5 py-0.5 text-[10px] text-brand-cyan hover:underline"
                >
                  <GitBranch className="h-2.5 w-2.5" />
                  From: {parent.title}
                </button>
              )}
            </div>
            <input
              type="text"
              value={item.title}
              onChange={(e) => onUpdate(item.id, { title: e.target.value })}
              className="w-full bg-transparent text-[16px] font-semibold text-[#0F172A] focus:outline-none"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onDelete(item.id)
                onClose()
              }}
              aria-label="Delete content item"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E5E7EB] px-5">
          {(
            [
              { id: 'brief', label: 'Brief' },
              { id: 'draft', label: `Draft (${versions.length})` },
              { id: 'repurpose', label: `Repurpose (${children.length})` },
              { id: 'publish', label: 'Publishing' },
              { id: 'activity', label: `Activity (${history.length + comments.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'whitespace-nowrap border-b-2 px-3 py-2.5 text-[12px] font-medium transition-colors',
                tab === t.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {savedMsg && (
          <div className="flex items-center gap-1.5 border-b border-[#34D399]/20 bg-[#34D399]/10 px-5 py-2 text-[11px] font-medium text-[#047857]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {savedMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'brief' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                    Stage
                  </label>
                  <select
                    value={item.status}
                    onChange={(e) => onUpdate(item.id, { status: e.target.value as ContentStatus })}
                    className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
                  >
                    {CONTENT_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                    Channel
                  </label>
                  <select
                    value={item.primaryChannelId}
                    onChange={(e) => onUpdate(item.id, { primaryChannelId: e.target.value })}
                    className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
                  >
                    {state.channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                    Assignee
                  </label>
                  <select
                    value={item.assignee}
                    onChange={(e) => onUpdate(item.id, { assignee: e.target.value })}
                    className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
                  >
                    {TEAM_MEMBERS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                    Priority
                  </label>
                  <select
                    value={item.priority}
                    onChange={(e) => onUpdate(item.id, { priority: e.target.value as ContentPriority })}
                    className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={item.dueDate}
                    onChange={(e) => onUpdate(item.id, { dueDate: e.target.value })}
                    className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] tabular-nums focus:border-brand-cyan/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                    Objective
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={item.objective}
                    className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1.5 text-[12px] text-[#475569]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                  Title Variants (YouTube optimal ≤ 60 chars, max 100)
                </label>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-1.5 text-[12px] ring-1 ring-zinc-200">
                    <span className="truncate font-medium text-brand-navy">{item.title}</span>
                    <span
                      className={cn(
                        'ml-2 shrink-0 text-[10px] font-semibold tabular-nums',
                        item.title.length > 100
                          ? 'text-rose-600'
                          : item.title.length > 60
                            ? 'text-amber-600'
                            : 'text-emerald-600',
                      )}
                    >
                      {item.title.length}/60
                    </span>
                  </div>
                  {titleVariants.map((v, i) => (
                    <div
                      key={`${v}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 text-[12px] ring-1 ring-zinc-200/80"
                    >
                      <button
                        type="button"
                        onClick={() => onUpdate(item.id, { title: v })}
                        className="min-w-0 flex-1 truncate text-left hover:text-brand-cyan-ink"
                        title="Click to make active title"
                      >
                        {v}
                      </button>
                      <span
                        className={cn(
                          'shrink-0 text-[10px] font-semibold tabular-nums',
                          v.length > 100 ? 'text-rose-600' : v.length > 60 ? 'text-amber-600' : 'text-emerald-600',
                        )}
                      >
                        {v.length}/60
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate(item.id, {
                            titleVariants: titleVariants.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-zinc-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      value={newVariant}
                      onChange={(e) => setNewVariant(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newVariant.trim()) {
                          e.preventDefault()
                          onUpdate(item.id, {
                            titleVariants: [...titleVariants, newVariant.trim()],
                          })
                          setNewVariant('')
                        }
                      }}
                      placeholder="Add alternate title variant..."
                      className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newVariant.trim()) return
                        onUpdate(item.id, {
                          titleVariants: [...titleVariants, newVariant.trim()],
                        })
                        setNewVariant('')
                      }}
                      className="rounded-xl bg-zinc-100 px-3 py-1.5 text-[11px] font-semibold text-brand-navy hover:bg-zinc-200"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* YouTube Format Template + Hook + Shot List */}
              <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-brand-navy">
                    YouTube Production Card
                  </span>
                  <div className="inline-flex rounded-full bg-white p-0.5 ring-1 ring-zinc-200">
                    {(['Long-Form', 'Shorts'] as FormatTemplate[]).map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => onUpdate(item.id, { formatTemplate: tpl })}
                        className={cn(
                          'rounded-full px-3 py-1 text-[10px] font-semibold transition-colors',
                          (item.formatTemplate ?? 'Long-Form') === tpl
                            ? 'bg-brand-navy text-white'
                            : 'text-zinc-500 hover:text-brand-navy',
                        )}
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                    Hook {(item.formatTemplate ?? 'Long-Form') === 'Shorts' ? '(First 2–3 seconds)' : '(First 15 seconds)'}
                  </label>
                  <textarea
                    rows={2}
                    value={item.hook ?? ''}
                    onChange={(e) => onUpdate(item.id, { hook: e.target.value })}
                    placeholder={
                      (item.formatTemplate ?? 'Long-Form') === 'Shorts'
                        ? 'Bold pattern-interrupt opening line...'
                        : 'What problem/result hooks the viewer in the first 15 seconds?'
                    }
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                    Shot List / Visual Plan
                  </label>
                  <textarea
                    rows={3}
                    value={item.shotList ?? ''}
                    onChange={(e) => onUpdate(item.id, { shotList: e.target.value })}
                    placeholder={'- A-roll talking head\n- Screen recording of ad account\n- B-roll / on-screen metric callout'}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-mono text-[11.5px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                  Brief / Description
                </label>
                <textarea
                  rows={5}
                  value={item.description}
                  onChange={(e) => onUpdate(item.id, { description: e.target.value })}
                  className="w-full glass-surface rounded-[24px] px-3 py-2.5 text-[13px] leading-relaxed text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-[0.05em] text-[#64748B]">
                  Tags
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.length === 0 ? (
                    <span className="text-[12px] text-[#64748B]">No tags</span>
                  ) : (
                    item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[11px] text-[#334155]"
                      >
                        {tag}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'draft' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[12px] text-[#475569]">
                  Script / article editor (Markdown). Saving records a new version.
                </p>
                <button
                  type="button"
                  onClick={handleSaveVersion}
                  className="inline-flex items-center gap-1.5 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Version
                </button>
              </div>
              <textarea
                rows={12}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Write your video script, blog article, or social caption here..."
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-3 font-mono text-[12px] leading-relaxed text-[#1E293B] focus:border-brand-cyan/60 focus:outline-none"
              />

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <History className="h-3.5 w-3.5" />
                  Version History ({versions.length})
                </h3>
                {versions.length === 0 ? (
                  <p className="text-[12px] text-[#64748B]">No saved versions yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5E7EB] glass-surface rounded-[24px]">
                    {versions.map((v) => (
                      <div key={v.id} className="flex items-center justify-between px-3 py-2 text-[12px]">
                        <div>
                          <span className="font-semibold text-[#0F172A] tabular-nums">
                            v{v.versionNumber}
                          </span>
                          <span className="ml-2 text-[#64748B]">
                            by {v.createdBy} · {format(parseISO(v.createdAt), 'MMM d, HH:mm')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDraftText(v.body)}
                          className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2 py-0.5 text-[11px] text-[#334155] hover:bg-[#F1F5F9]"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'repurpose' && (
            <div className="space-y-5">
              <div className="glass-surface rounded-[24px] p-4">
                <h3 className="text-[13px] font-semibold text-[#0F172A]">
                  Create Derivative Content
                </h3>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Spawn a linked child item for another channel while keeping the parent reference.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={derivChannel}
                    onChange={(e) => setDerivChannel(e.target.value)}
                    className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A]"
                  >
                    {state.channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={derivType}
                    onChange={(e) => setDerivType(e.target.value as ContentType)}
                    className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A]"
                  >
                    <option value="Short">Short</option>
                    <option value="Social">Social</option>
                    <option value="Blog">Blog</option>
                    <option value="Video">Video</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateChild}
                    className="inline-flex items-center justify-center gap-1 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Create Derivative
                  </button>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  Linked Derivatives ({children.length})
                </h3>
                {children.length === 0 ? (
                  <p className="text-[12px] text-[#64748B]">
                    No derivative content created from this item yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E5E7EB] glass-surface rounded-[24px]">
                    {children.map((ch) => {
                      const dest = channelMap.get(ch.primaryChannelId)
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onSelectItem(ch.id)}
                          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#F8FAFC]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-medium text-[#0F172A]">
                              {ch.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#64748B]">
                              {ch.type} · {dest?.name ?? '—'} · Due {ch.dueDate}
                            </p>
                          </div>
                          <span className={cn('shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium', STATUS_META[ch.status].badge)}>
                            {ch.status}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'publish' && (
            <div className="space-y-5">
              <form
                onSubmit={handlePublishSubmit}
                className="space-y-3 glass-surface rounded-[24px] p-4"
              >
                <h3 className="text-[13px] font-semibold text-[#0F172A]">
                  Schedule / Confirm Publication
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">
                      Status
                    </label>
                    <select
                      value={pubStatus}
                      onChange={(e) => setPubStatus(e.target.value as 'Scheduled' | 'Published')}
                      className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A]"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Published">Published</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">
                      Date
                    </label>
                    <input
                      type="date"
                      value={pubDate}
                      onChange={(e) => setPubDate(e.target.value)}
                      className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">
                    Published URL (optional when scheduled)
                  </label>
                  <input
                    type="url"
                    value={pubUrl}
                    onChange={(e) => setPubUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8]"
                  />
                </div>
                <div className="rounded-2xl bg-zinc-50/90 p-3 ring-1 ring-zinc-200/70">
                  <p className="mb-2 text-[11px] font-bold text-brand-navy">
                    Pre-Publish Checklist ({checklist.filter((c) => c.done).length}/{checklist.length})
                  </p>
                  <div className="space-y-1.5">
                    {checklist.map((c) => (
                      <label
                        key={c.id}
                        className="flex cursor-pointer items-center gap-2 text-[12px] text-zinc-700"
                      >
                        <input
                          type="checkbox"
                          checked={c.done}
                          onChange={() =>
                            onUpdate(item.id, {
                              prePublishChecklist: checklist.map((x) =>
                                x.id === c.id ? { ...x, done: !x.done } : x,
                              ),
                            })
                          }
                        />
                        <span className={cn(c.done && 'text-zinc-400 line-through')}>{c.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded bg-brand-navy px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
                >
                  {pubStatus === 'Published' ? 'Confirm Published' : 'Save Schedule'}
                </button>
              </form>

              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  Publication Records ({publications.length})
                </h3>
                {publications.length === 0 ? (
                  <p className="text-[12px] text-[#64748B]">No publication records yet.</p>
                ) : (
                  <div className="divide-y divide-[#E5E7EB] glass-surface rounded-[24px]">
                    {publications.map((pub) => {
                      const ch = channelMap.get(pub.channelId)
                      return (
                        <div key={pub.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[12px]">
                          <div>
                            <p className="font-medium text-[#0F172A]">
                              {ch?.name ?? 'Channel'} ·{' '}
                              <span className={pub.status === 'Published' ? 'text-[#047857]' : 'text-brand-cyan'}>
                                {pub.status}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                              {pub.publishedAt
                                ? `Published ${format(parseISO(pub.publishedAt), 'MMM d, yyyy')}`
                                : pub.scheduledAt
                                  ? `Scheduled ${format(parseISO(pub.scheduledAt), 'MMM d, yyyy')}`
                                  : '—'}
                            </p>
                          </div>
                          {pub.url && (
                            <a
                              href={pub.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-brand-cyan hover:underline"
                            >
                              Open URL
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'activity' && (
            <div className="space-y-6">
              {/* Comments */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Comments ({comments.length})
                </h3>
                <div className="space-y-2 mb-3">
                  {comments.length === 0 ? (
                    <p className="text-[12px] text-[#64748B]">No comments yet.</p>
                  ) : (
                    comments.map((cm) => (
                      <div key={cm.id} className="glass-surface rounded-[24px] p-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#0F172A]">{cm.author}</span>
                          <span className="text-[#64748B] tabular-nums">
                            {format(parseISO(cm.createdAt), 'MMM d, HH:mm')}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] text-[#334155]">{cm.body}</p>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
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

              {/* Status History */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <History className="h-3.5 w-3.5" />
                  Status History ({history.length})
                </h3>
                <div className="divide-y divide-[#E5E7EB] glass-surface rounded-[24px]">
                  {history.map((h) => (
                    <div key={h.id} className="flex items-start justify-between gap-2 px-3 py-2.5 text-[12px]">
                      <div>
                        <span className="font-medium text-[#0F172A]">{h.changedBy}</span>{' '}
                        <span className="text-[#64748B]">
                          {h.oldStatus ? `${h.oldStatus} → ${h.newStatus}` : `Created as ${h.newStatus}`}
                        </span>
                        {h.note && <p className="mt-0.5 text-[11px] text-[#475569]">{h.note}</p>}
                      </div>
                      <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                        {format(parseISO(h.changedAt), 'MMM d, HH:mm')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
