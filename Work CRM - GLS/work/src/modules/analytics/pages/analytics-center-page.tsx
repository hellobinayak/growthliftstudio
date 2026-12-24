import * as React from 'react'
import {
  Activity,
  Calendar,
  Download,
  Eye,
  FileText,
  Globe,
  MousePointerClick,
  Plus,
  Search,
  Timer,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { StatCard } from '@/components/ui/stat-card'
import { ChartPanel } from '@/components/ui/chart-panel'
import { useAuth } from '@/app/auth'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import {
  analyticsSampleData,
  type AnalyticsRange,
  type AnalyticsTab,
} from '@/data/analytics-sample-data'

const RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: 'ytd', label: 'YTD' },
]

const TABS: Array<{ id: AnalyticsTab; label: string }> = [
  { id: 'executive', label: 'Executive' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'website', label: 'Website & SEO' },
  { id: 'content', label: 'Manual Metrics' },
]

interface ManualMetricEntry {
  id: string
  title: string
  channel: string
  views: number
  clicks: number
  recordedDate: string
}

const MANUAL_STORAGE_KEY = 'work_gls_manual_metrics_v1'

const DEFAULT_MANUAL_ENTRIES: ManualMetricEntry[] = [
  {
    id: 'mm-1',
    title: 'Google Ads Campaign Structure for Remodelers',
    channel: 'YouTube',
    views: 4820,
    clicks: 312,
    recordedDate: '2026-12-20',
  },
  {
    id: 'mm-2',
    title: 'Local SEO Checklist for Contractors (2027)',
    channel: 'Blog',
    views: 1840,
    clicks: 94,
    recordedDate: '2026-12-19',
  },
]

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export const AnalyticsCenterPage = () => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = React.useState<AnalyticsTab>('executive')
  const [range, setRange] = React.useState<AnalyticsRange>('30d')
  const [liveYt, setLiveYt] = React.useState<{
    channelTitle: string
    subscribers: number
    views: number
    videos: number
    capturedAt: string
  } | null>(null)
  const [liveVideos, setLiveVideos] = React.useState<Array<{
    id: string
    title: string
    channel: string
    publishedAt: string
    views: number
    likes: number
    comments: number
  }>>([])
  const [liveGa4, setLiveGa4] = React.useState<{
    activeUsers: number
    sessions: number
    engagementRate: number
    eventCount: number
  } | null>(null)

  React.useEffect(() => {
    let active = true
    if (!user?.id) {
      setLiveYt(null)
      setLiveVideos([])
      setLiveGa4(null)
      return
    }
    ;(async () => {
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!wsId || !active) return
        const [chRes, vidRes, gaRes] = await Promise.all([
          supabase
            .from('metric_snapshots')
            .select('metric_name, metric_value, dimensions, captured_at')
            .eq('workspace_id', wsId)
            .eq('entity_type', 'youtube_channel')
            .order('captured_at', { ascending: false })
            .limit(12),
          supabase
            .from('metric_snapshots')
            .select('entity_external_id, metric_value, dimensions, captured_at')
            .eq('workspace_id', wsId)
            .eq('entity_type', 'youtube_video')
            .order('captured_at', { ascending: false })
            .limit(30),
          supabase
            .from('metric_snapshots')
            .select('metric_name, metric_value, captured_at')
            .eq('workspace_id', wsId)
            .eq('entity_type', 'ga4_property')
            .order('captured_at', { ascending: false })
            .limit(12),
        ])

        if (!active) return

        if (chRes.data && chRes.data.length > 0) {
          const latest: Record<string, number> = {}
          let title = 'YouTube Channel'
          let capturedAt = ''
          for (const row of chRes.data) {
            const name = String(row.metric_name)
            if (latest[name] === undefined) {
              latest[name] = Number(row.metric_value ?? 0)
              if (!capturedAt && row.captured_at) capturedAt = String(row.captured_at)
              const dims = row.dimensions as { channel_title?: string } | null
              if (dims?.channel_title) title = dims.channel_title
            }
          }
          setLiveYt({
            channelTitle: title,
            subscribers: latest.subscribers ?? 0,
            views: latest.views ?? 0,
            videos: latest.videos ?? 0,
            capturedAt,
          })
        }

        if (vidRes.data && vidRes.data.length > 0) {
          const seen = new Set<string>()
          const vids: Array<{
            id: string
            title: string
            channel: string
            publishedAt: string
            views: number
            likes: number
            comments: number
          }> = []
          for (const row of vidRes.data) {
            const id = String(row.entity_external_id)
            if (seen.has(id)) continue
            seen.add(id)
            const d = (row.dimensions ?? {}) as {
              title?: string
              channel?: string
              published_at?: string
              likes?: number
              comments?: number
            }
            vids.push({
              id,
              title: d.title ?? 'Untitled',
              channel: d.channel ?? 'YouTube',
              publishedAt: d.published_at ?? '—',
              views: Number(row.metric_value ?? 0),
              likes: Number(d.likes ?? 0),
              comments: Number(d.comments ?? 0),
            })
          }
          vids.sort((a, b) => b.views - a.views)
          setLiveVideos(vids)
        }

        if (gaRes.data && gaRes.data.length > 0) {
          const latest: Record<string, number> = {}
          for (const row of gaRes.data) {
            const name = String(row.metric_name)
            if (latest[name] === undefined) latest[name] = Number(row.metric_value ?? 0)
          }
          setLiveGa4({
            activeUsers: latest.active_users ?? 0,
            sessions: latest.sessions ?? 0,
            engagementRate: latest.engagement_rate ?? 0,
            eventCount: latest.event_count ?? 0,
          })
        }
      } catch {
        // Keep sample fallback
      }
    })()
    return () => {
      active = false
    }
  }, [user?.id])
  const [manualEntries, setManualEntries] = React.useState<ManualMetricEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(MANUAL_STORAGE_KEY)
      if (raw) return JSON.parse(raw) as ManualMetricEntry[]
    } catch {
      // Fallback
    }
    return DEFAULT_MANUAL_ENTRIES
  })

  const [entryTitle, setEntryTitle] = React.useState('')
  const [entryChannel, setEntryChannel] = React.useState('YouTube')
  const [entryViews, setEntryViews] = React.useState('')
  const [entryClicks, setEntryClicks] = React.useState('')

  React.useEffect(() => {
    try {
      window.localStorage.setItem(MANUAL_STORAGE_KEY, JSON.stringify(manualEntries))
    } catch {
      // Ignore
    }
  }, [manualEntries])

  const ds = analyticsSampleData[range]

  const handleExport = () => {
    if (activeTab === 'youtube') {
      downloadCsv(`youtube-analytics-${range}.csv`, [
        ['Title', 'Channel', 'Published', 'Views', 'Watch Hours', 'CTR %', 'Avg Duration', 'Subs Gained'],
        ...ds.youtube.videos.map((v) => [
          v.title,
          v.channel,
          v.publishedDate,
          v.views,
          v.watchHours,
          v.ctr,
          v.avgViewDuration,
          v.subscribersGained,
        ]),
      ])
    } else if (activeTab === 'website') {
      downloadCsv(`website-seo-${range}.csv`, [
        ['Path', 'Users', 'Engagement Rate %', 'Key Events', 'Organic Clicks', 'Impressions', 'Avg Position'],
        ...ds.website.landingPages.map((lp) => [
          lp.path,
          lp.users,
          lp.engagementRate,
          lp.keyEvents,
          lp.organicClicks,
          lp.impressions,
          lp.avgPosition,
        ]),
      ])
    } else {
      downloadCsv(`manual-metrics.csv`, [
        ['Title', 'Channel', 'Views', 'Clicks', 'Recorded Date'],
        ...manualEntries.map((m) => [m.title, m.channel, m.views, m.clicks, m.recordedDate]),
      ])
    }
  }

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault()
    if (!entryTitle.trim()) return
    const next: ManualMetricEntry = {
      id: `mm-${Date.now().toString(36)}`,
      title: entryTitle.trim(),
      channel: entryChannel,
      views: Number(entryViews) || 0,
      clicks: Number(entryClicks) || 0,
      recordedDate: new Date().toISOString().slice(0, 10),
    }
    setManualEntries((prev) => [next, ...prev])
    setEntryTitle('')
    setEntryViews('')
    setEntryClicks('')
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
              Analytics
            </h1>
            <span className="hidden h-3.5 w-px bg-white/[0.1] sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-[#64748B] sm:inline">
              GrowthLift Studio
            </span>
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
                liveYt
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80'
                  : 'bg-[#F8FAFC] text-[#334155] ring-[#E5E7EB]',
              )}
            >
              {liveYt ? `Live · ${liveYt.channelTitle}` : 'Sample data'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-0.5">
              <Calendar className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#64748B] sm:block" />
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRange(r.key)}
                  className={cn(
                    'rounded px-2.5 py-1 text-[11px] font-medium tabular-nums transition-colors',
                    range === r.key
                      ? 'bg-brand-navy text-white'
                      : 'text-[#64748B] hover:text-[#334155]',
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex h-[30px] items-center gap-1.5 glass-surface rounded-[24px] px-2.5 text-[11px] font-medium text-[#334155] hover:border-[#CBD5E1] hover:text-[#0F172A]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>

        <nav aria-label="Analytics sections" className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all mb-1',
                activeTab === t.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-5 md:px-6">
        <p className="text-[11px] text-[#64748B]">
          External API sync (YouTube Data/Analytics, GA4, Search Console) is scheduled for Phase 5. Displaying sample metrics with manual logging ready now.
        </p>

        {/* EXECUTIVE */}
        {activeTab === 'executive' && (
          <div className="space-y-6">
            <Section
              title="Executive Scorecard"
              description={`vs previous ${range.toUpperCase()} period`}
              contentClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              <StatCard title="Active users" value={ds.executive.trafficUsers.value} subtitle="GA4" delta={ds.executive.trafficUsers.delta} deltaTrend="up" icon={Users} isSampleData />
              <StatCard title="Key events" value={ds.executive.keyEvents.value} subtitle="Conversions" delta={ds.executive.keyEvents.delta} deltaTrend="up" icon={Activity} isSampleData />
              <StatCard title="YouTube views" value={ds.executive.youtubeViews.value} subtitle="Both channels" delta={ds.executive.youtubeViews.delta} deltaTrend="up" icon={Eye} isSampleData />
              <StatCard title="Leads acquired" value={ds.executive.leadsAcquired.value} subtitle="CRM pipeline" delta={ds.executive.leadsAcquired.delta} deltaTrend="up" icon={UserPlus} isSampleData />
              <StatCard title="Content published" value={ds.executive.contentPublished.value} subtitle="All channels" delta={ds.executive.contentPublished.delta} deltaTrend="up" icon={FileText} isSampleData />
            </Section>

            <Section title="Momentum & Attribution" contentClassName="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <ChartPanel
                title="Website active users over time"
                subtitle="Source: Google Analytics 4"
                type="line"
                data={ds.executive.trafficTrend}
                valueLabel="users"
                color="#00C2E0"
                isSampleData
              />
              <ChartPanel
                title="Key events by acquisition channel"
                subtitle="Source: GA4 + CRM attribution"
                type="bar"
                data={ds.executive.channelConversions}
                valueLabel="conversions"
                color="#0A7A8E"
                isSampleData
              />
            </Section>
          </div>
        )}

        {/* YOUTUBE */}
        {activeTab === 'youtube' && (
          <div className="space-y-6">
            <Section
              title="YouTube Summary"
              description={liveYt ? `Live snapshot from ${liveYt.channelTitle}` : 'GrowthLift Studio & Personal Channel'}
              contentClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <StatCard
                title="Total views"
                value={liveYt ? liveYt.views.toLocaleString() : ds.youtube.views.value}
                subtitle={liveYt ? 'Synced from YouTube API' : 'Sample data'}
                delta={liveYt ? 'Live' : ds.youtube.views.delta}
                deltaTrend={liveYt ? 'neutral' : 'up'}
                icon={Eye}
                isSampleData={!liveYt}
              />
              <StatCard
                title={liveYt ? 'Total videos' : 'Watch time (hrs)'}
                value={liveYt ? liveYt.videos.toLocaleString() : ds.youtube.watchHours.value}
                subtitle={liveYt ? 'Published on channel' : 'Sample data'}
                delta={liveYt ? 'Live' : ds.youtube.watchHours.delta}
                deltaTrend={liveYt ? 'neutral' : 'up'}
                icon={Timer}
                isSampleData={!liveYt}
              />
              <StatCard
                title="Impressions CTR"
                value={liveYt ? '—' : ds.youtube.avgCtr.value}
                subtitle={liveYt ? 'Requires YT Analytics report' : 'Sample data'}
                delta={liveYt ? undefined : ds.youtube.avgCtr.delta}
                deltaTrend="neutral"
                icon={MousePointerClick}
                isSampleData={!liveYt}
              />
              <StatCard
                title={liveYt ? 'Subscribers' : 'Subscribers gained'}
                value={liveYt ? liveYt.subscribers.toLocaleString() : ds.youtube.subscribersGained.value}
                subtitle={liveYt ? 'Synced from YouTube API' : 'Sample data'}
                delta={liveYt ? 'Live' : ds.youtube.subscribersGained.delta}
                deltaTrend={liveYt ? 'neutral' : 'up'}
                icon={UserPlus}
                isSampleData={!liveYt}
              />
            </Section>

            <Section title="Trends" contentClassName="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <ChartPanel
                title="Views over time"
                subtitle="Combined YouTube views"
                type="line"
                data={ds.youtube.viewsOverTime}
                valueLabel="views"
                color="#00C2E0"
                isSampleData
              />
              <ChartPanel
                title="Views by channel"
                subtitle="GrowthLift Studio vs Personal"
                type="bar"
                data={ds.youtube.byChannel}
                valueLabel="views"
                color="#0A7A8E"
                isSampleData
              />
            </Section>

            <Section title={liveVideos.length > 0 ? `Top Videos (Live · ${liveVideos.length})` : 'Top Videos'}>
              <div className="overflow-x-auto glass-surface rounded-[24px]">
                <table className="w-full min-w-[740px] text-left text-[12px]">
                  <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] uppercase tracking-[0.04em] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5">Video</th>
                      <th className="px-3 py-2.5">Channel</th>
                      <th className="px-3 py-2.5 text-right">Views</th>
                      {liveVideos.length > 0 ? (
                        <>
                          <th className="px-3 py-2.5 text-right">Likes</th>
                          <th className="px-3 py-2.5 text-right">Comments</th>
                          <th className="px-4 py-2.5 text-right">Published</th>
                        </>
                      ) : (
                        <>
                          <th className="px-3 py-2.5 text-right">Watch Hrs</th>
                          <th className="px-3 py-2.5 text-right">CTR</th>
                          <th className="px-3 py-2.5 text-right">Avg Dur</th>
                          <th className="px-4 py-2.5 text-right">Subs</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {liveVideos.length > 0
                      ? liveVideos.map((v) => (
                          <tr key={v.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-4 py-2.5 font-medium text-[#0F172A]">{v.title}</td>
                            <td className="px-3 py-2.5 text-[#475569]">{v.channel}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-[#0F172A] tabular-nums">{v.views.toLocaleString()}</td>
                            <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{v.likes.toLocaleString()}</td>
                            <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{v.comments.toLocaleString()}</td>
                            <td className="px-4 py-2.5 text-right text-[#64748B] tabular-nums">{v.publishedAt}</td>
                          </tr>
                        ))
                      : ds.youtube.videos.map((v) => (
                          <tr key={v.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-4 py-2.5 font-medium text-[#0F172A]">{v.title}</td>
                            <td className="px-3 py-2.5 text-[#475569]">{v.channel}</td>
                            <td className="px-3 py-2.5 text-right text-[#0F172A] tabular-nums">{v.views.toLocaleString()}</td>
                            <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{v.watchHours}</td>
                            <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{v.ctr}%</td>
                            <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{v.avgViewDuration}</td>
                            <td className="px-4 py-2.5 text-right text-[#047857] tabular-nums">+{v.subscribersGained}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>
        )}

        {/* WEBSITE & SEO */}
        {activeTab === 'website' && (
          <div className="space-y-6">
            <Section
              title="Website & SEO Health"
              description="GA4 engagement paired with Search Console visibility"
              contentClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              <StatCard
                title="Active users"
                value={liveGa4 ? liveGa4.activeUsers.toLocaleString() : ds.website.users.value}
                subtitle={liveGa4 ? 'GA4 · Live 30d' : 'GA4'}
                delta={liveGa4 ? `${liveGa4.sessions.toLocaleString()} sessions` : ds.website.users.delta}
                deltaTrend={liveGa4 ? 'neutral' : 'up'}
                icon={Globe}
                isSampleData={!liveGa4}
              />
              <StatCard
                title="Engagement rate"
                value={liveGa4 ? `${liveGa4.engagementRate}%` : ds.website.engagementRate.value}
                subtitle={liveGa4 ? `${liveGa4.eventCount.toLocaleString()} events` : 'GA4'}
                delta={liveGa4 ? 'Live' : ds.website.engagementRate.delta}
                deltaTrend={liveGa4 ? 'neutral' : 'up'}
                icon={TrendingUp}
                isSampleData={!liveGa4}
              />
              <StatCard title="Organic clicks" value={ds.website.organicClicks.value} subtitle="Search Console" delta={ds.website.organicClicks.delta} deltaTrend="up" icon={MousePointerClick} isSampleData />
              <StatCard title="Avg position" value={ds.website.avgPosition.value} subtitle="Search Console" delta={ds.website.avgPosition.delta} deltaTrend="up" icon={Search} isSampleData />
            </Section>

            <Section title="Traffic & Search Trends" contentClassName="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <ChartPanel
                title="Organic clicks over time"
                subtitle="Source: Google Search Console"
                type="line"
                data={ds.website.organicTrend}
                valueLabel="clicks"
                color="#34D399"
                isSampleData
              />
              <ChartPanel
                title="Traffic sources"
                subtitle="Source: Google Analytics 4"
                type="bar"
                data={ds.website.trafficSources}
                valueLabel="users"
                color="#0A7A8E"
                isSampleData
              />
            </Section>

            <Section title="Top Landing Pages (GA4 + GSC)">
              <div className="overflow-x-auto glass-surface rounded-[24px]">
                <table className="w-full min-w-[740px] text-left text-[12px]">
                  <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] uppercase tracking-[0.04em] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5">Page Path</th>
                      <th className="px-3 py-2.5 text-right">Users</th>
                      <th className="px-3 py-2.5 text-right">Engage %</th>
                      <th className="px-3 py-2.5 text-right">Key Events</th>
                      <th className="px-3 py-2.5 text-right">Org Clicks</th>
                      <th className="px-3 py-2.5 text-right">Impr.</th>
                      <th className="px-4 py-2.5 text-right">Avg Pos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {ds.website.landingPages.map((lp) => (
                      <tr key={lp.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-2.5 font-mono text-[11px] text-[#0F172A]">{lp.path}</td>
                        <td className="px-3 py-2.5 text-right text-[#0F172A] tabular-nums">{lp.users.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{lp.engagementRate}%</td>
                        <td className="px-3 py-2.5 text-right text-[#047857] tabular-nums">{lp.keyEvents}</td>
                        <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{lp.organicClicks.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{lp.impressions.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right text-[#334155] tabular-nums">{lp.avgPosition}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          </div>
        )}

        {/* MANUAL METRICS */}
        {activeTab === 'content' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddManual}
              className="grid grid-cols-1 gap-2.5 glass-surface rounded-[24px] p-3.5 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                type="text"
                value={entryTitle}
                onChange={(e) => setEntryTitle(e.target.value)}
                placeholder="Content title *"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8]"
              />
              <select
                value={entryChannel}
                onChange={(e) => setEntryChannel(e.target.value)}
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155]"
              >
                <option value="YouTube">YouTube</option>
                <option value="Blog">Blog</option>
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="LinkedIn">LinkedIn</option>
              </select>
              <input
                type="number"
                value={entryViews}
                onChange={(e) => setEntryViews(e.target.value)}
                placeholder="Views / Reach"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] tabular-nums"
              />
              <input
                type="number"
                value={entryClicks}
                onChange={(e) => setEntryClicks(e.target.value)}
                placeholder="Clicks / Engagements"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] tabular-nums"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Log Metric
              </button>
            </form>

            <div className="overflow-x-auto glass-surface rounded-[24px]">
              <table className="w-full min-w-[600px] text-left text-[12px]">
                <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] uppercase tracking-[0.04em] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5">Content Item</th>
                    <th className="px-3 py-2.5">Channel</th>
                    <th className="px-3 py-2.5 text-right">Views / Reach</th>
                    <th className="px-3 py-2.5 text-right">Clicks / Eng.</th>
                    <th className="px-4 py-2.5 text-right">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {manualEntries.map((m) => (
                    <tr key={m.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-2.5 font-medium text-[#0F172A]">{m.title}</td>
                      <td className="px-3 py-2.5 text-[#475569]">{m.channel}</td>
                      <td className="px-3 py-2.5 text-right text-[#0F172A] tabular-nums">{m.views.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right text-[#475569] tabular-nums">{m.clicks.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right text-[#64748B] tabular-nums">{m.recordedDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
