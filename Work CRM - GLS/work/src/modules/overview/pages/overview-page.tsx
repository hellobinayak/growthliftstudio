import * as React from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FilePenLine,
  FileText,
  ListTodo,
  RefreshCw,
  Users,
} from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { StatCard } from '@/components/ui/stat-card'
import { ChartPanel } from '@/components/ui/chart-panel'
import { useOverviewData } from '@/modules/overview/hooks/use-overview-data'
import type { DateRangeKey } from '@/data/overview-sample-data'

const DATE_RANGES: Array<{ key: DateRangeKey; label: string }> = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: 'all', label: 'All' },
]

function getGreeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const OverviewPage = () => {
  const [range, setRange] = React.useState<DateRangeKey>('30d')
  const [manualRefreshAt, setManualRefreshAt] = React.useState<Date>(() => new Date())
  const [isSpinning, setIsSpinning] = React.useState(false)

  const { data, loading, isFetching, errors, sampleFlags, refetchAll, lastUpdated } =
    useOverviewData(range)

  const anySample = sampleFlags.content || sampleFlags.leads || sampleFlags.tasks

  const handleRefresh = () => {
    setIsSpinning(true)
    setManualRefreshAt(new Date())
    refetchAll()
    window.setTimeout(() => setIsSpinning(false), 450)
  }

  const displayTimestamp = lastUpdated ?? manualRefreshAt

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 pt-5 sm:px-6 lg:pr-7">
      {/* Greeting Header Row */}
      <header className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h1 className="font-display text-[30px] font-light leading-tight tracking-[-0.03em] text-brand-navy sm:text-[38px]">
            {getGreeting()}, <span className="font-light text-zinc-400">Binayak</span>
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-zinc-500">
            <span>{format(displayTimestamp, 'EEEE, MMM d')} · Growth Lift Studio</span>
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
                anySample
                  ? 'bg-white/80 text-zinc-600 ring-zinc-200/80'
                  : 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
              )}
            >
              {anySample ? 'Sample data' : 'Live · Supabase'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Segmented Date Range Pill */}
          <div
            role="group"
            aria-label="Select date range"
            className="inline-flex items-center rounded-full bg-white/80 p-1 ring-1 ring-zinc-200/80 backdrop-blur-md"
          >
            {DATE_RANGES.map((item) => {
              const active = range === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setRange(item.key)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60',
                    active
                      ? 'bg-brand-navy text-white shadow-sm'
                      : 'text-zinc-600 hover:text-brand-navy',
                  )}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh dashboard data"
            title={`Updated ${format(displayTimestamp, 'HH:mm:ss')}`}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-full bg-white/85 px-3.5 text-[12px] font-semibold text-brand-navy ring-1 ring-zinc-200/80 backdrop-blur-md transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/60"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-zinc-500',
                (isSpinning || isFetching) && 'animate-spin text-brand-cyan',
              )}
              strokeWidth={2}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {/* Section 1: Key Metrics (first card is cyan HeroCard) */}
      <Section
        title="Key Metrics"
        description="Operational snapshot across content, CRM & tasks"
        defaultOpen
        contentClassName="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <StatCard
          hero
          title="Content published"
          value={data.stats.contentPublished.value}
          subtitle={data.stats.contentPublished.subtitle}
          delta={data.stats.contentPublished.delta}
          deltaTrend={data.stats.contentPublished.trend}
          icon={FileText}
          loading={loading}
          error={errors.content}
        />
        <StatCard
          title="Content in progress"
          value={data.stats.contentInProgress.value}
          subtitle={data.stats.contentInProgress.subtitle}
          delta={data.stats.contentInProgress.delta}
          deltaTrend={data.stats.contentInProgress.trend}
          icon={FilePenLine}
          loading={loading}
          error={errors.content}
        />
        <StatCard
          title="New leads"
          value={data.stats.newLeads.value}
          subtitle={data.stats.newLeads.subtitle}
          delta={data.stats.newLeads.delta}
          deltaTrend={data.stats.newLeads.trend}
          icon={Users}
          loading={loading}
          error={errors.leads}
        />
        <StatCard
          title="Open tasks"
          value={data.stats.openTasks.value}
          subtitle={data.stats.openTasks.subtitle}
          delta={data.stats.openTasks.delta}
          deltaTrend={data.stats.openTasks.trend}
          icon={ListTodo}
          loading={loading}
          error={errors.tasks}
        />
        <StatCard
          title="Overdue tasks"
          value={data.stats.overdueTasks.value}
          subtitle={data.stats.overdueTasks.subtitle}
          delta={data.stats.overdueTasks.delta}
          deltaTrend={data.stats.overdueTasks.trend}
          icon={AlertTriangle}
          tone={data.stats.overdueTasks.value > 0 ? 'danger' : 'positive'}
          loading={loading}
          error={errors.tasks}
        />
      </Section>

      {/* Section 2: Content & Pipeline */}
      <Section
        title="Content & Pipeline"
        description="Publishing cadence and status distribution"
        defaultOpen
        contentClassName="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <ChartPanel
          title="Content published over time"
          subtitle="Published pieces across the selected period"
          type="line"
          data={data.charts.contentPublishedOverTime}
          valueLabel="published"
          color="#00C2E0"
          loading={loading}
          error={errors.content}
          onRetry={refetchAll}
        />
        <ChartPanel
          title="Content by status"
          subtitle="Current breakdown of all content records"
          type="bar"
          data={data.charts.contentByStatus}
          valueLabel="items"
          color="#0D1B2A"
          loading={loading}
          error={errors.content}
          onRetry={refetchAll}
        />
      </Section>

      {/* Section 3: Acquisition & Execution */}
      <Section
        title="Acquisition & Execution"
        description="Lead attribution and task throughput"
        defaultOpen
        contentClassName="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <ChartPanel
          title="Leads by source"
          subtitle="Where incoming prospects originated"
          type="bar"
          data={data.charts.leadsBySource}
          valueLabel="leads"
          color="#0A7A8E"
          loading={loading}
          error={errors.leads}
          onRetry={refetchAll}
        />
        <ChartPanel
          title="Tasks completed over time"
          subtitle="Completed team tasks across the selected period"
          type="line"
          data={data.charts.tasksCompletedOverTime}
          valueLabel="completed"
          color="#059669"
          loading={loading}
          error={errors.tasks}
          onRetry={refetchAll}
        />
      </Section>

      <footer className="flex items-center justify-between px-1 pt-2 text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} />
          WORK OS · Updated {format(displayTimestamp, 'HH:mm:ss')}
        </span>
        <span>Range: {DATE_RANGES.find((r) => r.key === range)?.label}</span>
      </footer>
    </div>
  )
}
