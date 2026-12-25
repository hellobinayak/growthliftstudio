import * as React from 'react'
import { format, parseISO } from 'date-fns'
import {
  Archive,
  Bold,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Code,
  FilePlus2,
  Folder,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pin,
  Plus,
  Quote,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Star,
  Table,
  Trash2,
  Undo2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { UndoToastStack, type UndoToastItem } from '@/components/ui/undo-toast'
import { useKnowledgeStore } from '@/modules/knowledge/hooks/use-knowledge-store'
import {
  CATEGORY_BADGE,
  NOTE_CATEGORIES,
  NOTE_FOLDERS,
  NOTE_TEMPLATES,
  type NoteCategory,
  type NoteTemplate,
  type NoteVisibility,
} from '@/modules/knowledge/types/knowledge-hub'

type ViewFilter = 'all' | 'pinned' | 'favorites' | 'archive' | 'trash'

export const KnowledgeHubPage = () => {
  const {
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
  } = useKnowledgeStore()

  const [selectedId, setSelectedId] = React.useState<string | null>(
    () => state.notes.find((n) => !n.deletedAt)?.id ?? null,
  )
  const [view, setView] = React.useState<ViewFilter>('all')
  const [folderFilter, setFolderFilter] = React.useState<string>('all')
  const [categoryFilter, setCategoryFilter] = React.useState<'all' | NoteCategory>('all')
  const [search, setSearch] = React.useState('')
  const [showTemplates, setShowTemplates] = React.useState(false)
  const [showQuickCapture, setShowQuickCapture] = React.useState(false)
  const [quickText, setQuickText] = React.useState('')
  const [newTag, setNewTag] = React.useState('')
  const [toasts, setToasts] = React.useState<UndoToastItem[]>([])
  const [undoStack, setUndoStack] = React.useState<string[]>([])
  const [redoStack, setRedoStack] = React.useState<string[]>([])
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null)

  const pushToast = React.useCallback((toast: Omit<UndoToastItem, 'id'>) => {
    const id = `kt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
    setToasts((prev) => [...prev, { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 6000)
  }, [])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return state.notes
      .filter((n) => {
        if (view === 'trash') return Boolean(n.deletedAt)
        if (n.deletedAt) return false
        if (view === 'archive') return Boolean(n.archivedAt)
        if (n.archivedAt) return false
        if (view === 'pinned' && !n.isPinned) return false
        if (view === 'favorites' && !n.isFavorite) return false
        if (folderFilter !== 'all' && n.folder !== folderFilter) return false
        if (categoryFilter !== 'all' && n.category !== categoryFilter) return false
        if (q) {
          const hay = `${n.title} ${n.body} ${n.folder} ${n.tags.join(' ')}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
  }, [state.notes, view, folderFilter, categoryFilter, search])

  const selected = state.notes.find((n) => n.id === selectedId) ?? filtered[0] ?? null

  // Compute backlinks: other notes containing [[Selected Title]]
  const backlinks = React.useMemo(() => {
    if (!selected?.title) return []
    const needle = `[[${selected.title.toLowerCase()}]]`
    return state.notes.filter(
      (n) => !n.deletedAt && n.id !== selected.id && n.body.toLowerCase().includes(needle),
    )
  }, [state.notes, selected])

  const handleSaveNote = React.useCallback(() => {
    if (!selected) return
    updateNote(selected.id, {
      title: selected.title,
      body: selected.body,
      category: selected.category,
      visibility: selected.visibility,
      folder: selected.folder,
      tags: selected.tags,
      sopOwner: selected.sopOwner,
      reviewDate: selected.reviewDate,
    })
    pushToast({ message: 'Note saved', tone: 'success' })
  }, [selected, updateNote, pushToast])

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSaveNote()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSaveNote])

  const applyBodyChange = (nextBody: string) => {
    if (!selected) return
    setUndoStack((s) => [...s.slice(-24), selected.body])
    setRedoStack([])
    updateNote(selected.id, { body: nextBody })
  }

  const wrapSelection = (before: string, after = '', fallback = 'text') => {
    if (!selected || !textareaRef.current) return
    const el = textareaRef.current
    const start = el.selectionStart
    const end = el.selectionEnd
    const picked = selected.body.slice(start, end) || fallback
    const next = selected.body.slice(0, start) + before + picked + after + selected.body.slice(end)
    applyBodyChange(next)
    window.requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + picked.length)
    })
  }

  const handleUndo = () => {
    if (!selected || undoStack.length === 0) return
    const prev = undoStack[undoStack.length - 1]
    setUndoStack((s) => s.slice(0, -1))
    setRedoStack((r) => [...r, selected.body])
    updateNote(selected.id, { body: prev })
  }

  const handleRedo = () => {
    if (!selected || redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setRedoStack((r) => r.slice(0, -1))
    setUndoStack((s) => [...s, selected.body])
    updateNote(selected.id, { body: next })
  }

  const handleCreateFromTemplate = (tpl: NoteTemplate) => {
    const created = createNote({
      title: tpl.name,
      category: tpl.category,
      folder: tpl.folder,
      body: tpl.body,
    })
    setView('all')
    setFolderFilter('all')
    setSelectedId(created.id)
    setShowTemplates(false)
  }

  const handleTaskFromSelection = async () => {
    if (!selected || !textareaRef.current) return
    const el = textareaRef.current
    const picked = selected.body.slice(el.selectionStart, el.selectionEnd).trim()
    if (!picked) {
      pushToast({ message: 'Highlight text in the note first to turn it into a task.' })
      return
    }
    const res = await createTaskFromSelection(selected.id, picked)
    if (res.ok) {
      pushToast({ message: `Created task: "${picked.slice(0, 42)}"`, tone: 'success' })
    } else {
      pushToast({ message: res.error || 'Could not create task.' })
    }
  }

  const handleSoftDelete = (id: string) => {
    const note = state.notes.find((n) => n.id === id)
    softDeleteNote(id)
    if (selectedId === id) setSelectedId(null)
    pushToast({
      message: `Moved "${note?.title ?? 'note'}" to Trash`,
      onUndo: () => restoreNote(id),
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      {/* Top Bar */}
      <header className="mx-4 mt-4 glass-surface flex flex-wrap items-center justify-between gap-3 rounded-[26px] px-5 py-3.5 md:mx-6">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-[18px] font-bold tracking-tight text-brand-navy">
            Knowledge Hub
          </h1>
          <span className="hidden h-3.5 w-px bg-zinc-200 sm:block" aria-hidden="true" />
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
              saveStatus === 'saving'
                ? 'bg-amber-50 text-amber-800 ring-amber-200/80'
                : saveStatus === 'failed'
                  ? 'bg-rose-50 text-rose-700 ring-rose-200/80'
                  : 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
            )}
          >
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'failed'
                ? 'Failed · local draft kept'
                : isLiveSupabase
                  ? 'Saved · Supabase'
                  : 'Saved locally'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const daily = openOrCreateDailyNote()
              setView('all')
              setFolderFilter('all')
              setSelectedId(daily.id)
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-brand-navy hover:bg-zinc-50"
          >
            <CalendarDays className="h-3.5 w-3.5 text-brand-cyan-ink" />
            Daily Note
          </button>
          <button
            type="button"
            onClick={() => setShowQuickCapture(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-brand-navy hover:bg-zinc-50"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Quick Capture
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white px-3 py-1.5 text-[11px] font-semibold text-brand-navy hover:bg-zinc-50"
            >
              Templates
            </button>
            {showTemplates && (
              <div className="absolute right-0 z-30 mt-1.5 w-60 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl">
                {NOTE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleCreateFromTemplate(tpl)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[12px] font-medium text-brand-navy hover:bg-zinc-50"
                  >
                    <span>{tpl.name}</span>
                    <span className="text-[10px] text-zinc-400">{tpl.folder}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              const created = createNote({
                title: 'Untitled Document',
                category: categoryFilter === 'all' ? 'SOP' : categoryFilter,
                folder: folderFilter === 'all' ? 'Inbox' : folderFilter,
              })
              setView('all')
              setSelectedId(created.id)
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-navy px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            New Note
          </button>
        </div>
      </header>

      {syncError && (
        <div className="mx-4 mt-3 rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80 md:mx-6">
          {syncError}
        </div>
      )}

      {isLiveSupabase && !hasPhase2Columns && (
        <div className="mx-4 mt-3 rounded-2xl bg-amber-50/90 px-4 py-2.5 text-[12px] font-medium text-amber-900 ring-1 ring-amber-200/80 md:mx-6">
          Run <code className="font-mono">supabase/migrations/20261225000002_phase2_knowledge.sql</code> on Supabase to persist folders, pins, favorites, daily notes, archive, Trash, and SOP review dates.
        </div>
      )}

      {/* Split Workspace */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12">
        {/* Left Navigation & Note List */}
        <aside className="flex flex-col gap-3 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Full-text search titles, body, tags..."
              className="w-full glass-surface rounded-full py-2 pr-3 pl-9 text-[12px] text-brand-navy focus:outline-none"
            />
          </div>

          {/* Views strip */}
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pinned', label: 'Pinned' },
                { id: 'favorites', label: 'Favorites' },
                { id: 'archive', label: 'Archive' },
                { id: 'trash', label: 'Trash' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
                  view === v.id
                    ? 'bg-brand-navy text-white'
                    : 'bg-white/75 text-zinc-600 ring-1 ring-zinc-200/70 hover:text-brand-navy',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* Folder & Category filter */}
          <div className="grid grid-cols-2 gap-2">
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="rounded-xl border border-zinc-200/80 bg-white px-2.5 py-1.5 text-[11px] font-medium text-brand-navy"
            >
              <option value="all">All folders</option>
              {NOTE_FOLDERS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | NoteCategory)}
              className="rounded-xl border border-zinc-200/80 bg-white px-2.5 py-1.5 text-[11px] font-medium text-brand-navy"
            >
              <option value="all">All categories</option>
              {NOTE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Notes list */}
          <div className="glass-surface max-h-[620px] divide-y divide-zinc-200/60 overflow-y-auto rounded-[24px]">
            {filtered.length === 0 ? (
              <p className="p-6 text-center text-[12px] text-zinc-500">
                No notes in this view.
              </p>
            ) : (
              filtered.map((note) => {
                const active = selected?.id === note.id
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className={cn(
                      'flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors',
                      active ? 'bg-cyan-50/75' : 'hover:bg-white/70',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-navy">
                        {note.isPinned && <Pin className="h-3 w-3 text-brand-cyan-ink" />}
                        {note.isFavorite && <Star className="h-3 w-3 fill-amber-400 text-amber-400" />}
                        <span className="truncate">{note.title}</span>
                      </span>
                      <span
                        className={cn(
                          'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium',
                          CATEGORY_BADGE[note.category],
                        )}
                      >
                        {note.category}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Folder className="h-2.5 w-2.5" />
                        {note.folder}
                      </span>
                      <span className="tabular-nums">
                        {format(parseISO(note.updatedAt), 'MMM d')}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Right Rich Editor */}
        <main className="lg:col-span-8">
          {selected ? (
            <div className="glass-surface flex h-full min-h-[600px] flex-col rounded-[24px]">
              {/* Metadata & action bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 px-5 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={selected.category}
                    onChange={(e) => updateNote(selected.id, { category: e.target.value as NoteCategory })}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-brand-navy"
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={selected.folder}
                    onChange={(e) => updateNote(selected.id, { folder: e.target.value })}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-700"
                  >
                    {NOTE_FOLDERS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <select
                    value={selected.visibility}
                    onChange={(e) => updateNote(selected.id, { visibility: e.target.value as NoteVisibility })}
                    className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-700"
                  >
                    <option value="Workspace">Workspace</option>
                    <option value="Admins">Admins only</option>
                    <option value="Private">Private</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    title="Pin note"
                    onClick={() => updateNote(selected.id, { isPinned: !selected.isPinned })}
                    className={cn(
                      'rounded-full p-1.5 ring-1',
                      selected.isPinned
                        ? 'bg-cyan-50 text-brand-cyan-ink ring-cyan-200'
                        : 'bg-white text-zinc-400 ring-zinc-200 hover:text-brand-navy',
                    )}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Favorite note"
                    onClick={() => updateNote(selected.id, { isFavorite: !selected.isFavorite })}
                    className={cn(
                      'rounded-full p-1.5 ring-1',
                      selected.isFavorite
                        ? 'bg-amber-50 text-amber-500 ring-amber-200'
                        : 'bg-white text-zinc-400 ring-zinc-200 hover:text-brand-navy',
                    )}
                  >
                    <Star className={cn('h-3.5 w-3.5', selected.isFavorite && 'fill-amber-400')} />
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="inline-flex items-center gap-1 rounded-full bg-brand-navy px-3 py-1 text-[11px] font-semibold text-white hover:bg-brand-navy/90"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => verifyNote(selected.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verify
                  </button>
                  {selected.deletedAt ? (
                    <>
                      <button
                        type="button"
                        onClick={() => restoreNote(selected.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Permanently delete "${selected.title}"?`)) {
                            deleteNote(selected.id)
                            setSelectedId(null)
                          }
                        }}
                        className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        Delete Forever
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        title={selected.archivedAt ? 'Unarchive' : 'Archive'}
                        onClick={() =>
                          updateNote(selected.id, {
                            archivedAt: selected.archivedAt ? null : new Date().toISOString(),
                          })
                        }
                        className="rounded-full bg-white p-1.5 text-zinc-500 ring-1 ring-zinc-200 hover:text-brand-navy"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSoftDelete(selected.id)}
                        aria-label="Move note to trash"
                        className="rounded-full bg-white p-1.5 text-zinc-500 ring-1 ring-zinc-200 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200/70 bg-white/50 px-5 py-2">
                {[
                  { icon: Heading2, label: 'Heading', fn: () => wrapSelection('## ', '', 'Heading') },
                  { icon: Bold, label: 'Bold', fn: () => wrapSelection('**', '**') },
                  { icon: Italic, label: 'Italic', fn: () => wrapSelection('*', '*') },
                  { icon: List, label: 'Bullet list', fn: () => wrapSelection('- ', '', 'List item') },
                  { icon: ListOrdered, label: 'Numbered list', fn: () => wrapSelection('1. ', '', 'Step') },
                  { icon: CheckSquare, label: 'Checklist', fn: () => wrapSelection('- [ ] ', '', 'Task') },
                  { icon: Quote, label: 'Quote', fn: () => wrapSelection('> ', '', 'Quote') },
                  { icon: Code, label: 'Code block', fn: () => wrapSelection('```\n', '\n```', 'code') },
                  { icon: Link2, label: 'Internal Link', fn: () => wrapSelection('[[', ']]', 'Note Title') },
                  { icon: Table, label: 'Table', fn: () => wrapSelection('\n| Col 1 | Col 2 |\n| --- | --- |\n| ', ' | Value |\n', 'Value') },
                  { icon: ImageIcon, label: 'Image', fn: () => wrapSelection('![alt](', ')', 'https://') },
                ].map((tool) => {
                  const Icon = tool.icon
                  return (
                    <button
                      key={tool.label}
                      type="button"
                      title={tool.label}
                      onClick={tool.fn}
                      className="rounded-lg p-1.5 text-zinc-600 hover:bg-white hover:text-brand-navy"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  )
                })}
                <span className="mx-1 h-4 w-px bg-zinc-200" />
                <button
                  type="button"
                  title="Undo"
                  disabled={undoStack.length === 0}
                  onClick={handleUndo}
                  className="rounded-lg p-1.5 text-zinc-600 hover:bg-white disabled:opacity-35"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Redo"
                  disabled={redoStack.length === 0}
                  onClick={handleRedo}
                  className="rounded-lg p-1.5 text-zinc-600 hover:bg-white disabled:opacity-35"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleTaskFromSelection()}
                  className="ml-auto inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-semibold text-brand-cyan-ink ring-1 ring-cyan-200/70 hover:bg-cyan-100"
                >
                  <CheckSquare className="h-3 w-3" />
                  Selection → Task
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-5">
                <input
                  type="text"
                  value={selected.title}
                  onChange={(e) => updateNote(selected.id, { title: e.target.value })}
                  className="w-full bg-transparent font-display text-[22px] font-bold tracking-tight text-brand-navy focus:outline-none"
                />

                {selected.category === 'SOP' && (
                  <div className="flex flex-wrap items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2 text-[11px] ring-1 ring-zinc-200/60">
                    <label className="flex items-center gap-1.5 text-zinc-600">
                      SOP Owner:
                      <input
                        value={selected.sopOwner ?? ''}
                        onChange={(e) => updateNote(selected.id, { sopOwner: e.target.value })}
                        placeholder="Owner name"
                        className="rounded-lg border border-zinc-200 bg-white px-2 py-0.5 text-[11px] text-brand-navy"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-zinc-600">
                      Review Date:
                      <input
                        type="date"
                        value={selected.reviewDate ?? ''}
                        onChange={(e) => updateNote(selected.id, { reviewDate: e.target.value })}
                        className="rounded-lg border border-zinc-200 bg-white px-2 py-0.5 text-[11px] text-brand-navy"
                      />
                    </label>
                  </div>
                )}

                <textarea
                  ref={textareaRef}
                  value={selected.body}
                  onChange={(e) => applyBodyChange(e.target.value)}
                  placeholder="Write SOP steps, notes, or use [[Note Title]] for backlinks (Markdown supported)..."
                  className="min-h-[340px] flex-1 resize-none rounded-2xl border border-zinc-200/80 bg-white/90 p-4 font-mono text-[12.5px] leading-relaxed text-zinc-800 focus:border-brand-cyan/60 focus:outline-none"
                />

                {backlinks.length > 0 && (
                  <div className="rounded-xl bg-cyan-50/60 p-3 text-[11px] ring-1 ring-cyan-200/60">
                    <p className="mb-1.5 font-semibold text-brand-cyan-ink">
                      Backlinks ({backlinks.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {backlinks.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedId(b.id)}
                          className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-brand-navy ring-1 ring-zinc-200 hover:text-brand-cyan-ink"
                        >
                          {b.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags & updated timestamp */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selected.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-700"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() =>
                            updateNote(selected.id, { tags: selected.tags.filter((t) => t !== tag) })
                          }
                          className="text-zinc-400 hover:text-rose-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newTag.trim()) {
                          e.preventDefault()
                          updateNote(selected.id, {
                            tags: Array.from(new Set([...selected.tags, newTag.trim()])),
                          })
                          setNewTag('')
                        }
                      }}
                      placeholder="+ tag (Enter)"
                      className="w-24 rounded-full border border-dashed border-zinc-300 bg-white px-2 py-0.5 text-[10px]"
                    />
                  </div>
                  <span className="tabular-nums">
                    Updated {format(parseISO(selected.updatedAt), 'MMM d, yyyy HH:mm')}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-surface flex h-full min-h-[360px] items-center justify-center rounded-[24px] p-8 text-[13px] text-zinc-500">
              Select a note, open Daily Note, or create one from a template.
            </div>
          )}
        </main>
      </div>

      {/* Quick Capture Modal */}
      {showQuickCapture && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Quick capture"
          onClick={() => setShowQuickCapture(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-surface w-full max-w-md space-y-3 rounded-[28px] bg-white/95 p-6 shadow-2xl"
          >
            <h2 className="font-display text-[17px] font-bold text-brand-navy">Quick Capture</h2>
            <p className="text-[11px] text-zinc-500">Saved straight to Inbox — no folder required.</p>
            <textarea
              autoFocus
              rows={5}
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder="Jot down an idea, call note, or snippet..."
              className="w-full rounded-2xl border border-zinc-200 bg-white p-3 text-[13px] focus:border-brand-cyan focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickCapture(false)}
                className="rounded-full px-4 py-2 text-[12px] font-semibold text-zinc-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!quickText.trim()) return
                  const firstLine = quickText.trim().split('\n')[0].slice(0, 60)
                  const created = createNote({
                    title: firstLine,
                    body: quickText.trim(),
                    folder: 'Inbox',
                    category: 'Research',
                  })
                  setQuickText('')
                  setShowQuickCapture(false)
                  setSelectedId(created.id)
                }}
                className="rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white"
              >
                Save to Inbox
              </button>
            </div>
          </div>
        </div>
      )}

      <UndoToastStack
        items={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
