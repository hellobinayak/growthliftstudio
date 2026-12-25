import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckSquare,
  FileText,
  LayoutDashboard,
  Plug,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/app/auth'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'

interface CommandResult {
  id: string
  group: 'Navigate' | 'Leads' | 'Tasks' | 'Notes' | 'Content'
  label: string
  subtitle?: string
  to: string
}

const NAV_ITEMS: CommandResult[] = [
  { id: 'nav-overview', group: 'Navigate', label: 'Overview Dashboard', to: '/' },
  { id: 'nav-crm', group: 'Navigate', label: 'CRM & Outreach (Cold Call Queue)', to: '/crm' },
  { id: 'nav-tasks', group: 'Navigate', label: 'Tasks & Projects', to: '/tasks' },
  { id: 'nav-content', group: 'Navigate', label: 'Content Studio', to: '/content' },
  { id: 'nav-knowledge', group: 'Navigate', label: 'Knowledge Hub', to: '/knowledge' },
  { id: 'nav-integrations', group: 'Navigate', label: 'Integrations', to: '/integrations' },
  { id: 'nav-analytics', group: 'Navigate', label: 'Analytics Center', to: '/analytics' },
  { id: 'nav-settings', group: 'Navigate', label: 'Settings & Team', to: '/settings' },
]

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [query, setQuery] = React.useState('')
  const [remote, setRemote] = React.useState<CommandResult[]>([])
  const [searching, setSearching] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setQuery('')
      setRemote([])
      return
    }
    const q = query.trim()
    if (!q || !user?.id) {
      setRemote([])
      return
    }

    let active = true
    const timer = window.setTimeout(async () => {
      setSearching(true)
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!wsId || !active) return
        const like = `%${q}%`
        const [leadsRes, tasksRes, notesRes, contentRes] = await Promise.all([
          supabase.from('leads').select('id, business_name, contact_name').eq('workspace_id', wsId).ilike('business_name', like).limit(5),
          supabase.from('tasks').select('id, title, due_date').eq('workspace_id', wsId).ilike('title', like).limit(5),
          supabase.from('notes').select('id, title, category').eq('workspace_id', wsId).ilike('title', like).limit(5),
          supabase.from('content_items').select('id, title, status').eq('workspace_id', wsId).ilike('title', like).limit(5),
        ])
        if (!active) return
        const next: CommandResult[] = []
        for (const l of leadsRes.data ?? []) {
          next.push({
            id: `l-${l.id}`,
            group: 'Leads',
            label: String(l.business_name),
            subtitle: l.contact_name ? String(l.contact_name) : undefined,
            to: `/crm?lead=${encodeURIComponent(String(l.id))}`,
          })
        }
        for (const t of tasksRes.data ?? []) {
          next.push({
            id: `t-${t.id}`,
            group: 'Tasks',
            label: String(t.title),
            subtitle: t.due_date ? `Due ${String(t.due_date)}` : undefined,
            to: '/tasks',
          })
        }
        for (const n of notesRes.data ?? []) {
          next.push({
            id: `n-${n.id}`,
            group: 'Notes',
            label: String(n.title),
            subtitle: n.category ? String(n.category) : undefined,
            to: '/knowledge',
          })
        }
        for (const c of contentRes.data ?? []) {
          next.push({
            id: `c-${c.id}`,
            group: 'Content',
            label: String(c.title),
            subtitle: c.status ? String(c.status) : undefined,
            to: '/content',
          })
        }
        setRemote(next)
      } finally {
        if (active) setSearching(false)
      }
    }, 180)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [open, query, user?.id])

  if (!open) return null

  const q = query.trim().toLowerCase()
  const navMatches = NAV_ITEMS.filter(
    (item) => !q || item.label.toLowerCase().includes(q),
  )
  const allResults = [...remote, ...navMatches]

  const getIcon = (group: CommandResult['group'], id: string) => {
    if (group === 'Leads') return Users
    if (group === 'Tasks') return CheckSquare
    if (group === 'Notes') return BookOpen
    if (group === 'Content') return FileText
    if (id === 'nav-overview') return LayoutDashboard
    if (id === 'nav-analytics') return BarChart3
    if (id === 'nav-integrations') return Plug
    if (id === 'nav-settings') return Settings
    return ArrowRight
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-brand-navy/35 px-4 pt-20 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Global command palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-surface w-full max-w-xl overflow-hidden rounded-[26px] bg-white/95 shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-zinc-200/80 px-4 py-3">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'Enter' && allResults[0]) {
                navigate(allResults[0].to)
                onClose()
              }
            }}
            placeholder="Search leads, tasks, notes, content, or jump to a module..."
            className="flex-1 bg-transparent text-[13px] text-brand-navy placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2">
          {searching && (
            <p className="px-3 py-2 text-[11px] text-zinc-400">Searching workspace...</p>
          )}
          {allResults.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12px] text-zinc-500">
              No matching records or modules.
            </p>
          ) : (
            allResults.map((res) => {
              const Icon = getIcon(res.group, res.id)
              return (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    navigate(res.to)
                    onClose()
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-cyan-50/70"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-zinc-400" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-brand-navy">
                        {res.label}
                      </span>
                      {res.subtitle && (
                        <span className="block truncate text-[11px] text-zinc-500">
                          {res.subtitle}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-500">
                    {res.group}
                  </span>
                </button>
              )
            })
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-zinc-200/70 bg-zinc-50/70 px-4 py-2 text-[10px] text-zinc-400">
          <span>Enter to jump · Esc to close</span>
          <span>RLS-scoped live search</span>
        </footer>
      </div>
    </div>
  )
}
