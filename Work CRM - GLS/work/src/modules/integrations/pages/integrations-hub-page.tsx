import * as React from 'react'
import { format } from 'date-fns'
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Globe,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Users,
  PlaySquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { useAuth } from '@/app/auth'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import {
  getGoogleProviderToken,
  listGoogleCalendars,
  startGoogleOAuth,
  syncGoogleCalendarToTasks,
  syncGoogleTasksToSupabase,
  type GoogleCalendarInfo,
} from '@/services/google/calendar-sync'
import { syncGa4Stats, syncSearchConsoleSites, syncYouTubeStats } from '@/services/google/analytics-sync'

type ConnStatus = 'not_connected' | 'needs_oauth' | 'ready'

interface ProviderCard {
  id: string
  name: string
  category: 'Google Workspace' | 'Analytics' | 'Social' | 'CRM'
  description: string
  scopes: string
  status: ConnStatus
  lastSynced: string | null
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}

interface SyncLogRow {
  id: string
  timestamp: string
  provider: string
  type: 'Scheduled' | 'Manual'
  status: 'Success' | 'Pending' | 'Failed'
  records: number
  message: string
}

const PROVIDERS: ProviderCard[] = [
  {
    id: 'gcal',
    name: 'Google Calendar',
    category: 'Google Workspace',
    description: 'Sync client appointments to /crm and pull daily task events into /tasks.',
    scopes: 'calendar.events · calendar.readonly',
    status: 'needs_oauth',
    lastSynced: null,
    icon: Calendar,
  },
  {
    id: 'gtasks',
    name: 'Google Tasks',
    category: 'Google Workspace',
    description: 'Optional native checkbox sync for daily tasks pushed from Claude / phone.',
    scopes: 'tasks.readonly · tasks',
    status: 'needs_oauth',
    lastSynced: null,
    icon: CheckSquare,
  },
  {
    id: 'yt',
    name: 'YouTube Data & Analytics',
    category: 'Analytics',
    description: 'Sync views, watch time, CTR, and subscriber trends for both channels.',
    scopes: 'youtube.readonly · yt-analytics.readonly',
    status: 'not_connected',
    lastSynced: null,
    icon: PlaySquare,
  },
  {
    id: 'ga4',
    name: 'Google Analytics 4',
    category: 'Analytics',
    description: 'Pull active users, engagement rate, key events, and landing page traffic.',
    scopes: 'analytics.readonly',
    status: 'not_connected',
    lastSynced: null,
    icon: Globe,
  },
  {
    id: 'gsc',
    name: 'Google Search Console',
    category: 'Analytics',
    description: 'Sync organic clicks, impressions, CTR, and average keyword position.',
    scopes: 'webmasters.readonly',
    status: 'not_connected',
    lastSynced: null,
    icon: Search,
  },
  {
    id: 'meta',
    name: 'Meta Graph API',
    category: 'Social',
    description: 'Instagram & Facebook Business insights (personal DMs remain manual).',
    scopes: 'instagram_basic · pages_read_engagement',
    status: 'not_connected',
    lastSynced: null,
    icon: Share2,
  },
  {
    id: 'ghl',
    name: 'GoHighLevel',
    category: 'CRM',
    description: 'Connect contractor sub-accounts for pipeline, appointments, and won job value.',
    scopes: 'locations · opportunities · calendars',
    status: 'not_connected',
    lastSynced: null,
    icon: Users,
  },
]

const INITIAL_LOGS: SyncLogRow[] = [
  {
    id: 'log-1',
    timestamp: new Date().toISOString(),
    provider: 'Google Calendar',
    type: 'Manual',
    status: 'Pending',
    records: 0,
    message: 'Waiting for Supabase backend and Google OAuth Client ID.',
  },
  {
    id: 'log-2',
    timestamp: new Date().toISOString(),
    provider: 'YouTube Data & Analytics',
    type: 'Scheduled',
    status: 'Pending',
    records: 0,
    message: 'API credentials not configured yet.',
  },
]

const STATUS_BADGE: Record<ConnStatus, { label: string; className: string }> = {
  ready: { label: 'Connected', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80' },
  needs_oauth: { label: 'Needs OAuth', className: 'bg-amber-50 text-amber-800 ring-amber-200/80' },
  not_connected: { label: 'Not connected', className: 'bg-zinc-100 text-zinc-600 ring-zinc-200/80' },
}

export const IntegrationsHubPage = () => {
  const { user } = useAuth()
  const [tab, setTab] = React.useState<'connections' | 'logs'>('connections')
  const [logs, setLogs] = React.useState<SyncLogRow[]>(INITIAL_LOGS)
  const [toast, setToast] = React.useState<string | null>(null)
  const [hasGoogleToken, setHasGoogleToken] = React.useState(false)
  const [syncing, setSyncing] = React.useState(false)
  const [calendars, setCalendars] = React.useState<GoogleCalendarInfo[]>([])
  const [selectedCalId, setSelectedCalId] = React.useState(
    () => window.localStorage.getItem('work_gls_gcal_id') || 'primary',
  )
  const [ga4PropertyId, setGa4PropertyId] = React.useState(
    () => window.localStorage.getItem('work_gls_ga4_id') || '',
  )

  React.useEffect(() => {
    void getGoogleProviderToken().then(async (t) => {
      const ok = Boolean(t)
      setHasGoogleToken(ok)
      if (ok) {
        const list = await listGoogleCalendars()
        setCalendars(list)
      }
    })

    if (!user?.id) return
    ;(async () => {
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!wsId) return
        const { data } = await supabase
          .from('sync_logs')
          .select('id, started_at, provider, sync_type, status, records_processed, error_message')
          .eq('workspace_id', wsId)
          .order('started_at', { ascending: false })
          .limit(30)

        if (data && data.length > 0) {
          setLogs(
            data.map((r) => ({
              id: String(r.id),
              timestamp: String(r.started_at),
              provider: String(r.provider),
              type: r.sync_type === 'scheduled' ? 'Scheduled' : 'Manual',
              status:
                r.status === 'success'
                  ? 'Success'
                  : r.status === 'failed'
                    ? 'Failed'
                    : 'Pending',
              records: Number(r.records_processed ?? 0),
              message: String(r.error_message ?? 'OK'),
            })),
          )
        }
      } catch {
        // Keep current logs silently
      }
    })()
  }, [user?.id])

  const handleSelectCalendar = (calId: string) => {
    setSelectedCalId(calId)
    window.localStorage.setItem('work_gls_gcal_id', calId)
  }

  const handleAction = async (provider: ProviderCard) => {
    const isGoogleProvider = ['gcal', 'gtasks', 'yt', 'ga4', 'gsc'].includes(provider.id)

    if (provider.id === 'ga4' && hasGoogleToken && user?.id) {
      try {
        setSyncing(true)
        window.localStorage.setItem('work_gls_ga4_id', ga4PropertyId.trim())
        const res = await syncGa4Stats(user.id, ga4PropertyId)
        setLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            provider: 'Google Analytics 4',
            type: 'Manual',
            status: 'Success',
            records: 4,
            message: `${res.activeUsers.toLocaleString()} active users · ${res.sessions.toLocaleString()} sessions · ${res.engagementRate}% eng.`,
          },
          ...prev,
        ])
        setToast(`Synced GA4: ${res.activeUsers.toLocaleString()} active users (30d)!`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'GA4 sync failed.'
        setLogs((prev) => [
          { id: `log-${Date.now()}`, timestamp: new Date().toISOString(), provider: 'Google Analytics 4', type: 'Manual', status: 'Failed', records: 0, message: msg },
          ...prev,
        ])
        setToast(msg)
      } finally {
        setSyncing(false)
        window.setTimeout(() => setToast(null), 4500)
      }
      return
    }

    if (provider.id === 'yt' && hasGoogleToken && user?.id) {
      try {
        setSyncing(true)
        const res = await syncYouTubeStats(user.id)
        setLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            provider: 'YouTube Data & Analytics',
            type: 'Manual',
            status: 'Success',
            records: 3,
            message: `${res.channelTitle}: ${res.subscribers.toLocaleString()} subs · ${res.views.toLocaleString()} views · ${res.videos} videos`,
          },
          ...prev,
        ])
        setToast(`Synced YouTube (${res.channelTitle}): ${res.subscribers.toLocaleString()} subscribers!`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'YouTube sync failed.'
        setLogs((prev) => [
          { id: `log-${Date.now()}`, timestamp: new Date().toISOString(), provider: 'YouTube Data & Analytics', type: 'Manual', status: 'Failed', records: 0, message: msg },
          ...prev,
        ])
        setToast(msg)
      } finally {
        setSyncing(false)
        window.setTimeout(() => setToast(null), 4500)
      }
      return
    }

    if (provider.id === 'gsc' && hasGoogleToken && user?.id) {
      try {
        setSyncing(true)
        const res = await syncSearchConsoleSites(user.id)
        setLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            provider: 'Google Search Console',
            type: 'Manual',
            status: 'Success',
            records: res.siteCount,
            message: res.siteCount > 0 ? `Found verified sites: ${res.sites.join(', ')}` : 'No verified sites on this Google account.',
          },
          ...prev,
        ])
        setToast(`Search Console: found ${res.siteCount} verified site${res.siteCount === 1 ? '' : 's'}.`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Search Console sync failed.'
        setLogs((prev) => [
          { id: `log-${Date.now()}`, timestamp: new Date().toISOString(), provider: 'Google Search Console', type: 'Manual', status: 'Failed', records: 0, message: msg },
          ...prev,
        ])
        setToast(msg)
      } finally {
        setSyncing(false)
        window.setTimeout(() => setToast(null), 4500)
      }
      return
    }

    if (provider.id === 'gtasks' && hasGoogleToken && user?.id) {
      try {
        setSyncing(true)
        const res = await syncGoogleTasksToSupabase(user.id)
        setLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            provider: 'Google Tasks',
            type: 'Manual',
            status: 'Success',
            records: res.imported,
            message: `Synced ${res.imported} tasks across ${res.listCount} list${res.listCount === 1 ? '' : 's'} into /tasks.`,
          },
          ...prev,
        ])
        setToast(`Synced ${res.imported} Google Tasks into /tasks!`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Google Tasks sync failed.'
        setLogs((prev) => [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            provider: 'Google Tasks',
            type: 'Manual',
            status: 'Failed',
            records: 0,
            message: msg,
          },
          ...prev,
        ])
        setToast(msg)
      } finally {
        setSyncing(false)
        window.setTimeout(() => setToast(null), 4000)
      }
      return
    }

    if (isGoogleProvider) {
      if (provider.id === 'gcal' && hasGoogleToken && user?.id) {
        try {
          setSyncing(true)
          const res = await syncGoogleCalendarToTasks(user.id, selectedCalId)
          setLogs((prev) => [
            {
              id: `log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              provider: 'Google Calendar',
              type: 'Manual',
              status: 'Success',
              records: res.imported,
              message: `Synced ${res.imported} events from "${res.calendarName}" into /tasks.`,
            },
            ...prev,
          ])
          setToast(`Synced ${res.imported} events from "${res.calendarName}" into /tasks!`)
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Google Calendar sync failed.'
          setLogs((prev) => [
            {
              id: `log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              provider: 'Google Calendar',
              type: 'Manual',
              status: 'Failed',
              records: 0,
              message: msg,
            },
            ...prev,
          ])
          setToast(msg)
        } finally {
          setSyncing(false)
          window.setTimeout(() => setToast(null), 4000)
        }
        return
      }

      if (!user?.id) {
        setToast('Please sign in to your WORK account before connecting Google.')
        window.setTimeout(() => setToast(null), 4000)
        return
      }

      try {
        await startGoogleOAuth()
      } catch (err) {
        setToast(err instanceof Error ? err.message : 'Failed to start Google OAuth.')
        window.setTimeout(() => setToast(null), 4000)
      }
      return
    }

    const now = new Date().toISOString()
    setLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        timestamp: now,
        provider: provider.name,
        type: 'Manual',
        status: 'Pending',
        records: 0,
        message: `Connection requested — add ${provider.category} API keys to enable live sync.`,
      },
      ...prev,
    ])
    setToast(`${provider.name}: ready for API keys in a later step.`)
    window.setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-[18px] font-bold tracking-tight text-brand-navy">
              Integrations
            </h1>
            <span className="hidden h-3.5 w-px bg-zinc-200 sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-zinc-500 sm:inline">
              Connected Services & Sync Logs
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-[11px] font-semibold text-brand-cyan-ink ring-1 ring-cyan-200/70">
            <ShieldCheck className="h-3.5 w-3.5" />
            Tokens stored server-side only
          </span>
        </div>

        <nav aria-label="Integrations sections" className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'connections', label: `Connections (${PROVIDERS.length})` },
              { id: 'logs', label: `Sync Logs (${logs.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'mb-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all',
                tab === item.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-5 md:px-6">
        {toast && (
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50/90 px-4 py-2.5 text-[12px] font-medium text-amber-900 ring-1 ring-amber-200/80">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            {toast}
          </div>
        )}

        {tab === 'connections' ? (
          <Section
            title="Available Providers"
            description="Connect Google once to power Calendar, Tasks, YouTube, GA4 & Search Console"
            contentClassName="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {PROVIDERS.map((p) => {
              const Icon = p.icon
              const isGoogleConnected = ['gcal', 'gtasks', 'yt', 'ga4', 'gsc'].includes(p.id) && hasGoogleToken
              const effectiveStatus: ConnStatus = isGoogleConnected ? 'ready' : p.status
              const badge = STATUS_BADGE[effectiveStatus]
              return (
                <div
                  key={p.id}
                  className="glass-surface flex flex-col justify-between rounded-[26px] p-5 transition-shadow hover:shadow-[0_18px_42px_-16px_rgba(13,27,42,0.12)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-brand-navy ring-1 ring-zinc-200/80 shadow-xs">
                        <Icon className="h-5 w-5" strokeWidth={1.8} />
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
                          badge.className,
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-[15px] font-bold text-brand-navy">
                      {p.name}
                    </h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-zinc-500">
                      {p.description}
                    </p>
                    <p className="mt-3 rounded-xl bg-zinc-100/80 px-2.5 py-1.5 font-mono text-[10px] text-zinc-600">
                      {p.scopes}
                    </p>
                    {p.id === 'ga4' && hasGoogleToken && (
                      <div className="mt-3">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                          GA4 Property ID
                        </label>
                        <input
                          type="text"
                          value={ga4PropertyId}
                          onChange={(e) => {
                            setGa4PropertyId(e.target.value)
                            window.localStorage.setItem('work_gls_ga4_id', e.target.value)
                          }}
                          placeholder="e.g. 123456789"
                          className="w-full rounded-xl border border-zinc-200/80 bg-white px-2.5 py-1.5 text-[12px] text-brand-navy tabular-nums focus:border-brand-cyan focus:outline-none"
                        />
                      </div>
                    )}
                    {p.id === 'gcal' && hasGoogleToken && calendars.length > 0 && (
                      <div className="mt-3">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                          Calendar to sync into /tasks
                        </label>
                        <select
                          value={selectedCalId}
                          onChange={(e) => handleSelectCalendar(e.target.value)}
                          className="w-full rounded-xl border border-zinc-200/80 bg-white px-2.5 py-1.5 text-[12px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                        >
                          {calendars.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.summary}{c.primary ? ' (Primary)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-200/70 pt-3">
                    <span className="text-[11px] text-zinc-500">
                      {p.lastSynced ? `Synced ${p.lastSynced}` : 'Never synced'}
                    </span>
                    <button
                      type="button"
                      disabled={syncing && ['gcal', 'gtasks', 'yt', 'ga4', 'gsc'].includes(p.id)}
                      onClick={() => void handleAction(p)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-navy px-3.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-navy/90 disabled:opacity-60"
                    >
                      <RefreshCw className={cn('h-3 w-3', syncing && ['gcal', 'gtasks', 'yt', 'ga4', 'gsc'].includes(p.id) && 'animate-spin')} />
                      {['gcal', 'gtasks', 'yt', 'ga4', 'gsc'].includes(p.id) && hasGoogleToken ? (syncing ? 'Syncing...' : 'Sync Now') : 'Connect'}
                    </button>
                  </div>
                </div>
              )
            })}
          </Section>
        ) : (
          <Section title="Synchronization Logs" description="Recent scheduled & manual sync runs">
            <div className="overflow-x-auto glass-surface rounded-[24px]">
              <table className="w-full min-w-[680px] text-left text-[12px]">
                <thead className="border-b border-zinc-200/70 bg-white/60 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-3 py-3">Provider</th>
                    <th className="px-3 py-3">Type</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Records</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60">
                  {logs.map((row) => (
                    <tr key={row.id} className="hover:bg-white/60">
                      <td className="px-4 py-3 text-zinc-500 tabular-nums">
                        {format(new Date(row.timestamp), 'MMM d, HH:mm:ss')}
                      </td>
                      <td className="px-3 py-3 font-semibold text-brand-navy">{row.provider}</td>
                      <td className="px-3 py-3 text-zinc-600">{row.type}</td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1',
                            row.status === 'Success'
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/70'
                              : row.status === 'Failed'
                                ? 'bg-rose-50 text-rose-700 ring-rose-200/70'
                                : 'bg-amber-50 text-amber-800 ring-amber-200/70',
                          )}
                        >
                          {row.status === 'Success' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Activity className="h-3 w-3" />
                          )}
                          {row.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-medium text-brand-navy tabular-nums">
                        {row.records}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">{row.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}
