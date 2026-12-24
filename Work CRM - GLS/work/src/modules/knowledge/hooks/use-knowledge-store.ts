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
} from '@/modules/knowledge/types/knowledge-hub'

const STORAGE_KEY = 'work_gls_knowledge_v1'

function makeId() {
  return `kn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function loadLocalState(): KnowledgeStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as KnowledgeStoreState
      if (parsed && Array.isArray(parsed.notes)) return parsed
    }
  } catch {
    // Fallback
  }
  return createInitialKnowledgeState()
}

function mapDbNote(row: Record<string, unknown>): KnowledgeNote {
  return {
    id: String(row.id),
    title: String(row.title ?? 'Untitled Note'),
    body: String(row.body ?? ''),
    category: (row.category as NoteCategory) ?? 'SOP',
    visibility: (row.visibility as NoteVisibility) ?? 'Workspace',
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    linkedLabel: row.source_url ? String(row.source_url) : null,
    author: 'Binayak',
    lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  }
}

export function useKnowledgeStore() {
  const { user } = useAuth()
  const [state, setState] = useState<KnowledgeStoreState>(loadLocalState)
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

        const { data, error } = await supabase
          .from('notes')
          .select('*')
          .eq('workspace_id', wsId)
          .order('updated_at', { ascending: false })

        if (!active) return
        if (error) throw error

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
      body?: string
    }): KnowledgeNote => {
      const now = new Date().toISOString()
      const tempNote: KnowledgeNote = {
        id: makeId(),
        title: input.title.trim() || 'Untitled Note',
        body: input.body ?? '',
        category: input.category ?? 'SOP',
        visibility: input.visibility ?? 'Workspace',
        tags: [],
        linkedLabel: null,
        author: 'Binayak',
        lastVerifiedAt: null,
        createdAt: now,
        updatedAt: now,
      }
      setState((prev) => ({ notes: [tempNote, ...prev.notes] }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('notes')
          .insert({
            workspace_id: workspaceId,
            title: tempNote.title,
            body: tempNote.body,
            category: tempNote.category,
            visibility: tempNote.visibility,
            tags: tempNote.tags,
            created_by: user.id,
            updated_by: user.id,
          })
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSyncError(`Create note failed: ${error.message}`)
              setState((prev) => ({
                notes: prev.notes.filter((n) => n.id !== tempNote.id),
              }))
              return
            }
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
    [isLiveSupabase, workspaceId, user?.id],
  )

  const updateNote = useCallback(
    (id: string, patch: Partial<Omit<KnowledgeNote, 'id' | 'createdAt' | 'author'>>) => {
      const now = new Date().toISOString()
      const previousNote = state.notes.find((n) => n.id === id)
      setState((prev) => ({
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)),
      }))

      if (isLiveSupabase && workspaceId && user?.id) {
        const dbPatch: Record<string, unknown> = { updated_by: user.id }
        if (patch.title !== undefined) dbPatch.title = patch.title
        if (patch.body !== undefined) dbPatch.body = patch.body
        if (patch.category !== undefined) dbPatch.category = patch.category
        if (patch.visibility !== undefined) dbPatch.visibility = patch.visibility
        if (patch.tags !== undefined) dbPatch.tags = patch.tags
        if (patch.lastVerifiedAt !== undefined) dbPatch.last_verified_at = patch.lastVerifiedAt

        void supabase
          .from('notes')
          .update(dbPatch)
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Save note failed: ${error.message}` : 'Save note failed: no rows modified (permission denied or note missing).',
              )
              if (previousNote) {
                setState((prev) => ({
                  notes: prev.notes.map((n) => (n.id === id ? previousNote : n)),
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.notes, isLiveSupabase, workspaceId, user?.id],
  )

  const verifyNote = useCallback(
    (id: string) => {
      updateNote(id, { lastVerifiedAt: new Date().toISOString() })
    },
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
                error ? `Delete note failed: ${error.message}` : 'Delete note failed: no rows removed (permission denied or note missing).',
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
    createNote,
    updateNote,
    verifyNote,
    deleteNote,
    resetDemoData,
  }
}
