import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { useAuth } from '@/app/auth'
import { createInitialKnowledgeState } from '@/data/knowledge-sample-data'
import type {
  KnowledgeNote,
  KnowledgeStoreState,
  NoteCategory,
  NoteVisibility,
  SaveStatus,
} from '@/modules/knowledge/types/knowledge-hub'

const STORAGE_KEY = 'work_gls_knowledge_v2'

function makeId() {
  return `kn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function hydrateNote(partial: Partial<KnowledgeNote> & Pick<KnowledgeNote, 'id' | 'title'>): KnowledgeNote {
  const now = new Date().toISOString()
  return {
    id: partial.id,
    title: partial.title,
    body: partial.body ?? '',
    category: partial.category ?? 'SOP',
    visibility: partial.visibility ?? 'Workspace',
    folder: partial.folder ?? 'Inbox',
    tags: Array.isArray(partial.tags) ? partial.tags : [],
    linkedLabel: partial.linkedLabel ?? null,
    author: partial.author ?? 'Binayak',
    sopOwner: partial.sopOwner ?? null,
    reviewDate: partial.reviewDate ?? null,
    isPinned: Boolean(partial.isPinned),
    isFavorite: Boolean(partial.isFavorite),
    isDaily: Boolean(partial.isDaily),
    dailyDate: partial.dailyDate ?? null,
    archivedAt: partial.archivedAt ?? null,
    deletedAt: partial.deletedAt ?? null,
    lastVerifiedAt: partial.lastVerifiedAt ?? null,
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  }
}

function loadLocalState(): KnowledgeStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as KnowledgeStoreState
      if (parsed && Array.isArray(parsed.notes)) {
        return { notes: parsed.notes.map((n) => hydrateNote(n)) }
      }
    }
  } catch {
    // Fallback
  }
  return createInitialKnowledgeState()
}

function mapDbNote(row: Record<string, unknown>): KnowledgeNote {
  return hydrateNote({
    id: String(row.id),
    title: String(row.title ?? 'Untitled Note'),
    body: String(row.body ?? ''),
    category: (row.category as NoteCategory) ?? 'SOP',
    visibility: (row.visibility as NoteVisibility) ?? 'Workspace',
    folder: String(row.folder ?? 'Inbox'),
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    linkedLabel: row.source_url ? String(row.source_url) : null,
    author: 'Binayak',
    sopOwner: row.sop_owner ? String(row.sop_owner) : null,
    reviewDate: row.review_date ? String(row.review_date).slice(0, 10) : null,
    isPinned: Boolean(row.is_pinned),
    isFavorite: Boolean(row.is_favorite),
    isDaily: Boolean(row.is_daily),
    dailyDate: row.daily_date ? String(row.daily_date).slice(0, 10) : null,
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  })
}

export function useKnowledgeStore() {
  const { user } = useAuth()
  const [state, setState] = useState<KnowledgeStoreState>(loadLocalState)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [isLiveSupabase, setIsLiveSupabase] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [hasPhase2Columns, setHasPhase2Columns] = useState(true)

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

        const { data, error } = await supabase
          .from('notes')
          .select('*')
          .eq('workspace_id', wsId)
          .order('updated_at', { ascending: false })

        if (!active) return
        if (error) throw error

        const sample = (data ?? [])[0] as Record<string, unknown> | undefined
        setHasPhase2Columns(!sample || 'folder' in sample)

        setWorkspaceId(wsId)
        setIsLiveSupabase(true)
        setSyncError(null)
        setState({
          notes: (data ?? []).map((r) => mapDbNote(r as Record<string, unknown>)),
        })
      } catch (err) {
        if (!active) return
        setSyncError(err instanceof Error ? err.message : 'Failed to load notes from Supabase.')
      }
    })()

    return () => {
      active = false
    }
  }, [user?.id])

  const createNote = useCallback(
    (input: {
      title: string
      category?: NoteCategory
      visibility?: NoteVisibility
      folder?: string
      body?: string
      isDaily?: boolean
      dailyDate?: string | null
    }): KnowledgeNote => {
      const now = new Date().toISOString()
      const tempNote = hydrateNote({
        id: makeId(),
        title: input.title.trim() || 'Untitled Note',
        body: input.body ?? '',
        category: input.category ?? 'SOP',
        visibility: input.visibility ?? 'Workspace',
        folder: input.folder ?? 'Inbox',
        isDaily: Boolean(input.isDaily),
        dailyDate: input.dailyDate ?? null,
        author: 'Binayak',
        createdAt: now,
        updatedAt: now,
      })
      setState((prev) => ({ notes: [tempNote, ...prev.notes] }))

      if (isLiveSupabase && workspaceId && user?.id) {
        setSaveStatus('saving')
        const payload: Record<string, unknown> = {
          workspace_id: workspaceId,
          title: tempNote.title,
          body: tempNote.body,
          category: tempNote.category,
          visibility: tempNote.visibility,
          tags: tempNote.tags,
          created_by: user.id,
          updated_by: user.id,
        }
        if (hasPhase2Columns) {
          Object.assign(payload, {
            folder: tempNote.folder,
            is_daily: tempNote.isDaily,
            daily_date: tempNote.dailyDate,
          })
        }

        void supabase
          .from('notes')
          .insert(payload)
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSaveStatus('failed')
              setSyncError(`Create note failed: ${error.message}`)
              setState((prev) => ({
                notes: prev.notes.filter((n) => n.id !== tempNote.id),
              }))
              return
            }
            setSaveStatus('saved')
            if (data) {
              const saved = mapDbNote(data as Record<string, unknown>)
              setState((prev) => ({
                notes: prev.notes.map((n) => (n.id === tempNote.id ? saved : n)),
              }))
            }
          })
      }

      return tempNote
    },
    [isLiveSupabase, workspaceId, user?.id, hasPhase2Columns],
  )

  const openOrCreateDailyNote = useCallback((): KnowledgeNote => {
    const dt = new Date()
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    const existing = state.notes.find(
      (n) => !n.deletedAt && (n.dailyDate === key || n.title === `Daily Note — ${key}`),
    )
    if (existing) return existing
    return createNote({
      title: `Daily Note — ${key}`,
      category: 'Meeting Note',
      folder: 'Daily',
      isDaily: true,
      dailyDate: key,
      body: `## Top 3 Priorities\n- [ ] \n- [ ] \n- [ ] \n\n## Calls & Notes\n- \n\n## End of Day Review\n- \n`,
    })
  }, [state.notes, createNote])

  const updateNote = useCallback(
    (id: string, patch: Partial<Omit<KnowledgeNote, 'id' | 'createdAt' | 'author'>>) => {
      const now = new Date().toISOString()
      const previousNote = state.notes.find((n) => n.id === id)
      setState((prev) => ({
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)),
      }))

      // Always mirror a local draft for offline safety
      try {
        window.localStorage.setItem(`work_note_draft_${id}`, JSON.stringify({ patch, savedAt: now }))
      } catch {
        // Ignore
      }

      if (isLiveSupabase && workspaceId && user?.id) {
        const dbPatch: Record<string, unknown> = { updated_by: user.id }
        if (patch.title !== undefined) dbPatch.title = patch.title
        if (patch.body !== undefined) dbPatch.body = patch.body
        if (patch.category !== undefined) dbPatch.category = patch.category
        if (patch.visibility !== undefined) dbPatch.visibility = patch.visibility
        if (patch.tags !== undefined) dbPatch.tags = patch.tags
        if (patch.lastVerifiedAt !== undefined) dbPatch.last_verified_at = patch.lastVerifiedAt

        if (hasPhase2Columns) {
          if (patch.folder !== undefined) dbPatch.folder = patch.folder
          if (patch.sopOwner !== undefined) dbPatch.sop_owner = patch.sopOwner
          if (patch.reviewDate !== undefined) dbPatch.review_date = patch.reviewDate || null
          if (patch.isPinned !== undefined) dbPatch.is_pinned = patch.isPinned
          if (patch.isFavorite !== undefined) dbPatch.is_favorite = patch.isFavorite
          if (patch.archivedAt !== undefined) dbPatch.archived_at = patch.archivedAt
          if (patch.deletedAt !== undefined) dbPatch.deleted_at = patch.deletedAt
        }

        setSaveStatus('saving')
        void supabase
          .from('notes')
          .update(dbPatch)
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSaveStatus('failed')
              setSyncError(
                error
                  ? `Save note failed: ${error.message}`
                  : 'Save note failed: no rows modified (permission denied or note missing).',
              )
              if (previousNote && patch.deletedAt !== undefined) {
                setState((prev) => ({
                  notes: prev.notes.map((n) => (n.id === id ? previousNote : n)),
                }))
              }
            } else {
              setSaveStatus('saved')
              setSyncError(null)
              try {
                window.localStorage.removeItem(`work_note_draft_${id}`)
              } catch {
                // Ignore
              }
            }
          })
      }
    },
    [state.notes, isLiveSupabase, workspaceId, user?.id, hasPhase2Columns],
  )

  const createTaskFromSelection = useCallback(
    async (noteId: string, selectedText: string): Promise<{ ok: boolean; error?: string }> => {
      const title = selectedText.trim().slice(0, 140)
      if (!title) return { ok: false, error: 'Select some text in the note first.' }
      if (!isLiveSupabase || !workspaceId || !user?.id) {
        return { ok: true }
      }
      const todayKey = new Date().toISOString().slice(0, 10)
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          workspace_id: workspaceId,
          title,
          description: `Created from Knowledge Hub note`,
          status: 'todo',
          priority: 'Normal',
          assigned_to: user.id,
          created_by: user.id,
          due_date: todayKey,
          source: 'note_selection',
        })
        .select('id')
        .single()

      if (error) return { ok: false, error: error.message }
      if (data?.id) {
        await supabase.from('task_links').insert({
          workspace_id: workspaceId,
          task_id: data.id,
          entity_type: 'note',
          entity_id: noteId,
        })
      }
      return { ok: true }
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const verifyNote = useCallback(
    (id: string) => updateNote(id, { lastVerifiedAt: new Date().toISOString() }),
    [updateNote],
  )

  const softDeleteNote = useCallback(
    (id: string) => updateNote(id, { deletedAt: new Date().toISOString() }),
    [updateNote],
  )

  const restoreNote = useCallback(
    (id: string) => updateNote(id, { deletedAt: null, archivedAt: null }),
    [updateNote],
  )

  const deleteNote = useCallback(
    (id: string) => {
      const previousNote = state.notes.find((n) => n.id === id)
      setState((prev) => ({ notes: prev.notes.filter((n) => n.id !== id) }))
      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('notes')
          .delete()
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error
                  ? `Delete note failed: ${error.message}`
                  : 'Delete note failed: no rows removed.',
              )
              if (previousNote) {
                setState((prev) => ({ notes: [previousNote, ...prev.notes] }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.notes, isLiveSupabase, workspaceId],
  )

  const resetDemoData = useCallback(() => {
    if (isLiveSupabase) return
    setState(createInitialKnowledgeState())
  }, [isLiveSupabase])

  return {
    state,
    isLiveSupabase,
    syncError,
    saveStatus,
    hasPhase2Columns,
    createNote,
    openOrCreateDailyNote,
    updateNote,
    createTaskFromSelection,
    verifyNote,
    softDeleteNote,
    restoreNote,
    deleteNote,
    resetDemoData,
  }
}
