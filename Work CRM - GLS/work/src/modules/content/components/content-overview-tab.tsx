import * as React from 'react'
import { format, isBefore, parseISO, startOfDay } from 'date-fns'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FilePenLine,
  GitBranch,
  Plus,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { StatCard } from '@/components/ui/stat-card'
import {
  STATUS_META,
  type ContentStudioState,
  type ContentStudioTab,
} from '@/modules/content/types/content-studio'

interface ContentOverviewTabProps {
  state: ContentStudioState
  onOpenItem: (id: string) => void
  onNavigateTab: (tab: ContentStudioTab) => void
  onNewContent: () => void
}

export const ContentOverviewTab: React.FC<ContentOverviewTabProps> = ({
  state,
  onOpenItem,
  onNavigateTab,
  onNewContent,
}) => {
  const today = startOfDay(new Date())
  const channelMap = React.useMemo(
    () => new Map(state.channels.map((ch) => [ch.id, ch])),
    [state.channels],
  )

  const counts = React.useMemo(() => {
    const inProgress = state.items.filter((i) =>
      ['Idea', 'Research', 'Script'].includes(i.status),
    ).length
    const pendingReview = state.items.filter((i) => i.status === 'Review').length
    const scheduled = state.items.filter((i) => i.status === 'Scheduled').length
    const published = state.items.filter((i) => i.status === 'Published').length
    const derivatives = state.items.filter((i) => Boolean(i.parentContentId)).length
    return { inProgress, pendingReview, scheduled, published, derivatives }
  }, [state.items])

  const upcoming = React.useMemo(
    () =>
      state.items
        .filter((i) => i.status === 'Scheduled' || (i.status === 'Review' && i.dueDate))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 6),
    [state.items],
  )

  const overdue = React.useMemo(
    () =>
      state.items.filter((i) => {
        if (i.status === 'Published' || !i.dueDate) return false
        try {
          return isBefore(parseISO(i.dueDate), today)
        } catch {
          return false
        }
      }),
    [state.items, today],
  )

  const recentActivity = React.useMemo(() => state.history.slice(0, 7), [state.history])
  const itemMap = React.useMemo(() => new Map(state.items.map((i) => [i.id, i])), [state.items])

  return (
    <div className="space-y-6">
      <Section
        title="Pipeline Snapshot"
        description="Live content counts across all channels"
        contentClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
      >
        <StatCard title="In progress" value={counts.inProgress} subtitle="Idea, research & draft" icon={FilePenLine} />
        <StatCard
          title="Pending review"
          value={counts.pendingReview}
          subtitle="Awaiting sign-off"
          icon={Clock}
          tone={counts.pendingReview > 0 ? 'warning' : 'default'}
        />
        <StatCard title="Scheduled" value={counts.scheduled} subtitle="Ready to publish" icon={Calendar} />
        <StatCard title="Published" value={counts.published} subtitle="Live on channels" icon={CheckCircle2} tone="positive" />
        <StatCard title="Derivatives" value={counts.derivatives} subtitle="Repurposed assets" icon={GitBranch} />
      </Section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Upcoming Publishing */}
        <Section
          title="Upcoming Publishing"
          className="lg:col-span-2"
          rightAction={
            <button
              type="button"
              onClick={() => onNavigateTab('calendar')}
              className="text-[11px] font-medium text-brand-cyan hover:underline"
            >
              Open calendar
            </button>
          }
        >
          <div className="glass-surface rounded-[24px] divide-y divide-[#E5E7EB]">
            {upcoming.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-[#64748B]">
                No upcoming scheduled content.
              </div>
            ) : (
              upcoming.map((item) => {
                const channel = channelMap.get(item.primaryChannelId)
                const meta = STATUS_META[item.status]
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenItem(item.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#0F172A]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {channel ? `${channel.name} · ${channel.platform}` : 'Unassigned'} · {item.assignee}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                          meta.badge,
                        )}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-[#475569] tabular-nums">
                        {item.dueDate}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </Section>

        {/* Overdue & Quick Actions */}
        <div className="space-y-4">
          <Section title="Overdue Items">
            <div className="glass-surface rounded-[24px] divide-y divide-[#E5E7EB]">
              {overdue.length === 0 ? (
                <div className="flex items-center gap-2 p-4 text-[12px] text-[#047857]">
                  <CheckCircle2 className="h-4 w-4" />
                  All items are on schedule.
                </div>
              ) : (
                overdue.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenItem(item.id)}
                    className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[#0F172A]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#DC2626] tabular-nums">
                        Due {item.dueDate} · {item.assignee}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </Section>

          <Section title="Quick Actions">
            <div className="grid grid-cols-1 gap-2 glass-surface rounded-[24px] p-3">
              <button
                type="button"
                onClick={onNewContent}
                className="flex items-center gap-2 rounded border border-brand-cyan/30 bg-brand-cyan/10 px-3 py-2 text-[12px] font-medium text-brand-cyan transition-colors hover:bg-brand-cyan/15"
              >
                <Plus className="h-3.5 w-3.5" />
                New Content Item
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('planner')}
                className="flex items-center justify-between rounded border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#334155] transition-colors hover:bg-[#F1F5F9]"
              >
                <span>Open Kanban Planner</span>
                <span className="text-[11px] text-[#64748B] tabular-nums">{state.items.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('research')}
                className="flex items-center justify-between rounded border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#334155] transition-colors hover:bg-[#F1F5F9]"
              >
                <span>Capture Research Note</span>
                <span className="text-[11px] text-[#64748B] tabular-nums">{state.researchNotes.length}</span>
              </button>
            </div>
          </Section>
        </div>
      </div>

      {/* Recent Activity */}
      <Section title="Recent Activity" description="Latest workflow transitions">
        <div className="glass-surface rounded-[24px] divide-y divide-[#E5E7EB]">
          {recentActivity.length === 0 ? (
            <div className="p-5 text-[12px] text-[#64748B]">No recent status changes yet.</div>
          ) : (
            recentActivity.map((entry) => {
              const item = itemMap.get(entry.contentId)
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', STATUS_META[entry.newStatus].dot)} />
                    <span className="font-medium text-[#0F172A]">{entry.changedBy}</span>
                    <span className="text-[#64748B]">
                      {entry.oldStatus ? `moved` : `created`}
                    </span>
                    <button
                      type="button"
                      onClick={() => item && onOpenItem(item.id)}
                      className="truncate font-medium text-brand-cyan hover:underline"
                    >
                      {item?.title ?? 'Deleted item'}
                    </button>
                    <span className="text-[#64748B]">to</span>
                    <span className="font-medium text-[#334155]">{entry.newStatus}</span>
                  </div>
                  <span className="text-[11px] text-[#64748B] tabular-nums">
                    {format(parseISO(entry.changedAt), 'MMM d, HH:mm')}
                  </span>
                </div>
              )
            })
          )}
        </div>
      </Section>
    </div>
  )
}
