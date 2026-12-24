import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { subDays, format, isAfter, isBefore, parseISO, startOfDay } from 'date-fns'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { useAuth } from '@/app/auth'
import {
  overviewSampleDataByRange,
  type DateRangeKey,
  type OverviewDataset,
} from '@/data/overview-sample-data'
import type { ChartDataPoint } from '@/components/ui/chart-panel'

function getRangeStart(range: DateRangeKey): Date | null {
  const now = startOfDay(new Date())
  if (range === '7d') return subDays(now, 7)
  if (range === '30d') return subDays(now, 30)
  if (range === '90d') return subDays(now, 90)
  return null
}

function inRange(dateStr: string | null | undefined, start: Date | null): boolean {
  if (!start) return true
  if (!dateStr) return false
  try {
    return !isBefore(parseISO(dateStr), start)
  } catch {
    return false
  }
}

function bucketDates(
  dates: Array<string | null | undefined>,
  range: DateRangeKey,
): ChartDataPoint[] {
  const counts = new Map<string, number>()
  const fmt = range === '7d' ? 'EEE' : range === '30d' ? 'MMM d' : 'MMM'

  dates.forEach((raw) => {
    if (!raw) return
    try {
      const key = format(parseISO(raw), fmt)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    } catch {
      // skip invalid timestamp
    }
  })

  return Array.from(counts.entries()).map(([label, value]) => ({ label, value }))
}

function countByField(values: Array<string | null | undefined>): ChartDataPoint[] {
  const counts = new Map<string, number>()
  values.forEach((raw) => {
    const key = raw ? raw.charAt(0).toUpperCase() + raw.slice(1).replace(/[-_]/g, ' ') : 'Other'
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })
  return Array.from(counts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
}

export interface OverviewDataState {
  data: OverviewDataset
  loading: boolean
  isFetching: boolean
  errors: {
    content: string | null
    leads: string | null
    tasks: string | null
  }
  sampleFlags: {
    content: boolean
    leads: boolean
    tasks: boolean
  }
  refetchAll: () => void
  lastUpdated: Date | null
}

export function useOverviewData(range: DateRangeKey): OverviewDataState {
  const { user } = useAuth()
  const isSignedIn = Boolean(user?.id)

  const liveQuery = useQuery({
    queryKey: ['overview-live', user?.id],
    enabled: isSignedIn,
    staleTime: 30_000,
    queryFn: async () => {
      const wsId = await getActiveWorkspaceId(user.id)
      if (!wsId) throw new Error('No active workspace found.')

      const [contentRes, leadsRes, tasksRes] = await Promise.all([
        supabase
          .from('content_items')
          .select('id, status, created_at, updated_at')
          .eq('workspace_id', wsId),
        supabase
          .from('leads')
          .select('id, source, created_at')
          .eq('workspace_id', wsId),
        supabase
          .from('tasks')
          .select('id, status, priority, due_date, completed_at, created_at, updated_at')
          .eq('workspace_id', wsId),
      ])

      if (contentRes.error) throw contentRes.error
      if (leadsRes.error) throw leadsRes.error
      if (tasksRes.error) throw tasksRes.error

      return {
        content: contentRes.data ?? [],
        leads: leadsRes.data ?? [],
        tasks: tasksRes.data ?? [],
      }
    },
  })

  const sample = overviewSampleDataByRange[range]

  return useMemo<OverviewDataState>(() => {
    const start = getRangeStart(range)
    const now = startOfDay(new Date())

    if (!isSignedIn || liveQuery.isError || !liveQuery.data) {
      return {
        data: sample,
        loading: isSignedIn && liveQuery.isLoading,
        isFetching: isSignedIn && liveQuery.isFetching,
        errors: {
          content: liveQuery.error instanceof Error ? liveQuery.error.message : null,
          leads: null,
          tasks: null,
        },
        sampleFlags: {
          content: true,
          leads: true,
          tasks: true,
        },
        refetchAll: () => {
          if (isSignedIn) void liveQuery.refetch()
        },
        lastUpdated: liveQuery.dataUpdatedAt > 0 ? new Date(liveQuery.dataUpdatedAt) : null,
      }
    }

    const { content, leads, tasks } = liveQuery.data

    // Content metrics
    const publishedInRange = content.filter(
      (c) => c.status === 'Published' && inRange(c.updated_at || c.created_at, start),
    )
    const inProgress = content.filter((c) => c.status !== 'Published')

    // Leads metrics
    const leadsInRange = leads.filter((l) => inRange(l.created_at, start))

    // Tasks metrics
    const openTasks = tasks.filter((t) => t.status !== 'done')
    const highPriorityOpen = openTasks.filter(
      (t) => t.priority === 'High' || t.priority === 'Urgent',
    ).length
    const overdueTasks = openTasks.filter((t) => {
      if (!t.due_date) return false
      try {
        return isAfter(now, parseISO(t.due_date))
      } catch {
        return false
      }
    })
    const completedInRange = tasks.filter(
      (t) => t.status === 'done' && inRange(t.completed_at || t.updated_at || t.created_at, start),
    )

    return {
      data: {
        stats: {
          contentPublished: {
            value: publishedInRange.length,
            subtitle: range === 'all' ? 'All time' : `Last ${range.toUpperCase()}`,
            delta: `${content.length} total`,
            trend: 'neutral',
          },
          contentInProgress: {
            value: inProgress.length,
            subtitle: 'Active pipeline',
            delta: inProgress.length > 0 ? 'Active' : 'Clear',
            trend: 'neutral',
          },
          newLeads: {
            value: leadsInRange.length,
            subtitle: range === 'all' ? 'All time' : `Last ${range.toUpperCase()}`,
            delta: `${leads.length} total`,
            trend: 'neutral',
          },
          openTasks: {
            value: openTasks.length,
            subtitle: `${highPriorityOpen} high priority`,
            delta: `${tasks.length} total`,
            trend: 'neutral',
          },
          overdueTasks: {
            value: overdueTasks.length,
            subtitle: overdueTasks.length > 0 ? 'Past due date' : 'All on track',
            delta: overdueTasks.length > 0 ? 'Review' : 'Clear',
            trend: overdueTasks.length > 0 ? 'down' : 'up',
          },
        },
        charts: {
          contentPublishedOverTime: bucketDates(
            publishedInRange.map((c) => c.updated_at || c.created_at),
            range,
          ),
          contentByStatus: countByField(content.map((c) => c.status)),
          leadsBySource: countByField(leadsInRange.map((l) => l.source)),
          tasksCompletedOverTime: bucketDates(
            completedInRange.map((t) => t.completed_at || t.updated_at || t.created_at),
            range,
          ),
        },
      },
      loading: false,
      isFetching: liveQuery.isFetching,
      errors: { content: null, leads: null, tasks: null },
      sampleFlags: { content: false, leads: false, tasks: false },
      refetchAll: () => {
        void liveQuery.refetch()
      },
      lastUpdated: liveQuery.dataUpdatedAt > 0 ? new Date(liveQuery.dataUpdatedAt) : null,
    }
  }, [isSignedIn, liveQuery.data, liveQuery.isLoading, liveQuery.isFetching, liveQuery.isError, liveQuery.error, liveQuery.dataUpdatedAt, range, sample])
}
