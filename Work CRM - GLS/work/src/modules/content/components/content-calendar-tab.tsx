import * as React from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { STATUS_META, type ContentStudioState } from '@/modules/content/types/content-studio'

interface ContentCalendarTabProps {
  state: ContentStudioState
  onOpenItem: (id: string) => void
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const ContentCalendarTab: React.FC<ContentCalendarTabProps> = ({ state, onOpenItem }) => {
  const [month, setMonth] = React.useState(() => new Date())
  const [channelFilter, setChannelFilter] = React.useState('all')

  const channelMap = React.useMemo(
    () => new Map(state.channels.map((ch) => [ch.id, ch])),
    [state.channels],
  )

  const days = React.useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [month])

  const itemsByDate = React.useMemo(() => {
    const map = new Map<string, typeof state.items>()
    state.items.forEach((item) => {
      if (channelFilter !== 'all' && item.primaryChannelId !== channelFilter) return
      const key = item.dueDate
      const list = map.get(key) ?? []
      list.push(item)
      map.set(key, list)
    })
    return map
  }, [state.items, channelFilter])

  const today = new Date()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 glass-surface rounded-[24px] p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonth((m) => subMonths(m, 1))}
            aria-label="Previous month"
            className="rounded border border-[#E5E7EB] bg-[#F7F8FA] p-1.5 text-[#475569] hover:text-[#0F172A]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="min-w-[140px] text-center text-[13px] font-semibold text-[#0F172A]">
            {format(month, 'MMMM yyyy')}
          </h2>
          <button
            type="button"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            aria-label="Next month"
            className="rounded border border-[#E5E7EB] bg-[#F7F8FA] p-1.5 text-[#475569] hover:text-[#0F172A]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMonth(new Date())}
            className="ml-1 rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#334155] hover:bg-[#F8FAFC]"
          >
            Today
          </button>
        </div>

        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          aria-label="Filter calendar by channel"
          className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155] focus:border-brand-cyan/60 focus:outline-none"
        >
          <option value="all">All channels</option>
          {state.channels.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-[24px] border border-white/80 bg-white/55 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(13,27,42,0.08)]">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-7 border-b border-[#E5E7EB] bg-[#FFFFFF]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-3 py-2 text-[11px] font-medium uppercase tracking-[0.04em] text-[#64748B]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#F1F5F9]">
            {days.map((day) => {
              const dateKey = format(day, 'yyyy-MM-dd')
              const dayItems = itemsByDate.get(dateKey) ?? []
              const inMonth = isSameMonth(day, month)
              const isToday = isSameDay(day, today)

              return (
                <div
                  key={dateKey}
                  className={cn(
                    'min-h-[108px] p-2 transition-colors',
                    inMonth ? 'bg-[#F4F5F7]' : 'bg-[#F8FAFC]',
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span
                      className={cn(
                        'inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] tabular-nums',
                        isToday
                          ? 'bg-brand-cyan font-semibold text-white'
                          : inMonth
                            ? 'text-[#475569]'
                            : 'text-[#475569]',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dayItems.map((item) => {
                      const ch = channelMap.get(item.primaryChannelId)
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onOpenItem(item.id)}
                          className="flex w-full items-center gap-1.5 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-1.5 py-1 text-left transition-colors hover:border-brand-cyan/40"
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 shrink-0 rounded-full',
                              STATUS_META[item.status].dot,
                            )}
                          />
                          <span className="truncate text-[10px] font-medium text-[#1E293B]">
                            {item.title}
                          </span>
                          {ch && (
                            <span className="ml-auto hidden shrink-0 text-[9px] text-[#64748B] xl:inline">
                              {ch.platform.slice(0, 2)}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
