import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/app/auth'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'

export interface NotificationItem {
  id: string
  title: string
  body: string
  linkPath: string | null
  isRead: boolean
  createdAt: string
}

interface NotificationDrawerProps {
  open: boolean
  onClose: () => void
  onUnreadChange: (count: number) => void
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  onUnreadChange,
}) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = React.useState<NotificationItem[]>([])

  React.useEffect(() => {
    if (!user?.id) return
    let active = true
    ;(async () => {
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!wsId || !active) return
        const { data, error } = await supabase
          .from('notifications')
          .select('id, title, body, link_path, is_read, created_at')
          .eq('workspace_id', wsId)
          .order('created_at', { ascending: false })
          .limit(30)
        if (error || !active) return
        const mapped = (data ?? []).map((r) => ({
          id: String(r.id),
          title: String(r.title ?? ''),
          body: String(r.body ?? ''),
          linkPath: r.link_path ? String(r.link_path) : null,
          isRead: Boolean(r.is_read),
          createdAt: String(r.created_at),
        }))
        setItems(mapped)
        onUnreadChange(mapped.filter((i) => !i.isRead).length)
      } catch {
        // Table not migrated yet — fail silently
      }
    })()
    return () => {
      active = false
    }
  }, [user?.id, open, onUnreadChange])

  const markAllRead = async () => {
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })))
    onUnreadChange(0)
    if (!user?.id) return
    const wsId = await getActiveWorkspaceId(user.id)
    if (!wsId) return
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('workspace_id', wsId)
      .eq('is_read', false)
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-brand-navy/25 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-sm flex-col bg-white/95 shadow-2xl backdrop-blur-xl"
      >
        <header className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand-navy" />
            <h2 className="font-display text-[15px] font-bold text-brand-navy">Notifications</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {items.some((i) => !i.isRead) && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-semibold text-brand-navy hover:bg-zinc-200"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {items.length === 0 ? (
            <p className="rounded-2xl bg-zinc-50 p-6 text-center text-[12px] text-zinc-500">
              You&apos;re all caught up. No notifications yet.
            </p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.linkPath) navigate(item.linkPath)
                  onClose()
                }}
                className={cn(
                  'w-full rounded-2xl border p-3 text-left text-[12px] transition-colors',
                  item.isRead
                    ? 'border-zinc-100 bg-white text-zinc-600'
                    : 'border-cyan-200 bg-cyan-50/60 text-brand-navy',
                )}
              >
                <p className="font-semibold">{item.title}</p>
                {item.body && <p className="mt-0.5 text-[11px] text-zinc-500">{item.body}</p>}
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  )
}
