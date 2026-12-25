import * as React from 'react'
import { CheckCircle2, RotateCcw, X } from 'lucide-react'

export interface UndoToastItem {
  id: string
  message: string
  onUndo?: () => void
  tone?: 'neutral' | 'success' | 'error'
}

interface UndoToastStackProps {
  items: UndoToastItem[]
  onDismiss: (id: string) => void
}

export const UndoToastStack: React.FC<UndoToastStackProps> = ({ items, onDismiss }) => {
  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-20 z-50 flex flex-col gap-2 lg:bottom-5"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="glass-surface flex items-center gap-3 rounded-2xl bg-brand-navy px-4 py-2.5 text-[12px] font-medium text-white shadow-xl"
        >
          {item.tone === 'success' && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span className="max-w-[260px] truncate">{item.message}</span>
          {item.onUndo && (
            <button
              type="button"
              onClick={() => {
                item.onUndo?.()
                onDismiss(item.id)
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-brand-cyan transition-colors hover:bg-white/25"
            >
              <RotateCcw className="h-3 w-3" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(item.id)}
            aria-label="Dismiss notification"
            className="rounded-full p-0.5 text-white/60 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
