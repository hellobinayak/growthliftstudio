import * as React from 'react'
import { ArrowUpDown, GitBranch, Kanban, List, Plus, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CONTENT_STAGES,
  PRIORITY_META,
  STATUS_META,
  TEAM_MEMBERS,
  type ContentStatus,
  type ContentStudioState,
} from '@/modules/content/types/content-studio'

interface ContentPlannerTabProps {
  state: ContentStudioState
  onOpenItem: (id: string) => void
  onMoveStatus: (id: string, status: ContentStatus) => void
  onNewContent: (defaultStatus?: ContentStatus) => void
}

type SortKey = 'dueDate' | 'title' | 'status' | 'priority'

export const ContentPlannerTab: React.FC<ContentPlannerTabProps> = ({
  state,
  onOpenItem,
  onMoveStatus,
  onNewContent,
}) => {
  const [view, setView] = React.useState<'kanban' | 'table'>('kanban')
  const [search, setSearch] = React.useState('')
  const [channelFilter, setChannelFilter] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [assigneeFilter, setAssigneeFilter] = React.useState('all')
  const [priorityFilter, setPriorityFilter] = React.useState('all')
  const [sortKey, setSortKey] = React.useState<SortKey>('dueDate')
  const [sortAsc, setSortAsc] = React.useState(true)
  const [draggedId, setDraggedId] = React.useState<string | null>(null)
  const [dropTargetStage, setDropTargetStage] = React.useState<ContentStatus | null>(null)

  const channelMap = React.useMemo(
    () => new Map(state.channels.map((ch) => [ch.id, ch])),
    [state.channels],
  )

  const derivativeCountMap = React.useMemo(() => {
    const counts = new Map<string, number>()
    state.items.forEach((i) => {
      if (i.parentContentId) {
        counts.set(i.parentContentId, (counts.get(i.parentContentId) ?? 0) + 1)
      }
    })
    return counts
  }, [state.items])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = state.items.filter((item) => {
      if (channelFilter !== 'all' && item.primaryChannelId !== channelFilter) return false
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (assigneeFilter !== 'all' && item.assignee !== assigneeFilter) return false
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false
      if (q) {
        const hay = `${item.title} ${item.description} ${item.tags.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const prioRank = { High: 3, Normal: 2, Low: 1 }
    return [...list].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'dueDate') cmp = a.dueDate.localeCompare(b.dueDate)
      else if (sortKey === 'title') cmp = a.title.localeCompare(b.title)
      else if (sortKey === 'status') cmp = CONTENT_STAGES.indexOf(a.status) - CONTENT_STAGES.indexOf(b.status)
      else if (sortKey === 'priority') cmp = prioRank[b.priority] - prioRank[a.priority]
      return sortAsc ? cmp : -cmp
    })
  }, [state.items, search, channelFilter, statusFilter, assigneeFilter, priorityFilter, sortKey, sortAsc])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((prev) => !prev)
    else {
      setSortKey(key)
      setSortAsc(true)
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter & View Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 glass-surface rounded-[24px] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or tags..."
              className="w-48 rounded border border-[#E5E7EB] bg-[#F7F8FA] py-1.5 pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none sm:w-56"
            />
          </div>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter by channel"
            className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] focus:border-brand-cyan/60 focus:outline-none"
          >
            <option value="all">All channels</option>
            {state.channels.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] focus:border-brand-cyan/60 focus:outline-none"
          >
            <option value="all">All stages</option>
            {CONTENT_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            aria-label="Filter by assignee"
            className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] focus:border-brand-cyan/60 focus:outline-none"
          >
            <option value="all">All assignees</option>
            {TEAM_MEMBERS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] focus:border-brand-cyan/60 focus:outline-none"
          >
            <option value="all">All priorities</option>
            <option value="High">High</option>
            <option value="Normal">Normal</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#64748B] tabular-nums">
            {filtered.length} items
          </span>
          <div className="inline-flex rounded border border-[#E5E7EB] bg-[#F7F8FA] p-0.5">
            <button
              type="button"
              onClick={() => setView('kanban')}
              aria-pressed={view === 'kanban'}
              className={cn(
                'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors',
                view === 'kanban' ? 'bg-brand-navy text-white' : 'text-[#64748B] hover:text-[#334155]',
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              aria-pressed={view === 'table'}
              className={cn(
                'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors',
                view === 'table' ? 'bg-brand-navy text-white' : 'text-[#64748B] hover:text-[#334155]',
              )}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      {view === 'kanban' ? (
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1080px] grid-cols-6 gap-3">
            {CONTENT_STAGES.map((stage) => {
              const stageItems = filtered.filter((i) => i.status === stage)
              const meta = STATUS_META[stage]
              const isDropActive = dropTargetStage === stage

              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault()
                    if (dropTargetStage !== stage) setDropTargetStage(stage)
                  }}
                  onDragLeave={() => setDropTargetStage(null)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDropTargetStage(null)
                    if (draggedId) {
                      onMoveStatus(draggedId, stage)
                      setDraggedId(null)
                    }
                  }}
                  className={cn(
                    'flex min-h-[420px] flex-col rounded-md border bg-[#F4F5F7] transition-colors',
                    isDropActive ? 'border-brand-cyan/60 bg-[#FFFFFF]' : 'border-[#E5E7EB]',
                  )}
                >
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={cn('h-2 w-2 rounded-full shrink-0', meta.dot)} />
                      <h3 className="truncate text-[12px] font-semibold text-[#334155]">
                        {meta.label}
                      </h3>
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        {stageItems.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNewContent(stage)}
                      aria-label={`Add item to ${stage}`}
                      className="rounded p-0.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-2">
                    {stageItems.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded border border-dashed border-[#E5E7EB] px-2 py-6 text-center text-[11px] text-[#64748B]">
                        Drop here
                      </div>
                    ) : (
                      stageItems.map((item) => {
                        const channel = channelMap.get(item.primaryChannelId)
                        return (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={() => setDraggedId(item.id)}
                            onDragEnd={() => {
                              setDraggedId(null)
                              setDropTargetStage(null)
                            }}
                            onClick={() => onOpenItem(item.id)}
                            className={cn(
                              'cursor-pointer glass-surface rounded-[24px] p-3 transition-colors hover:border-[#94A3B8]',
                              draggedId === item.id && 'opacity-50',
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[12px] font-medium leading-snug text-[#0F172A]">
                                {item.title}
                              </p>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {channel && (
                                <span className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] text-[#475569]">
                                  {channel.platform}
                                </span>
                              )}
                              <span className="rounded border border-zinc-200/70 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                                {item.type}
                              </span>
                              {item.parentContentId && (
                                <span className="inline-flex items-center gap-0.5 rounded border border-cyan-200 bg-cyan-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-cyan-ink">
                                  <GitBranch className="h-2.5 w-2.5" />
                                  Derivative
                                </span>
                              )}
                              {(derivativeCountMap.get(item.id) ?? 0) > 0 && (
                                <span className="inline-flex items-center gap-0.5 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 tabular-nums">
                                  <GitBranch className="h-2.5 w-2.5" />
                                  {derivativeCountMap.get(item.id)} derived
                                </span>
                              )}
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#64748B]">
                              <span className={PRIORITY_META[item.priority].className}>
                                {item.priority}
                              </span>
                              <span className="tabular-nums">{item.dueDate}</span>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* Table View */
        <div className="overflow-x-auto glass-surface rounded-[24px]">
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] font-medium uppercase tracking-[0.04em] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">
                  <button type="button" onClick={() => handleSort('title')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                    Title <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Objective</th>
                <th className="px-3 py-2.5">Channel</th>
                <th className="px-3 py-2.5">
                  <button type="button" onClick={() => handleSort('status')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                    Stage <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5">
                  <button type="button" onClick={() => handleSort('priority')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                    Priority <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-2.5">Tags</th>
                <th className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => handleSort('dueDate')} className="inline-flex items-center gap-1 hover:text-[#0F172A]">
                    Due Date <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No content items match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const channel = channelMap.get(item.primaryChannelId)
                  const derivedCount = derivativeCountMap.get(item.id) ?? 0
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onOpenItem(item.id)}
                      className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-[#0F172A]">{item.title}</span>
                          {item.parentContentId && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-cyan-200 bg-cyan-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-cyan-ink">
                              <GitBranch className="h-2.5 w-2.5" />
                              Derived
                            </span>
                          )}
                          {derivedCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 tabular-nums">
                              <GitBranch className="h-2.5 w-2.5" />
                              {derivedCount} derived
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#475569]">{item.type}</td>
                      <td className="px-3 py-3 text-[#475569]">{item.objective}</td>
                      <td className="px-3 py-3 text-[#475569]">
                        {channel ? channel.name : '—'}
                      </td>
                      <td
                        className="px-3 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          value={item.status}
                          aria-label={`Change stage for ${item.title}`}
                          onChange={(e) => onMoveStatus(item.id, e.target.value as ContentStatus)}
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold focus:outline-none focus:ring-2 focus:ring-brand-cyan/50',
                            STATUS_META[item.status].badge,
                          )}
                        >
                          {CONTENT_STAGES.map((st) => (
                            <option key={st} value={st} className="bg-white text-brand-navy">
                              {STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={cn('px-3 py-3 font-medium', PRIORITY_META[item.priority].className)}>
                        {item.priority}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {item.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] text-[#475569]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-[#475569] tabular-nums">
                        {item.dueDate}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
