import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { getGoogleProviderToken } from '@/services/google/calendar-sync'

export interface YouTubeSyncSummary {
  channelTitle: string
  subscribers: number
  views: number
  videos: number
  videoRows: number
}

export async function syncYouTubeStats(userId: string): Promise<YouTubeSyncSummary> {
  const token = await getGoogleProviderToken()
  if (!token) {
    throw new Error('Google access token missing. Click Connect to authorize YouTube access.')
  }

  const wsId = await getActiveWorkspaceId(userId)
  if (!wsId) {
    throw new Error('No active workspace found for your account.')
  }

  const res = await fetch(
    'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true',
    { headers: { Authorization: `Bearer ${token}` } },
  )

  if (!res.ok) {
    throw new Error(`YouTube API error (${res.status}): enable YouTube Data API v3 in Google Cloud & reconnect.`)
  }

  const json = (await res.json()) as {
    items?: Array<{
      id: string
      snippet?: { title?: string }
      statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string }
      contentDetails?: { relatedPlaylists?: { uploads?: string } }
    }>
  }

  const ch = json.items?.[0]
  if (!ch) {
    throw new Error('No YouTube channel found on this Google account.')
  }

  const subscribers = Number(ch.statistics?.subscriberCount ?? 0)
  const views = Number(ch.statistics?.viewCount ?? 0)
  const videos = Number(ch.statistics?.videoCount ?? 0)
  const channelTitle = ch.snippet?.title ?? 'YouTube Channel'
  const today = new Date().toISOString().slice(0, 10)

  const snapshots: Array<Record<string, unknown>> = [
    { metric_name: 'subscribers', metric_value: subscribers },
    { metric_name: 'views', metric_value: views },
    { metric_name: 'videos', metric_value: videos },
  ].map((m) => ({
    workspace_id: wsId,
    entity_type: 'youtube_channel',
    entity_external_id: ch.id,
    metric_name: m.metric_name,
    metric_value: m.metric_value,
    dimensions: { channel_title: channelTitle },
    period_start: today,
    period_end: today,
  }))

  // Fetch recent videos from uploads playlist
  let videoRows = 0
  const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads
  if (uploadsId) {
    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(uploadsId)}&maxResults=10`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    if (plRes.ok) {
      const plJson = (await plRes.json()) as {
        items?: Array<{ contentDetails?: { videoId?: string } }>
      }
      const videoIds = (plJson.items ?? [])
        .map((i) => i.contentDetails?.videoId)
        .filter((id): id is string => Boolean(id))

      if (videoIds.length > 0) {
        const vRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${videoIds.join(',')}`,
          { headers: { Authorization: `Bearer ${token}` } },
        )
        if (vRes.ok) {
          const vJson = (await vRes.json()) as {
            items?: Array<{
              id: string
              snippet?: { title?: string; publishedAt?: string }
              statistics?: { viewCount?: string; likeCount?: string; commentCount?: string }
            }>
          }
          for (const v of vJson.items ?? []) {
            snapshots.push({
              workspace_id: wsId,
              entity_type: 'youtube_video',
              entity_external_id: v.id,
              metric_name: 'video_views',
              metric_value: Number(v.statistics?.viewCount ?? 0),
              dimensions: {
                title: v.snippet?.title ?? 'Untitled',
                channel: channelTitle,
                published_at: (v.snippet?.publishedAt ?? today).slice(0, 10),
                likes: Number(v.statistics?.likeCount ?? 0),
                comments: Number(v.statistics?.commentCount ?? 0),
              },
              period_start: today,
              period_end: today,
            })
            videoRows += 1
          }
        }
      }
    }
  }

  const { error } = await supabase.from('metric_snapshots').insert(snapshots)
  if (error) throw error

  await supabase.from('sync_logs').insert({
    workspace_id: wsId,
    provider: 'YouTube Data & Analytics',
    sync_type: 'manual',
    status: 'success',
    records_processed: snapshots.length,
    error_message: `${channelTitle}: ${subscribers.toLocaleString()} subs · ${views.toLocaleString()} views · ${videoRows} videos`,
    completed_at: new Date().toISOString(),
  })

  return { channelTitle, subscribers, views, videos, videoRows }
}

export async function syncGa4Stats(
  userId: string,
  propertyId: string,
): Promise<{ activeUsers: number; sessions: number; engagementRate: number; eventCount: number }> {
  const cleanId = propertyId.replace(/^properties\//, '').trim()
  if (!cleanId) {
    throw new Error('Enter your GA4 Property ID (digits only) first.')
  }

  const token = await getGoogleProviderToken()
  if (!token) {
    throw new Error('Google access token missing. Click Connect to authorize GA4 access.')
  }

  const wsId = await getActiveWorkspaceId(userId)
  if (!wsId) {
    throw new Error('No active workspace found for your account.')
  }

  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(cleanId)}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '30daysAgo', endDate: 'today' }],
        metrics: [
          { name: 'activeUsers' },
          { name: 'sessions' },
          { name: 'engagementRate' },
          { name: 'eventCount' },
        ],
      }),
    },
  )

  if (!res.ok) {
    throw new Error(`GA4 API error (${res.status}): check Property ID & enable Google Analytics Data API.`)
  }

  const json = (await res.json()) as {
    rows?: Array<{ metricValues?: Array<{ value?: string }> }>
  }
  const vals = json.rows?.[0]?.metricValues ?? []
  const activeUsers = Number(vals[0]?.value ?? 0)
  const sessions = Number(vals[1]?.value ?? 0)
  const engagementRate = Math.round(Number(vals[2]?.value ?? 0) * 1000) / 10
  const eventCount = Number(vals[3]?.value ?? 0)
  const today = new Date().toISOString().slice(0, 10)

  const snapshots = [
    { metric_name: 'active_users', metric_value: activeUsers },
    { metric_name: 'sessions', metric_value: sessions },
    { metric_name: 'engagement_rate', metric_value: engagementRate },
    { metric_name: 'event_count', metric_value: eventCount },
  ].map((m) => ({
    workspace_id: wsId,
    entity_type: 'ga4_property',
    entity_external_id: cleanId,
    metric_name: m.metric_name,
    metric_value: m.metric_value,
    dimensions: { property_id: cleanId },
    period_start: today,
    period_end: today,
  }))

  const { error } = await supabase.from('metric_snapshots').insert(snapshots)
  if (error) throw error

  await supabase.from('sync_logs').insert({
    workspace_id: wsId,
    provider: 'Google Analytics 4',
    sync_type: 'manual',
    status: 'success',
    records_processed: snapshots.length,
    error_message: `Property ${cleanId}: ${activeUsers.toLocaleString()} users · ${sessions.toLocaleString()} sessions`,
    completed_at: new Date().toISOString(),
  })

  return { activeUsers, sessions, engagementRate, eventCount }
}

export async function syncSearchConsoleSites(userId: string): Promise<{ siteCount: number; sites: string[] }> {
  const token = await getGoogleProviderToken()
  if (!token) {
    throw new Error('Google access token missing. Click Connect to authorize Search Console.')
  }

  const wsId = await getActiveWorkspaceId(userId)
  if (!wsId) {
    throw new Error('No active workspace found for your account.')
  }

  const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    throw new Error(`Search Console API error (${res.status}): enable Search Console API in Google Cloud & reconnect.`)
  }

  const json = (await res.json()) as {
    siteEntry?: Array<{ siteUrl: string }>
  }
  const sites = (json.siteEntry ?? []).map((s) => s.siteUrl)

  await supabase.from('sync_logs').insert({
    workspace_id: wsId,
    provider: 'Google Search Console',
    sync_type: 'manual',
    status: 'success',
    records_processed: sites.length,
    error_message: sites.length > 0 ? `Sites: ${sites.join(', ')}` : 'No verified sites found',
    completed_at: new Date().toISOString(),
  })

  return { siteCount: sites.length, sites }
}
