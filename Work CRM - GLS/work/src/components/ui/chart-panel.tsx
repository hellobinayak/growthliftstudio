import * as React from 'react'
import { AlertCircle, BarChart3, RotateCcw } from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { cn } from '@/lib/utils'

export interface ChartDataPoint {
  label: string
  value: number
  secondary?: number
}

interface ChartPanelProps {
  title: string
  subtitle?: string
  type: 'line' | 'bar'
  data: ChartDataPoint[]
  valueLabel?: string
  color?: string
  isSampleData?: boolean
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  emptyMessage?: string
  className?: string
  height?: number
}

const GlassTooltip = ({
  active,
  payload,
  label,
  valueLabel,
}: {
  active?: boolean
  payload?: Array<{ value: number; color?: string }>
  label?: string
  valueLabel?: string
}) => {
  if (!active || !payload || payload.length === 0) return null
  const entry = payload[0]
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white/95 px-3.5 py-2.5 shadow-[0_14px_32px_-12px_rgba(13,27,42,0.18)] backdrop-blur-md">
      <p className="text-[11px] font-semibold text-zinc-500">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: entry.color || '#00C2E0' }}
        />
        <span className="font-display text-[13px] font-bold text-brand-navy tabular-nums">
          {entry.value.toLocaleString()}
        </span>
        {valueLabel && <span className="text-[11px] text-zinc-500">{valueLabel}</span>}
      </div>
    </div>
  )
}

const formatCompactTick = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`
  return String(value)
}

const mapChartColor = (color: string): string => {
  if (color === '#34D399') return '#059669'
  if (color === '#0A7A8E') return '#0D1B2A'
  return color
}

export const ChartPanel = React.forwardRef<HTMLDivElement, ChartPanelProps>(
  (
    {
      title,
      subtitle,
      type,
      data,
      valueLabel = 'Count',
      color = '#00C2E0',
      isSampleData = false,
      loading = false,
      error = null,
      onRetry,
      emptyMessage = 'No data in the selected range',
      className,
      height = 236,
    },
    ref,
  ) => {
    const strokeColor = mapChartColor(color)
    const total = React.useMemo(
      () => data.reduce((sum, point) => sum + (Number.isFinite(point.value) ? point.value : 0), 0),
      [data],
    )

    return (
      <div
        ref={ref}
        className={cn(
          'glass-surface flex flex-col rounded-[28px] p-5 sm:p-6 transition-shadow hover:shadow-[0_18px_42px_-16px_rgba(13,27,42,0.12)]',
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display truncate text-[16px] font-bold tracking-tight text-brand-navy">
              {title}
            </h3>
            {subtitle && <p className="mt-0.5 text-[12px] text-zinc-500">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {isSampleData && (
              <span className="rounded-full bg-zinc-100/90 px-2 py-0.5 text-[10px] font-medium leading-none text-zinc-500">
                Sample
              </span>
            )}
            {!loading && !error && data.length > 0 && (
              <span className="font-display text-[12px] font-bold text-brand-navy tabular-nums">
                {total.toLocaleString()} total
              </span>
            )}
          </div>
        </div>

        <div style={{ height }} className="w-full min-w-0">
          {loading ? (
            <div
              className="flex h-full w-full flex-col justify-end gap-2 rounded-2xl bg-zinc-100/70 p-4 animate-pulse"
              aria-label={`Loading ${title}`}
            >
              <div className="flex h-full items-end gap-2">
                {[38, 62, 48, 78, 54, 70, 44, 82].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-full bg-zinc-200/80"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-2xl bg-rose-50/80 px-4 text-center ring-1 ring-rose-200/70">
              <AlertCircle className="h-5 w-5 text-rose-600" strokeWidth={1.75} />
              <p className="text-[12px] font-semibold text-brand-navy">Failed to load chart</p>
              <p className="max-w-xs text-[11px] text-zinc-500">{error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-brand-navy ring-1 ring-zinc-200 hover:bg-zinc-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </button>
              )}
            </div>
          ) : data.length === 0 ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300/80 bg-zinc-50/70 px-4 text-center">
              <BarChart3 className="h-5 w-5 text-zinc-400" strokeWidth={1.5} />
              <p className="text-[12px] text-zinc-500">{emptyMessage}</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {type === 'line' ? (
                <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(13,27,42,0.06)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#71717A', fontSize: 12, fontWeight: 500 }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#A1A1AA', fontSize: 11 }}
                    tickFormatter={formatCompactTick}
                    width={42}
                  />
                  <Tooltip
                    cursor={{ stroke: 'rgba(13,27,42,0.12)', strokeWidth: 1 }}
                    content={<GlassTooltip valueLabel={valueLabel} />}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke={strokeColor}
                    strokeWidth={2.5}
                    isAnimationActive={false}
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: strokeColor, strokeWidth: 2.2 }}
                    activeDot={{ r: 5.5, fill: strokeColor, stroke: '#FFFFFF', strokeWidth: 2.5 }}
                  />
                </LineChart>
              ) : (
                <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(13,27,42,0.06)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#71717A', fontSize: 12, fontWeight: 500 }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#A1A1AA', fontSize: 11 }}
                    tickFormatter={formatCompactTick}
                    width={42}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(13,27,42,0.03)', radius: 12 }}
                    content={<GlassTooltip valueLabel={valueLabel} />}
                  />
                  <Bar
                    dataKey="value"
                    fill={strokeColor}
                    radius={[10, 10, 10, 10]}
                    maxBarSize={36}
                    isAnimationActive={false}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>
    )
  },
)
ChartPanel.displayName = 'ChartPanel'
