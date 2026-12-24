import * as React from 'react'
import { ExternalLink, Plus, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ContentPlatform, ContentStudioState } from '@/modules/content/types/content-studio'
import type { CreateChannelInput } from '@/modules/content/hooks/use-content-studio'

interface ContentChannelsTabProps {
  state: ContentStudioState
  onCreateChannel: (input: CreateChannelInput) => void
  onToggleStatus: (id: string, status: 'active' | 'inactive') => void
  onDeleteChannel: (id: string) => { ok: boolean; reason?: string }
}

const PLATFORMS: ContentPlatform[] = ['YouTube', 'Website', 'Instagram', 'Facebook', 'LinkedIn']

export const ContentChannelsTab: React.FC<ContentChannelsTabProps> = ({
  state,
  onCreateChannel,
  onToggleStatus,
  onDeleteChannel,
}) => {
  const [name, setName] = React.useState('')
  const [platform, setPlatform] = React.useState<ContentPlatform>('YouTube')
  const [url, setUrl] = React.useState('')
  const [brand, setBrand] = React.useState('GrowthLift Studio')
  const [feedback, setFeedback] = React.useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setFeedback('Channel name is required.')
      return
    }
    onCreateChannel({ name, platform, url, brand })
    setName('')
    setUrl('')
    setFeedback(null)
  }

  const handleDelete = (id: string) => {
    const res = onDeleteChannel(id)
    if (!res.ok) setFeedback(res.reason ?? 'Could not delete channel.')
    else setFeedback(null)
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-[12px] text-[#B45309]">
          {feedback}
        </div>
      )}

      {/* Add Channel Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-2.5 glass-surface rounded-[24px] p-3.5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Channel name *"
          className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
          className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] focus:border-brand-cyan/60 focus:outline-none"
        >
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="Brand / owner"
          className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Channel
        </button>
      </form>

      {/* Channels Table */}
      <div className="overflow-x-auto glass-surface rounded-[24px]">
        <table className="w-full min-w-[640px] text-left text-[12px]">
          <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] font-medium uppercase tracking-[0.04em] text-[#64748B]">
            <tr>
              <th className="px-4 py-2.5">Channel</th>
              <th className="px-3 py-2.5">Platform</th>
              <th className="px-3 py-2.5">Brand</th>
              <th className="px-3 py-2.5 text-right">Linked Items</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {state.channels.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#64748B]">
                  No channels yet. Add your first publishing channel above.
                </td>
              </tr>
            ) : (
              state.channels.map((ch) => {
                const count = state.items.filter((i) => i.primaryChannelId === ch.id).length
                return (
                  <tr key={ch.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#0F172A]">{ch.name}</span>
                        {ch.url && (
                          <a
                            href={ch.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#64748B] hover:text-brand-cyan"
                            aria-label={`Open ${ch.name}`}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#475569]">{ch.platform}</td>
                    <td className="px-3 py-3 text-[#475569]">{ch.brand}</td>
                    <td className="px-3 py-3 text-right text-[#334155] tabular-nums">{count}</td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleStatus(ch.id, ch.status === 'active' ? 'inactive' : 'active')
                        }
                        className={cn(
                          'rounded border px-2 py-0.5 text-[10px] font-medium capitalize',
                          ch.status === 'active'
                            ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                            : 'border-[#E5E7EB] bg-[#F8FAFC] text-[#475569]',
                        )}
                      >
                        {ch.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(ch.id)}
                        aria-label={`Delete ${ch.name}`}
                        className="rounded p-1 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
