import { useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { useAuth } from '@/app/auth'
import { createInitialContentStudioState } from '@/data/content-studio-sample-data'
import type {
  Channel,
  ChecklistItem,
  ContentItem,
  ContentObjective,
  ContentPlatform,
  ContentPriority,
  ContentPublication,
  ContentStatus,
  ContentStatusHistory,
  ContentStudioState,
  ContentType,
  ContentVersion,
  FormatTemplate,
} from '@/modules/content/types/content-studio'

const STORAGE_KEY = 'work_gls_content_studio_v1'

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function loadLocalState(): ContentStudioState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ContentStudioState
      if (parsed && Array.isArray(parsed.items) && Array.isArray(parsed.channels)) {
        return parsed
      }
    }
  } catch {
    // Fallback
  }
  return createInitialContentStudioState()
}

export interface CreateContentInput {
  title: string
  description: string
  type: ContentType
  objective: ContentObjective
  status: ContentStatus
  priority: ContentPriority
  primaryChannelId: string
  assignee: string
  dueDate: string
  tags: string[]
  parentContentId?: string | null
  draftBody?: string
}

export interface CreateChannelInput {
  name: string
  platform: ContentPlatform
  url: string
  brand: string
}

function mapDbChannel(r: Record<string, unknown>): Channel {
  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    platform: (r.platform as ContentPlatform) ?? 'YouTube',
    url: String(r.channel_url ?? ''),
    brand: String(r.brand ?? 'GrowthLift Studio'),
    status: r.status === 'inactive' ? 'inactive' : 'active',
    createdAt: String(r.created_at ?? new Date().toISOString()),
  }
}

function mapDbItem(r: Record<string, unknown>): ContentItem {
  return {
    id: String(r.id),
    title: String(r.title ?? ''),
    description: String(r.description ?? ''),
    type: (r.type as ContentType) ?? 'Video',
    objective: (r.objective as ContentObjective) ?? 'Education',
    status: (r.status as ContentStatus) ?? 'Idea',
    priority: (r.priority as ContentPriority) ?? 'Normal',
    primaryChannelId: r.primary_channel_id ? String(r.primary_channel_id) : '',
    assignee: 'Binayak',
    dueDate: r.due_date ? String(r.due_date).slice(0, 10) : format(new Date(), 'yyyy-MM-dd'),
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    parentContentId: r.parent_content_id ? String(r.parent_content_id) : null,
    draftBody: String(r.draft_body ?? ''),
    formatTemplate: (r.format_template as FormatTemplate) ?? 'Long-Form',
    hook: String(r.hook ?? ''),
    shotList: String(r.shot_list ?? ''),
    titleVariants: Array.isArray(r.title_variants) ? (r.title_variants as string[]) : [],
    prePublishChecklist: Array.isArray(r.pre_publish_checklist)
      ? (r.pre_publish_checklist as ChecklistItem[])
      : undefined,
    createdBy: 'Binayak',
    createdAt: String(r.created_at ?? new Date().toISOString()),
    updatedAt: String(r.updated_at ?? new Date().toISOString()),
  }
}

function mapDbHistory(r: Record<string, unknown>): ContentStatusHistory {
  return {
    id: String(r.id),
    contentId: String(r.content_id),
    oldStatus: r.old_status ? (r.old_status as ContentStatus) : null,
    newStatus: (r.new_status as ContentStatus) ?? 'Idea',
    changedBy: 'Binayak',
    changedAt: String(r.changed_at ?? new Date().toISOString()),
    note: r.note ? String(r.note) : undefined,
  }
}

function mapDbVersion(r: Record<string, unknown>): ContentVersion {
  return {
    id: String(r.id),
    contentId: String(r.content_id),
    versionNumber: Number(r.version_number ?? 1),
    body: String(r.body ?? ''),
    createdBy: 'Binayak',
    createdAt: String(r.created_at ?? new Date().toISOString()),
  }
}

function mapDbPub(r: Record<string, unknown>): ContentPublication {
  return {
    id: String(r.id),
    contentId: String(r.content_id),
    channelId: String(r.channel_id),
    status: r.status === 'Published' ? 'Published' : 'Scheduled',
    scheduledAt: r.scheduled_at ? String(r.scheduled_at) : null,
    publishedAt: r.published_at ? String(r.published_at) : null,
    url: String(r.url ?? ''),
    createdBy: 'Binayak',
  }
}

export function useContentStudio() {
  const { user } = useAuth()
  const [state, setState] = useState<ContentStudioState>(loadLocalState)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [isLiveSupabase, setIsLiveSupabase] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)

  useEffect(() => {
    if (isLiveSupabase) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore
    }
  }, [state, isLiveSupabase])

  useEffect(() => {
    let active = true
    if (!user?.id) {
      setIsLiveSupabase(false)
      setWorkspaceId(null)
      setSyncError(null)
      setState(loadLocalState())
      return
    }

    ;(async () => {
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!active) return
        if (!wsId) {
          setSyncError('No active workspace found for your account.')
          return
        }

        const [chRes, itemRes, histRes, verRes, pubRes] = await Promise.all([
          supabase.from('channels').select('*').eq('workspace_id', wsId).order('created_at', { ascending: true }),
          supabase.from('content_items').select('*').eq('workspace_id', wsId).order('created_at', { ascending: false }),
          supabase.from('content_status_history').select('*').eq('workspace_id', wsId).order('changed_at', { ascending: false }),
          supabase.from('content_versions').select('*').eq('workspace_id', wsId).order('created_at', { ascending: false }),
          supabase.from('content_publications').select('*').eq('workspace_id', wsId).order('created_at', { ascending: false }),
        ])

        if (!active) return
        if (chRes.error) throw chRes.error
        if (itemRes.error) throw itemRes.error

        setWorkspaceId(wsId)
        setIsLiveSupabase(true)
        setSyncError(null)
        setState({
          channels: (chRes.data ?? []).map((r) => mapDbChannel(r as Record<string, unknown>)),
          tags: [],
          items: (itemRes.data ?? []).map((r) => mapDbItem(r as Record<string, unknown>)),
          history: (histRes.data ?? []).map((r) => mapDbHistory(r as Record<string, unknown>)),
          versions: (verRes.data ?? []).map((r) => mapDbVersion(r as Record<string, unknown>)),
          publications: (pubRes.data ?? []).map((r) => mapDbPub(r as Record<string, unknown>)),
          comments: [],
          researchNotes: [],
        })
      } catch (err) {
        if (!active) return
        setSyncError(err instanceof Error ? err.message : 'Failed to load Content Studio from Supabase.')
      }
    })()

    return () => {
      active = false
    }
  }, [user?.id])

  const createContent = useCallback(
    (input: CreateContentInput, actor = 'Binayak'): ContentItem => {
      const now = new Date().toISOString()
      const tempItem: ContentItem = {
        id: makeId('cnt'),
        title: input.title.trim(),
        description: input.description.trim(),
        type: input.type,
        objective: input.objective,
        status: input.status,
        priority: input.priority,
        primaryChannelId: input.primaryChannelId,
        assignee: input.assignee,
        dueDate: input.dueDate,
        tags: input.tags,
        parentContentId: input.parentContentId ?? null,
        draftBody: input.draftBody ?? '',
        createdBy: actor,
        createdAt: now,
        updatedAt: now,
      }

      setState((prev) => ({
        ...prev,
        items: [tempItem, ...prev.items],
        history: [
          {
            id: makeId('h'),
            contentId: tempItem.id,
            oldStatus: null,
            newStatus: tempItem.status,
            changedBy: actor,
            changedAt: now,
            note: tempItem.parentContentId ? 'Created as derivative content' : 'Created item',
          },
          ...prev.history,
        ],
      }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('content_items')
          .insert({
            workspace_id: workspaceId,
            parent_content_id: input.parentContentId || null,
            primary_channel_id: input.primaryChannelId || null,
            title: tempItem.title,
            description: tempItem.description,
            type: tempItem.type,
            objective: tempItem.objective,
            status: tempItem.status,
            priority: tempItem.priority,
            assignee_id: user.id,
            created_by: user.id,
            due_date: tempItem.dueDate || null,
            draft_body: tempItem.draftBody,
            tags: tempItem.tags,
          })
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSyncError(`Create content failed: ${error.message}`)
              setState((prev) => ({
                ...prev,
                items: prev.items.filter((i) => i.id !== tempItem.id),
                history: prev.history.filter((h) => h.contentId !== tempItem.id),
              }))
              return
            }
            if (data) {
              const saved = mapDbItem(data as Record<string, unknown>)
              setState((prev) => ({
                ...prev,
                items: prev.items.map((i) => (i.id === tempItem.id ? saved : i)),
              }))
              void supabase
                .from('content_status_history')
                .insert({
                  workspace_id: workspaceId,
                  content_id: saved.id,
                  old_status: null,
                  new_status: saved.status,
                  changed_by: user.id,
                  note: saved.parentContentId ? 'Created as derivative content' : 'Created item',
                })
                .then(({ error: histErr }) => {
                  if (histErr) setSyncError(`Content history log failed: ${histErr.message}`)
                })
            }
          })
      }

      return tempItem
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const updateContent = useCallback(
    (id: string, patch: Partial<Omit<ContentItem, 'id' | 'createdAt' | 'createdBy'>>, actor = 'Binayak') => {
      const now = new Date().toISOString()
      const existing = state.items.find((i) => i.id === id)
      const statusChanged = patch.status && existing && patch.status !== existing.status

      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === id ? { ...item, ...patch, updatedAt: now } : item)),
        history: statusChanged && existing
          ? [
              {
                id: makeId('h'),
                contentId: id,
                oldStatus: existing.status,
                newStatus: patch.status as ContentStatus,
                changedBy: actor,
                changedAt: now,
              },
              ...prev.history,
            ]
          : prev.history,
      }))

      if (isLiveSupabase && workspaceId) {
        const dbPatch: Record<string, unknown> = {}
        if (patch.title !== undefined) dbPatch.title = patch.title
        if (patch.description !== undefined) dbPatch.description = patch.description
        if (patch.type !== undefined) dbPatch.type = patch.type
        if (patch.status !== undefined) dbPatch.status = patch.status
        if (patch.priority !== undefined) dbPatch.priority = patch.priority
        if (patch.primaryChannelId !== undefined) dbPatch.primary_channel_id = patch.primaryChannelId || null
        if (patch.dueDate !== undefined) dbPatch.due_date = patch.dueDate || null
        if (patch.draftBody !== undefined) dbPatch.draft_body = patch.draftBody
        if (patch.tags !== undefined) dbPatch.tags = patch.tags
        const sampleItem = state.items[0]
        const hasP4 = Boolean(sampleItem && sampleItem.formatTemplate !== undefined)
        if (hasP4) {
          if (patch.formatTemplate !== undefined) dbPatch.format_template = patch.formatTemplate
          if (patch.hook !== undefined) dbPatch.hook = patch.hook
          if (patch.shotList !== undefined) dbPatch.shot_list = patch.shotList
          if (patch.titleVariants !== undefined) dbPatch.title_variants = patch.titleVariants
          if (patch.prePublishChecklist !== undefined) dbPatch.pre_publish_checklist = patch.prePublishChecklist
        }

        void supabase
          .from('content_items')
          .update(dbPatch)
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Update content failed: ${error.message}` : 'Update content failed: no rows modified (permission denied or item missing).',
              )
              if (existing) {
                setState((prev) => ({
                  ...prev,
                  items: prev.items.map((item) => (item.id === id ? existing : item)),
                }))
              }
              return
            }
            setSyncError(null)
            if (statusChanged && existing && user?.id) {
              void supabase
                .from('content_status_history')
                .insert({
                  workspace_id: workspaceId,
                  content_id: id,
                  old_status: existing.status,
                  new_status: patch.status,
                  changed_by: user.id,
                })
                .then(({ error: histErr }) => {
                  if (histErr) setSyncError(`Content history log failed: ${histErr.message}`)
                })
            }
          })
      }
    },
    [state.items, isLiveSupabase, workspaceId, user?.id],
  )

  const moveContentStatus = useCallback(
    (id: string, newStatus: ContentStatus, note?: string, actor = 'Binayak') => {
      updateContent(id, { status: newStatus }, actor)
      void note
    },
    [updateContent],
  )

  const deleteContent = useCallback(
    (id: string) => {
      const previousItem = state.items.find((i) => i.id === id)
      setState((prev) => ({
        ...prev,
        items: prev.items
          .filter((i) => i.id !== id)
          .map((i) => (i.parentContentId === id ? { ...i, parentContentId: null } : i)),
        history: prev.history.filter((h) => h.contentId !== id),
        versions: prev.versions.filter((v) => v.contentId !== id),
        publications: prev.publications.filter((p) => p.contentId !== id),
        comments: prev.comments.filter((c) => c.contentId !== id),
      }))
      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('content_items')
          .delete()
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Delete content failed: ${error.message}` : 'Delete content failed: no rows removed (permission denied or item missing).',
              )
              if (previousItem) {
                setState((prev) => ({ ...prev, items: [previousItem, ...prev.items] }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.items, isLiveSupabase, workspaceId],
  )

  const saveDraftVersion = useCallback(
    (contentId: string, body: string, actor = 'Binayak') => {
      const now = new Date().toISOString()
      const existingVersions = state.versions.filter((v) => v.contentId === contentId)
      const nextNum =
        existingVersions.length > 0 ? Math.max(...existingVersions.map((v) => v.versionNumber)) + 1 : 1

      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item.id === contentId ? { ...item, draftBody: body, updatedAt: now } : item)),
        versions: [
          { id: makeId('v'), contentId, versionNumber: nextNum, body, createdBy: actor, createdAt: now },
          ...prev.versions,
        ],
      }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('content_items')
          .update({ draft_body: body })
          .eq('id', contentId)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Save draft failed: ${error.message}` : 'Save draft failed: no rows modified (permission denied or item missing).',
              )
            }
          })
        void supabase
          .from('content_versions')
          .insert({
            workspace_id: workspaceId,
            content_id: contentId,
            version_number: nextNum,
            body,
            created_by: user.id,
          })
          .then(({ error }) => {
            if (error) setSyncError(`Save draft version failed: ${error.message}`)
          })
      }
    },
    [state.versions, isLiveSupabase, workspaceId, user?.id],
  )

  const addComment = useCallback((contentId: string, body: string, author = 'Binayak') => {
    if (!body.trim()) return
    setState((prev) => ({
      ...prev,
      comments: [...prev.comments, { id: makeId('cm'), contentId, author, body: body.trim(), createdAt: new Date().toISOString() }],
    }))
  }, [])

  const recordPublication = useCallback(
    (
      input: {
        contentId: string
        channelId: string
        status: 'Scheduled' | 'Published'
        date: string
        url: string
      },
      actor = 'Binayak',
    ) => {
      const now = new Date().toISOString()
      const isoDate = input.date ? `${input.date}T12:00:00.000Z` : now
      setState((prev) => {
        const existingPub = prev.publications.find(
          (p) => p.contentId === input.contentId && p.channelId === input.channelId,
        )
        const updatedPubs = existingPub
          ? prev.publications.map((p) =>
              p.id === existingPub.id
                ? {
                    ...p,
                    status: input.status,
                    scheduledAt: isoDate,
                    publishedAt: input.status === 'Published' ? isoDate : p.publishedAt,
                    url: input.url.trim(),
                  }
                : p,
            )
          : [
              {
                id: makeId('pub'),
                contentId: input.contentId,
                channelId: input.channelId,
                status: input.status,
                scheduledAt: isoDate,
                publishedAt: input.status === 'Published' ? isoDate : null,
                url: input.url.trim(),
                createdBy: actor,
              },
              ...prev.publications,
            ]
        return {
          ...prev,
          publications: updatedPubs,
          items: prev.items.map((i) =>
            i.id === input.contentId ? { ...i, status: input.status, dueDate: input.date || i.dueDate, updatedAt: now } : i,
          ),
        }
      })

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('content_items')
          .update({ status: input.status, due_date: input.date || null })
          .eq('id', input.contentId)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Publish status update failed: ${error.message}` : 'Publish status update failed: no rows modified (permission denied or item missing).',
              )
            }
          })
        void supabase
          .from('content_publications')
          .insert({
            workspace_id: workspaceId,
            content_id: input.contentId,
            channel_id: input.channelId,
            status: input.status,
            scheduled_at: isoDate,
            published_at: input.status === 'Published' ? isoDate : null,
            url: input.url.trim(),
            created_by: user.id,
          })
          .then(({ error }) => {
            if (error) setSyncError(`Record publication failed: ${error.message}`)
          })
      }
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const createDerivative = useCallback(
    (parentId: string, channelId: string, type: ContentType, actor = 'Binayak') => {
      const parent = state.items.find((i) => i.id === parentId)
      if (!parent) return null
      return createContent(
        {
          title: `${parent.title} — ${type}`,
          description: `Derivative ${type.toLowerCase()} repurposed from "${parent.title}".`,
          type,
          objective: parent.objective,
          status: 'Idea',
          priority: parent.priority,
          primaryChannelId: channelId,
          assignee: parent.assignee,
          dueDate: format(new Date(), 'yyyy-MM-dd'),
          tags: [...parent.tags],
          parentContentId: parent.id,
        },
        actor,
      )
    },
    [state.items, createContent],
  )

  const addResearchNote = useCallback(
    (input: { title: string; body: string; sourceUrl: string; tags: string[] }) => {
      setState((prev) => ({
        ...prev,
        researchNotes: [
          {
            id: makeId('rn'),
            title: input.title.trim(),
            body: input.body.trim(),
            sourceUrl: input.sourceUrl.trim(),
            tags: input.tags,
            createdAt: new Date().toISOString(),
            promotedContentId: null,
          },
          ...prev.researchNotes,
        ],
      }))
    },
    [],
  )

  const promoteNoteToContent = useCallback(
    (noteId: string, channelId: string) => {
      const note = state.researchNotes.find((n) => n.id === noteId)
      if (!note) return null
      const created = createContent({
        title: note.title,
        description: note.body,
        type: 'Video',
        objective: 'Education',
        status: 'Idea',
        priority: 'Normal',
        primaryChannelId: channelId,
        assignee: 'Binayak',
        dueDate: format(new Date(), 'yyyy-MM-dd'),
        tags: note.tags,
      })
      setState((prev) => ({
        ...prev,
        researchNotes: prev.researchNotes.map((n) =>
          n.id === noteId ? { ...n, promotedContentId: created.id } : n,
        ),
      }))
      return created
    },
    [state.researchNotes, createContent],
  )

  const createChannel = useCallback(
    (input: CreateChannelInput): Channel => {
      const tempCh: Channel = {
        id: makeId('ch'),
        name: input.name.trim(),
        platform: input.platform,
        url: input.url.trim(),
        brand: input.brand.trim() || 'GrowthLift Studio',
        status: 'active',
        createdAt: new Date().toISOString(),
      }
      setState((prev) => ({ ...prev, channels: [...prev.channels, tempCh] }))

      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('channels')
          .insert({
            workspace_id: workspaceId,
            name: tempCh.name,
            platform: tempCh.platform,
            channel_url: tempCh.url,
            brand: tempCh.brand,
            status: 'active',
          })
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSyncError(`Create channel failed: ${error.message}`)
              setState((prev) => ({
                ...prev,
                channels: prev.channels.filter((c) => c.id !== tempCh.id),
              }))
              return
            }
            if (data) {
              const saved = mapDbChannel(data as Record<string, unknown>)
              setState((prev) => ({
                ...prev,
                channels: prev.channels.map((c) => (c.id === tempCh.id ? saved : c)),
              }))
            }
          })
      }
      return tempCh
    },
    [isLiveSupabase, workspaceId],
  )

  const updateChannel = useCallback(
    (id: string, patch: Partial<Omit<Channel, 'id' | 'createdAt'>>) => {
      const previous = state.channels.find((ch) => ch.id === id)
      setState((prev) => ({
        ...prev,
        channels: prev.channels.map((ch) => (ch.id === id ? { ...ch, ...patch } : ch)),
      }))
      if (isLiveSupabase && workspaceId && patch.status) {
        void supabase
          .from('channels')
          .update({ status: patch.status })
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Update channel failed: ${error.message}` : 'Update channel failed: no rows modified (permission denied or channel missing).',
              )
              if (previous) {
                setState((prev) => ({
                  ...prev,
                  channels: prev.channels.map((ch) => (ch.id === id ? previous : ch)),
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.channels, isLiveSupabase, workspaceId],
  )

  const deleteChannel = useCallback(
    (id: string): { ok: boolean; reason?: string } => {
      const linkedCount = state.items.filter((i) => i.primaryChannelId === id).length
      if (linkedCount > 0) {
        return {
          ok: false,
          reason: `Cannot delete: ${linkedCount} content item${linkedCount === 1 ? ' is' : 's are'} linked to this channel.`,
        }
      }
      const previous = state.channels.find((ch) => ch.id === id)
      setState((prev) => ({
        ...prev,
        channels: prev.channels.filter((ch) => ch.id !== id),
      }))
      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('channels')
          .delete()
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Delete channel failed: ${error.message}` : 'Delete channel failed: no rows removed (permission denied or channel missing).',
              )
              if (previous) {
                setState((prev) => ({ ...prev, channels: [...prev.channels, previous] }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
      return { ok: true }
    },
    [state.items, state.channels, isLiveSupabase, workspaceId],
  )

  const resetDemoData = useCallback(() => {
    if (isLiveSupabase) return
    setState(createInitialContentStudioState())
  }, [isLiveSupabase])

  return {
    state,
    isLiveSupabase,
    syncError,
    createContent,
    updateContent,
    moveContentStatus,
    deleteContent,
    saveDraftVersion,
    addComment,
    recordPublication,
    createDerivative,
    addResearchNote,
    promoteNoteToContent,
    createChannel,
    updateChannel,
    deleteChannel,
    resetDemoData,
  }
}
