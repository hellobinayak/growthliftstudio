import * as React from 'react'
import { format, parseISO } from 'date-fns'
import {
  CheckCircle2,
  Link2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useKnowledgeStore } from '@/modules/knowledge/hooks/use-knowledge-store'
import {
  CATEGORY_BADGE,
  NOTE_CATEGORIES,
  type NoteCategory,
  type NoteVisibility,
} from '@/modules/knowledge/types/knowledge-hub'

export const KnowledgeHubPage = () => {
  const { state, isLiveSupabase, syncError, createNote, updateNote, verifyNote, deleteNote, resetDemoData } =
    useKnowledgeStore()

  const [selectedId, setSelectedId] = React.useState<string | null>(
    () => state.notes[0]?.id ?? null,
  )
  const [search, setSearch] = React.useState('')
  const [categoryFilter, setCategoryFilter] = React.useState<'all' | NoteCategory>('all')
  const [savedFeedback, setSavedFeedback] = React.useState(false)

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return state.notes.filter((n) => {
      if (categoryFilter !== 'all' && n.category !== categoryFilter) return false
      if (q) {
        const hay = `${n.title} ${n.body} ${n.tags.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [state.notes, search, categoryFilter])

  const selected = state.notes.find((n) => n.id === selectedId) ?? filtered[0] ?? null

  const handleSaveNote = React.useCallback(() => {
    if (!selected) return
    updateNote(selected.id, {
      title: selected.title,
      body: selected.body,
      category: selected.category,
      visibility: selected.visibility,
      tags: selected.tags,
    })
    setSavedFeedback(true)
    window.setTimeout(() => setSavedFeedback(false), 1800)
  }, [selected, updateNote])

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

  const handleNewNote = () => {
    const created = createNote({
      title: 'Untitled Document',
      category: categoryFilter === 'all' ? 'SOP' : categoryFilter,
    })
    setSelectedId(created.id)
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      {/* Sticky Top Bar */}
      <header className="mx-4 mt-4 glass-surface flex flex-wrap items-center justify-between gap-3 rounded-[26px] px-5 py-3.5 md:mx-6">
        <div className="flex items-center gap-3">
          <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
            Knowledge Hub
          </h1>
          <span className="hidden h-3.5 w-px bg-white/[0.1] sm:block" aria-hidden="true" />
          <span className="hidden text-[12px] text-[#64748B] sm:inline">SOPs, Research & Notes</span>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1',
              isLiveSupabase
                ? 'bg-emerald-50 text-emerald-700 ring-emerald-200/80'
                : 'bg-zinc-100 text-zinc-600 ring-zinc-200/80',
            )}
          >
            {isLiveSupabase ? 'Live · Supabase' : 'Local demo data'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isLiveSupabase && (
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex h-[30px] items-center gap-1.5 glass-surface rounded-[24px] px-2.5 text-[11px] font-medium text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleNewNote}
            className="inline-flex h-[30px] items-center gap-1.5 rounded-md bg-brand-navy px-3.5 text-[11px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
            New Note
          </button>
        </div>
      </header>

      {syncError && (
        <div className="mx-4 mt-3 rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80 md:mx-6">
          Supabase sync error: {syncError}
        </div>
      )}

      {/* Split Pane */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12">
        {/* Left List Pane */}
        <aside className="flex flex-col gap-3 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, SOPs, tags..."
              className="w-full glass-surface rounded-[24px] py-2 pl-8 pr-3 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={cn(
                'rounded border px-2 py-0.5 text-[11px] font-medium transition-colors',
                categoryFilter === 'all'
                  ? 'border-[#67E8F9] bg-[#ECFEFF] text-[#0E7490]'
                  : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A]',
              )}
            >
              All ({state.notes.length})
            </button>
            {NOTE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'rounded border px-2 py-0.5 text-[11px] font-medium transition-colors',
                  categoryFilter === cat
                    ? 'border-[#67E8F9] bg-[#ECFEFF] text-[#0E7490]'
                    : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#475569] hover:text-[#0F172A]',
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#E5E7EB] overflow-hidden glass-surface rounded-[24px]">
            {filtered.length === 0 ? (
              <p className="p-6 text-center text-[12px] text-[#64748B]">
                No matching documents.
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
                      'flex w-full flex-col gap-1.5 px-3.5 py-3 text-left transition-colors',
                      active ? 'bg-[#ECFEFF]' : 'hover:bg-[#F8FAFC]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-medium text-[#0F172A]">{note.title}</span>
                      <span
                        className={cn(
                          'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium',
                          CATEGORY_BADGE[note.category],
                        )}
                      >
                        {note.category}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>{note.author}</span>
                      <span className="tabular-nums">
                        {note.lastVerifiedAt
                          ? `Verified ${format(parseISO(note.lastVerifiedAt), 'MMM d')}`
                          : 'Unverified'}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Right Editor Pane */}
        <main className="lg:col-span-8">
          {selected ? (
            <div className="flex h-full min-h-[540px] flex-col glass-surface rounded-[24px]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selected.category}
                    onChange={(e) =>
                      updateNote(selected.id, { category: e.target.value as NoteCategory })
                    }
                    className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1 text-[11px] font-medium text-[#0F172A]"
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={selected.visibility}
                    onChange={(e) =>
                      updateNote(selected.id, { visibility: e.target.value as NoteVisibility })
                    }
                    className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1 text-[11px] text-[#334155]"
                  >
                    <option value="Workspace">Workspace</option>
                    <option value="Admins">Admins only</option>
                    <option value="Private">Private</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-all',
                      savedFeedback
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : 'bg-brand-navy text-white shadow-sm hover:bg-brand-navy/90',
                    )}
                  >
                    {savedFeedback ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5" />
                        Save
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => verifyNote(selected.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-medium text-[#047857] hover:bg-[#34D399]/15"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {selected.lastVerifiedAt
                      ? `Verified ${format(parseISO(selected.lastVerifiedAt), 'MMM d')}`
                      : 'Mark Verified'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteNote(selected.id)
                      setSelectedId(null)
                    }}
                    aria-label="Delete note"
                    className="rounded p-1.5 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-5">
                <input
                  type="text"
                  value={selected.title}
                  onChange={(e) => updateNote(selected.id, { title: e.target.value })}
                  className="w-full bg-transparent text-[20px] font-semibold tracking-[-0.02em] text-[#0F172A] focus:outline-none"
                />

                {selected.linkedLabel && (
                  <div className="inline-flex w-fit items-center gap-1.5 rounded border border-brand-cyan/25 bg-brand-cyan/10 px-2.5 py-1 text-[11px] text-brand-cyan">
                    <Link2 className="h-3 w-3" />
                    Linked to: {selected.linkedLabel}
                  </div>
                )}

                <textarea
                  value={selected.body}
                  onChange={(e) => updateNote(selected.id, { body: e.target.value })}
                  placeholder="Write SOP steps, research notes, or meeting decisions (Markdown supported)..."
                  className="min-h-[340px] flex-1 resize-none rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-4 font-mono text-[12px] leading-relaxed text-[#1E293B] focus:border-brand-cyan/50 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <div className="flex flex-wrap gap-1.5">
                    {selected.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] text-[#475569]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="tabular-nums">
                    Updated {format(parseISO(selected.updatedAt), 'MMM d, yyyy HH:mm')}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-md border border-dashed border-[#E5E7EB] bg-[#F4F5F7] p-8 text-center">
              <p className="text-[13px] text-[#475569]">Select a document or create a new note.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
