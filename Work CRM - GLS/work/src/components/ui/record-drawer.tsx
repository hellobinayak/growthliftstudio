import * as React from 'react'
import { ChevronLeft, ChevronRight, Link2, Maximize2, Minimize2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RecordDrawerProps {
  open: boolean
  title: string
  subtitle?: string
  badge?: React.ReactNode
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  hasPrev?: boolean
  hasNext?: boolean
  shareUrl?: string
  headerActions?: React.ReactNode
  children: React.ReactNode
}

export const RecordDrawer: React.FC<RecordDrawerProps> = ({
  open,
  title,
  subtitle,
  badge,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  shareUrl,
  headerActions,
  children,
}) => {
  const [expanded, setExpanded] = React.useState(false)
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable
      if (e.key === 'Escape') {
        onClose()
      } else if (!isTyping && e.key.toLowerCase() === 'j' && hasNext && onNext) {
        onNext()
      } else if (!isTyping && e.key.toLowerCase() === 'k' && hasPrev && onPrev) {
        onPrev()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, onNext, onPrev, hasNext, hasPrev])

  if (!open) return null

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-brand-navy/25 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          'relative z-10 flex h-full flex-col bg-white shadow-2xl transition-all duration-200',
          expanded ? 'w-full max-w-[1160px]' : 'w-full max-w-[560px]',
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-zinc-200/80 bg-zinc-50/60 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-[17px] font-bold tracking-tight text-brand-navy">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-0.5 truncate text-[12px] text-zinc-500">{subtitle}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {headerActions}
            {(onPrev || onNext) && (
              <div className="mr-1 inline-flex items-center rounded-full border border-zinc-200/80 bg-white p-0.5">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={onPrev}
                  title="Previous (K)"
                  aria-label="Previous record"
                  className="rounded-full p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={onNext}
                  title="Next (J)"
                  aria-label="Next record"
                  className="rounded-full p-1 text-zinc-600 hover:bg-zinc-100 disabled:opacity-35"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              title={copied ? 'Copied link' : 'Copy shareable link'}
              aria-label="Copy shareable link"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-zinc-200/80 bg-white px-2.5 text-[11px] font-semibold text-zinc-600 hover:text-brand-navy"
            >
              <Link2 className="h-3.5 w-3.5" />
              {copied ? 'Copied' : ''}
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? 'Exit full view' : 'Expand to full page'}
              aria-label={expanded ? 'Exit full view' : 'Expand to full page'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-600 hover:text-brand-navy"
            >
              {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close (Esc)"
              aria-label="Close drawer"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-600 hover:text-brand-navy"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    </div>
  )
}
