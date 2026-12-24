import * as React from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SectionProps {
  title: string
  description?: string
  defaultOpen?: boolean
  badge?: React.ReactNode
  rightAction?: React.ReactNode
  className?: string
  contentClassName?: string
  children: React.ReactNode
}

export const Section: React.FC<SectionProps> = ({
  title,
  description,
  defaultOpen = true,
  badge,
  rightAction,
  className,
  contentClassName,
  children,
}) => {
  const [isOpen, setIsOpen] = React.useState(defaultOpen)
  const panelId = React.useId()

  return (
    <section className={cn('space-y-3.5', className)}>
      <div className="flex items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="group flex items-center gap-2 rounded-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan/50"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/75 text-zinc-500 ring-1 ring-zinc-200/70 transition-colors group-hover:bg-white group-hover:text-brand-navy">
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
            )}
          </span>
          <h2 className="font-display text-[13px] font-bold tracking-tight text-brand-navy">
            {title}
          </h2>
          {description && (
            <span className="hidden text-[12px] font-normal text-zinc-500 sm:inline">
              · {description}
            </span>
          )}
          {badge}
        </button>
        {rightAction && <div className="flex items-center gap-2">{rightAction}</div>}
      </div>

      {isOpen && (
        <div id={panelId} className={cn(contentClassName)}>
          {children}
        </div>
      )}
    </section>
  )
}
