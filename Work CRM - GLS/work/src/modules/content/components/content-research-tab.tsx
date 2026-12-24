import * as React from 'react'
import { format, parseISO } from 'date-fns'
import { ArrowUpRight, Check, ExternalLink, Plus } from 'lucide-react'
import type { ContentStudioState } from '@/modules/content/types/content-studio'

interface ContentResearchTabProps {
  state: ContentStudioState
  onAddNote: (input: { title: string; body: string; sourceUrl: string; tags: string[] }) => void
  onPromote: (noteId: string, channelId: string) => void
  onOpenItem: (id: string) => void
}

export const ContentResearchTab: React.FC<ContentResearchTabProps> = ({
  state,
  onAddNote,
  onPromote,
  onOpenItem,
}) => {
  const [title, setTitle] = React.useState('')
  const [body, setBody] = React.useState('')
  const [sourceUrl, setSourceUrl] = React.useState('')
  const [tagsText, setTagsText] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)

  const defaultChannelId = state.channels[0]?.id ?? ''

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Note title is required.')
      return
    }
    onAddNote({
      title,
      body,
      sourceUrl,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    })
    setTitle('')
    setBody('')
    setSourceUrl('')
    setTagsText('')
    setError(null)
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Capture form */}
      <form
        onSubmit={handleSubmit}
        className="h-fit space-y-3 glass-surface rounded-[24px] p-4"
      >
        <h2 className="text-[13px] font-semibold text-[#0F172A]">Capture Idea / Research</h2>
        {error && (
          <p className="rounded border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] text-[#B91C1C]">
            {error}
          </p>
        )}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Idea title or topic..."
          className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <textarea
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Notes, hook ideas, competitor observations..."
          className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <input
          type="url"
          value={sourceUrl}
          onChange={(e) => setSourceUrl(e.target.value)}
          placeholder="Reference URL (optional)"
          className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <input
          type="text"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          placeholder="Tags (comma separated)"
          className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-brand-navy px-3.5 py-2 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
        >
          <Plus className="h-3.5 w-3.5" />
          Save Note
        </button>
      </form>

      {/* Notes list */}
      <div className="space-y-3 lg:col-span-2">
        {state.researchNotes.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#E5E7EB] bg-[#F4F5F7] p-8 text-center text-[12px] text-[#64748B]">
            No research notes yet. Capture your first idea on the left.
          </div>
        ) : (
          state.researchNotes.map((note) => (
            <div
              key={note.id}
              className="glass-surface rounded-[24px] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-[13px] font-semibold text-[#0F172A]">{note.title}</h3>
                  <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {format(parseISO(note.createdAt), 'MMM d, yyyy')}
                  </p>
                </div>

                {note.promotedContentId ? (
                  <button
                    type="button"
                    onClick={() => onOpenItem(note.promotedContentId as string)}
                    className="inline-flex items-center gap-1 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-1 text-[11px] font-medium text-[#047857] hover:bg-[#34D399]/15"
                  >
                    <Check className="h-3 w-3" />
                    In Pipeline
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!defaultChannelId}
                    onClick={() => onPromote(note.id, defaultChannelId)}
                    className="inline-flex items-center gap-1 rounded border border-brand-cyan/30 bg-brand-cyan/10 px-2 py-1 text-[11px] font-medium text-brand-cyan hover:bg-brand-cyan/15 disabled:opacity-40"
                  >
                    <ArrowUpRight className="h-3 w-3" />
                    Promote to Content
                  </button>
                )}
              </div>

              {note.body && (
                <p className="mt-2.5 text-[12px] leading-relaxed text-[#334155]">{note.body}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] text-[#475569]"
                  >
                    {tag}
                  </span>
                ))}
                {note.sourceUrl && (
                  <a
                    href={note.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-[11px] text-brand-cyan hover:underline"
                  >
                    Source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
