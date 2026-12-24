import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'

export interface GoogleCalendarInfo {
  id: string
  summary: string
  primary?: boolean
}

export interface SyncResult {
  imported: number
  calendarName: string
  calendarCount: number
  calendars: GoogleCalendarInfo[]
}

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks.readonly',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/yt-analytics.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/webmasters.readonly',
].join(' ')

export async function startGoogleOAuth(): Promise<void> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession()

  if (sessionError) throw sessionError
  if (!session?.user) {
    throw new Error('Please sign in to your WORK account before connecting Google.')
  }

  const hasGoogleIdentity = (session.user.identities ?? []).some(
    (identity) => identity.provider === 'google',
  )

  const oauthOptions = {
    scopes: GOOGLE_SCOPES,
    redirectTo: `${window.location.origin}/integrations`,
    queryParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  }

  // Link Google to the signed-in account so no duplicate user account is created.
  if (!hasGoogleIdentity) {
    const { error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: oauthOptions,
    })
    if (error) throw error
    return
  }

  // Already linked: re-authorize scopes on the existing Google identity.
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: oauthOptions,
  })
  if (error) throw error
}

export async function getGoogleProviderToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.provider_token ?? null
}

export async function listGoogleCalendars(): Promise<GoogleCalendarInfo[]> {
  const token = await getGoogleProviderToken()
  if (!token) return []

  const res = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []

  const json = (await res.json()) as {
    items?: Array<{ id: string; summary?: string; primary?: boolean }>
  }
  return (json.items ?? []).map((c) => ({
    id: c.id,
    summary: c.summary ?? c.id,
    primary: Boolean(c.primary),
  }))
}

interface GoogleCalendarEvent {
  id: string
  summary?: string
  description?: string
  location?: string
  hangoutLink?: string
  status?: string
  start?: { dateTime?: string; date?: string }
  end?: { dateTime?: string; date?: string }
}

function formatEventTimeRange(ev: GoogleCalendarEvent): string {
  if (!ev.start?.dateTime) return 'All day'
  const fmt = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
  const startStr = fmt.format(new Date(ev.start.dateTime))
  if (!ev.end?.dateTime) return startStr
  const endStr = fmt.format(new Date(ev.end.dateTime))
  return `${startStr} – ${endStr}`
}

function getLocalDateKey(ev: GoogleCalendarEvent): string {
  if (ev.start?.date) return ev.start.date.slice(0, 10)
  const raw = ev.start?.dateTime ?? new Date().toISOString()
  const dt = new Date(raw)
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const d = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export async function syncGoogleCalendarToTasks(
  userId: string,
  calendarId = 'primary',
): Promise<SyncResult> {
  const token = await getGoogleProviderToken()
  if (!token) {
    throw new Error('Google access token not found. Click "Connect" to authorize Google Calendar.')
  }

  const wsId = await getActiveWorkspaceId(userId)
  if (!wsId) {
    throw new Error('No active workspace found. Make sure your account is added to workspace_members.')
  }

  const calendars = await listGoogleCalendars()
  const selectedCal = calendars.find((c) => c.id === calendarId)
  const calendarName = selectedCal?.summary ?? calendarId

  const now = new Date()
  const timeMin = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const timeMax = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const eventsUrl = new URL(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
  )
  eventsUrl.searchParams.set('singleEvents', 'true')
  eventsUrl.searchParams.set('orderBy', 'startTime')
  eventsUrl.searchParams.set('timeMin', timeMin)
  eventsUrl.searchParams.set('timeMax', timeMax)
  eventsUrl.searchParams.set('maxResults', '50')

  const evRes = await fetch(eventsUrl.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!evRes.ok) {
    throw new Error(`Failed to fetch events (${evRes.status})`)
  }
  const evJson = (await evRes.json()) as { items?: GoogleCalendarEvent[] }
  const events = (evJson.items ?? []).filter((e) => e.status !== 'cancelled' && e.summary)

  let imported = 0
  if (events.length > 0) {
    const rows = events.map((ev) => {
      const dueDate = getLocalDateKey(ev)
      const timeRange = formatEventTimeRange(ev)
      const detailParts = [
        `🕒 ${timeRange}`,
        ev.location ? `📍 ${ev.location}` : '',
        ev.hangoutLink ? `🔗 ${ev.hangoutLink}` : '',
        ev.description ? ev.description.trim() : '',
      ].filter(Boolean)

      return {
        workspace_id: wsId,
        title: ev.summary as string,
        description: detailParts.join('\n'),
        status: 'todo',
        priority: 'Normal',
        assigned_to: userId,
        created_by: userId,
        due_date: dueDate,
        source: 'google_calendar',
        external_event_id: ev.id,
      }
    })

    const { error } = await supabase
      .from('tasks')
      .upsert(rows, { onConflict: 'workspace_id,source,external_event_id' })

    if (error) throw error
    imported = rows.length
  }

  await supabase.from('sync_logs').insert({
    workspace_id: wsId,
    provider: 'Google Calendar',
    sync_type: 'manual',
    status: 'success',
    records_processed: imported,
    error_message: `Calendar: ${calendarName}`,
    completed_at: new Date().toISOString(),
  })

  return { imported, calendarName, calendarCount: calendars.length, calendars }
}

interface GoogleTaskItem {
  id: string
  title?: string
  notes?: string
  status?: 'needsAction' | 'completed'
  due?: string
  completed?: string
}

export async function syncGoogleTasksToSupabase(userId: string): Promise<{
  imported: number
  listCount: number
}> {
  const token = await getGoogleProviderToken()
  if (!token) {
    throw new Error('Google access token not found. Click "Connect" to authorize Google Tasks.')
  }

  const wsId = await getActiveWorkspaceId(userId)
  if (!wsId) {
    throw new Error('No active workspace found. Make sure your account is added to workspace_members.')
  }

  // 1. Fetch all task lists
  const listsRes = await fetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!listsRes.ok) {
    throw new Error(`Google Tasks API error (${listsRes.status}): ${await listsRes.text()}`)
  }
  const listsJson = (await listsRes.json()) as {
    items?: Array<{ id: string; title?: string }>
  }
  const lists = listsJson.items ?? []

  // 2. Fetch tasks from each list (including completed tasks)
  const rows: Array<Record<string, unknown>> = []
  for (const list of lists) {
    const tUrl = new URL(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(list.id)}/tasks`)
    tUrl.searchParams.set('showCompleted', 'true')
    tUrl.searchParams.set('showHidden', 'false')
    tUrl.searchParams.set('maxResults', '100')

    const tRes = await fetch(tUrl.toString(), {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!tRes.ok) continue

    const tJson = (await tRes.json()) as { items?: GoogleTaskItem[] }
    for (const item of tJson.items ?? []) {
      if (!item.title?.trim()) continue
      const isDone = item.status === 'completed'
      rows.push({
        workspace_id: wsId,
        title: item.title.trim(),
        description: item.notes ?? (list.title ? `List: ${list.title}` : ''),
        status: isDone ? 'done' : 'todo',
        priority: 'Normal',
        assigned_to: userId,
        created_by: userId,
        due_date: item.due ? item.due.slice(0, 10) : new Date().toISOString().slice(0, 10),
        completed_at: isDone ? (item.completed ?? new Date().toISOString()) : null,
        source: 'google_tasks',
        external_event_id: item.id,
      })
    }
  }

  if (rows.length > 0) {
    const { error } = await supabase
      .from('tasks')
      .upsert(rows, { onConflict: 'workspace_id,source,external_event_id' })
    if (error) throw error
  }

  await supabase.from('sync_logs').insert({
    workspace_id: wsId,
    provider: 'Google Tasks',
    sync_type: 'manual',
    status: 'success',
    records_processed: rows.length,
    error_message: `Synced across ${lists.length} task list${lists.length === 1 ? '' : 's'}`,
    completed_at: new Date().toISOString(),
  })

  return { imported: rows.length, listCount: lists.length }
}
