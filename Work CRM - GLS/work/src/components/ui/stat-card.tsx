import * as React from 'react'
import { AlertCircle, ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type StatTone = 'default' | 'positive' | 'warning' | 'danger'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  delta?: string
  deltaTrend?: 'up' | 'down' | 'neutral'
  icon?: LucideIcon
  tone?: StatTone
  hero?: boolean
  isSampleData?: boolean
  loading?: boolean
  error?: string | null
  className?: string
}

export const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  (
    {
      title,
      value,
      subtitle,
      delta,
      deltaTrend = 'neutral',
      icon: Icon,
      tone = 'default',
      hero = false,
      isSampleData = false,
      loading = false,
      error = null,
      className,
    },
    ref,
  ) => {
    const toneValueClass = hero
      ? 'text-white'
      : tone === 'danger'
        ? 'text-rose-600'
        : tone === 'warning'
          ? 'text-amber-600'
          : tone === 'positive'
            ? 'text-emerald-600'
            : 'text-brand-navy'

    const trendClass = hero
      ? 'bg-white/20 text-white'
      : deltaTrend === 'up'
        ? 'bg-emerald-50 text-emerald-700'
        : deltaTrend === 'down'
          ? 'bg-orange-50 text-orange-700'
          : 'bg-zinc-100 text-zinc-600'

    return (
      <div
        ref={ref}
        className={cn(
          'relative flex min-h-[124px] flex-col justify-between overflow-hidden rounded-[26px] p-5 transition-all hover:-translate-y-0.5',
          hero
            ? 'hero-cyan-surface text-white'
            : 'glass-surface hover:shadow-[0_18px_42px_-16px_rgba(13,27,42,0.14)]',
          className,
        )}
      >
        {hero && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/15 blur-2xl"
          />
        )}

        <div className="relative flex items-start justify-between gap-2">
          <p
            className={cn(
              'min-w-0 truncate text-[13px] font-medium',
              hero ? 'text-white/90' : 'text-zinc-600',
            )}
          >
            {title}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {isSampleData && !hero && (
              <span className="rounded-full bg-zinc-100/90 px-2 py-0.5 text-[10px] font-medium leading-none text-zinc-500">
                Sample
              </span>
            )}
            {Icon && (
              <Icon
                className={cn('h-4 w-4', hero ? 'text-white/80' : 'text-zinc-400')}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            )}
          </div>
        </div>

        {loading ? (
          <div className="mt-3 space-y-2 animate-pulse" aria-label={`Loading ${title}`}>
            <div className={cn('h-8 w-16 rounded-xl', hero ? 'bg-white/25' : 'bg-zinc-200/70')} />
            <div className={cn('h-3 w-24 rounded-full', hero ? 'bg-white/20' : 'bg-zinc-100')} />
          </div>
        ) : error ? (
          <div className={cn('mt-3 flex items-center gap-1.5 text-[12px]', hero ? 'text-white' : 'text-rose-600')}>
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
        ) : (
          <div className="relative mt-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p
                className={cn(
                  'font-display text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums',
                  toneValueClass,
                )}
              >
                {value}
              </p>
              {subtitle && (
                <p
                  className={cn(
                    'mt-2 text-[11px] leading-tight',
                    hero ? 'text-white/75' : 'text-zinc-500',
                  )}
                >
                  {subtitle}
                </p>
              )}
            </div>
            {delta && (
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                  trendClass,
                )}
              >
                {delta.trim().startsWith('-') ? (
                  <ArrowDownRight className="h-3 w-3" strokeWidth={2} />
                ) : delta.trim().startsWith('+') ? (
                  <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
                ) : (
                  <Minus className="h-3 w-3" strokeWidth={2} />
                )}
                {delta}
              </span>
            )}
          </div>
        )}
      </div>
    )
  },
)
StatCard.displayName = 'StatCard'
