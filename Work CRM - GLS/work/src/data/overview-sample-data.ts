import type { ChartDataPoint } from '@/components/ui/chart-panel'

export type DateRangeKey = '7d' | '30d' | '90d' | 'all'

export interface OverviewDataset {
  stats: {
    contentPublished: { value: number; subtitle: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    contentInProgress: { value: number; subtitle: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    newLeads: { value: number; subtitle: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    openTasks: { value: number; subtitle: string; delta: string; trend: 'up' | 'down' | 'neutral' }
    overdueTasks: { value: number; subtitle: string; delta: string; trend: 'up' | 'down' | 'neutral' }
  }
  charts: {
    contentPublishedOverTime: ChartDataPoint[]
    contentByStatus: ChartDataPoint[]
    leadsBySource: ChartDataPoint[]
    tasksCompletedOverTime: ChartDataPoint[]
  }
}

export const overviewSampleDataByRange: Record<DateRangeKey, OverviewDataset> = {
  '7d': {
    stats: {
      contentPublished: { value: 3, subtitle: 'Last 7 days', delta: '+1', trend: 'up' },
      contentInProgress: { value: 9, subtitle: 'Draft & review', delta: '+2', trend: 'neutral' },
      newLeads: { value: 11, subtitle: 'Last 7 days', delta: '+22%', trend: 'up' },
      openTasks: { value: 14, subtitle: '4 high priority', delta: '-3', trend: 'up' },
      overdueTasks: { value: 2, subtitle: 'Needs attention', delta: '+1', trend: 'down' },
    },
    charts: {
      contentPublishedOverTime: [
        { label: 'Mon', value: 0 },
        { label: 'Tue', value: 1 },
        { label: 'Wed', value: 0 },
        { label: 'Thu', value: 1 },
        { label: 'Fri', value: 1 },
        { label: 'Sat', value: 0 },
        { label: 'Sun', value: 0 },
      ],
      contentByStatus: [
        { label: 'Draft', value: 6 },
        { label: 'Review', value: 3 },
        { label: 'Published', value: 3 },
        { label: 'Archived', value: 1 },
      ],
      leadsBySource: [
        { label: 'Website', value: 4 },
        { label: 'Referral', value: 3 },
        { label: 'Social', value: 2 },
        { label: 'Outreach', value: 2 },
      ],
      tasksCompletedOverTime: [
        { label: 'Mon', value: 2 },
        { label: 'Tue', value: 4 },
        { label: 'Wed', value: 3 },
        { label: 'Thu', value: 5 },
        { label: 'Fri', value: 3 },
        { label: 'Sat', value: 1 },
        { label: 'Sun', value: 0 },
      ],
    },
  },
  '30d': {
    stats: {
      contentPublished: { value: 14, subtitle: 'Last 30 days', delta: '+18%', trend: 'up' },
      contentInProgress: { value: 11, subtitle: 'Draft & review', delta: '+3', trend: 'neutral' },
      newLeads: { value: 42, subtitle: 'Last 30 days', delta: '+14%', trend: 'up' },
      openTasks: { value: 18, subtitle: '6 high priority', delta: '-5', trend: 'up' },
      overdueTasks: { value: 3, subtitle: 'Needs attention', delta: '-2', trend: 'up' },
    },
    charts: {
      contentPublishedOverTime: [
        { label: 'W1', value: 2 },
        { label: 'W2', value: 4 },
        { label: 'W3', value: 3 },
        { label: 'W4', value: 5 },
      ],
      contentByStatus: [
        { label: 'Draft', value: 8 },
        { label: 'Review', value: 3 },
        { label: 'Published', value: 14 },
        { label: 'Archived', value: 4 },
      ],
      leadsBySource: [
        { label: 'Website', value: 15 },
        { label: 'Referral', value: 9 },
        { label: 'Social', value: 8 },
        { label: 'Outreach', value: 7 },
        { label: 'Event', value: 3 },
      ],
      tasksCompletedOverTime: [
        { label: 'W1', value: 12 },
        { label: 'W2', value: 16 },
        { label: 'W3', value: 14 },
        { label: 'W4', value: 21 },
      ],
    },
  },
  '90d': {
    stats: {
      contentPublished: { value: 38, subtitle: 'Last 90 days', delta: '+24%', trend: 'up' },
      contentInProgress: { value: 15, subtitle: 'Draft & review', delta: '+4', trend: 'neutral' },
      newLeads: { value: 118, subtitle: 'Last 90 days', delta: '+31%', trend: 'up' },
      openTasks: { value: 22, subtitle: '7 high priority', delta: '-8', trend: 'up' },
      overdueTasks: { value: 4, subtitle: 'Needs attention', delta: '+1', trend: 'down' },
    },
    charts: {
      contentPublishedOverTime: [
        { label: 'Oct W1', value: 3 },
        { label: 'Oct W3', value: 5 },
        { label: 'Nov W1', value: 6 },
        { label: 'Nov W3', value: 7 },
        { label: 'Dec W1', value: 8 },
        { label: 'Dec W3', value: 9 },
      ],
      contentByStatus: [
        { label: 'Draft', value: 10 },
        { label: 'Review', value: 5 },
        { label: 'Published', value: 38 },
        { label: 'Archived', value: 9 },
      ],
      leadsBySource: [
        { label: 'Website', value: 41 },
        { label: 'Referral', value: 27 },
        { label: 'Social', value: 23 },
        { label: 'Outreach', value: 19 },
        { label: 'Event', value: 8 },
      ],
      tasksCompletedOverTime: [
        { label: 'Oct W1', value: 22 },
        { label: 'Oct W3', value: 28 },
        { label: 'Nov W1', value: 25 },
        { label: 'Nov W3', value: 34 },
        { label: 'Dec W1', value: 31 },
        { label: 'Dec W3', value: 39 },
      ],
    },
  },
  all: {
    stats: {
      contentPublished: { value: 86, subtitle: 'All time', delta: '+42%', trend: 'up' },
      contentInProgress: { value: 15, subtitle: 'Draft & review', delta: 'Active', trend: 'neutral' },
      newLeads: { value: 294, subtitle: 'All time', delta: '+36%', trend: 'up' },
      openTasks: { value: 22, subtitle: '7 high priority', delta: 'Open', trend: 'neutral' },
      overdueTasks: { value: 4, subtitle: 'Past due date', delta: 'Review', trend: 'down' },
    },
    charts: {
      contentPublishedOverTime: [
        { label: 'Jul', value: 9 },
        { label: 'Aug', value: 12 },
        { label: 'Sep', value: 14 },
        { label: 'Oct', value: 15 },
        { label: 'Nov', value: 17 },
        { label: 'Dec', value: 19 },
      ],
      contentByStatus: [
        { label: 'Draft', value: 10 },
        { label: 'Review', value: 5 },
        { label: 'Published', value: 86 },
        { label: 'Archived', value: 18 },
      ],
      leadsBySource: [
        { label: 'Website', value: 102 },
        { label: 'Referral', value: 68 },
        { label: 'Social', value: 54 },
        { label: 'Outreach', value: 49 },
        { label: 'Event', value: 21 },
      ],
      tasksCompletedOverTime: [
        { label: 'Jul', value: 38 },
        { label: 'Aug', value: 44 },
        { label: 'Sep', value: 49 },
        { label: 'Oct', value: 52 },
        { label: 'Nov', value: 58 },
        { label: 'Dec', value: 64 },
      ],
    },
  },
}
