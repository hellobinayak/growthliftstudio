import * as React from 'react'
import { format } from 'date-fns'
import {
  BarChart3,
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CALL_OUTCOMES,
  type CallScript,
  type CrmLead,
  type OutreachActivity,
} from '@/modules/crm/types/crm'

export interface ScriptStats {
  dials: number
  pickups: number
  conversations: number
  interested: number
  bookings: number
  drops: number
  noAnswer: number
  pickupRate: number
  dropRate: number
  interestRate: number
  bookingRate: number
  outcomeCounts: Record<string, number>
  recentCalls: OutreachActivity[]
}

const PICKUP_OUTCOMES = new Set([
  'Conversation',
  'Callback',
  'Interested',
  'Meeting Booked',
  'Not Interested',
  'Do Not Call',
])

const DROP_OUTCOMES = new Set(['Not Interested', 'Do Not Call'])
const CONVO_OUTCOMES = new Set(['Conversation', 'Callback', 'Interested', 'Meeting Booked'])
const INTEREST_OUTCOMES = new Set(['Interested', 'Meeting Booked', 'Callback'])

export function computeScriptStats(
  scriptId: string,
  activities: OutreachActivity[],
): ScriptStats {
  const calls = activities.filter(
    (a) => a.type === 'Cold Call' && a.scriptId === scriptId,
  )
  const outcomeCounts: Record<string, number> = {}
  for (const o of CALL_OUTCOMES) outcomeCounts[o] = 0

  let pickups = 0
  let conversations = 0
  let interested = 0
  let bookings = 0
  let drops = 0
  let noAnswer = 0

  for (const c of calls) {
    outcomeCounts[c.outcome] = (outcomeCounts[c.outcome] ?? 0) + 1
    if (PICKUP_OUTCOMES.has(c.outcome)) pickups += 1
    if (CONVO_OUTCOMES.has(c.outcome)) conversations += 1
    if (INTEREST_OUTCOMES.has(c.outcome)) interested += 1
    if (c.outcome === 'Meeting Booked') bookings += 1
    if (DROP_OUTCOMES.has(c.outcome)) drops += 1
    if (c.outcome === 'No Answer' || c.outcome === 'Busy' || c.outcome === 'Voicemail') {
      noAnswer += 1
    }
  }

  const dials = calls.length
  return {
    dials,
    pickups,
    conversations,
    interested,
    bookings,
    drops,
    noAnswer,
    pickupRate: dials > 0 ? Math.round((pickups / dials) * 100) : 0,
    dropRate: pickups > 0 ? Math.round((drops / pickups) * 100) : 0,
    interestRate: pickups > 0 ? Math.round((interested / pickups) * 100) : 0,
    bookingRate: dials > 0 ? Math.round((bookings / dials) * 100) : 0,
    outcomeCounts,
    recentCalls: calls.slice(0, 8),
  }
}

interface CallScriptsPanelProps {
  scripts: CallScript[]
  activities: OutreachActivity[]
  selectedScriptId: string
  currentLead?: CrmLead | null
  compact?: boolean
  onSelectScript: (scriptId: string) => void
  onSaveScript: (script: Omit<CallScript, 'id'>) => void
  onDeleteScript?: (scriptId: string) => void
}

export const CallScriptsPanel: React.FC<CallScriptsPanelProps> = ({
  scripts,
  activities,
  selectedScriptId,
  currentLead = null,
  compact = false,
  onSelectScript,
  onSaveScript,
  onDeleteScript,
}) => {
  const [modalScriptId, setModalScriptId] = React.useState<string | null>(null)
  const [addingScript, setAddingScript] = React.useState(false)
  const [newTitle, setNewTitle] = React.useState('')
  const [newCategory, setNewCategory] = React.useState('Cold Call')
  const [newBody, setNewBody] = React.useState('')

  React.useEffect(() => {
    if (!modalScriptId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalScriptId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalScriptId])

  const scriptStatsMap = React.useMemo(() => {
    const map = new Map<string, ScriptStats>()
    for (const s of scripts) {
      map.set(s.id, computeScriptStats(s.id, activities))
    }
    return map
  }, [scripts, activities])

  const untaggedCalls = React.useMemo(
    () => activities.filter((a) => a.type === 'Cold Call' && !a.scriptId).length,
    [activities],
  )

  const modalScript = modalScriptId ? scripts.find((s) => s.id === modalScriptId) ?? null : null
  const modalStats = modalScript ? scriptStatsMap.get(modalScript.id) ?? null : null

  const interpolatedBody = React.useMemo(() => {
    if (!modalScript) return ''
    return modalScript.body
      .replace(/\[Name\]/g, currentLead?.contactName || currentLead?.businessName || '[Name]')
      .replace(/\[Niche\]/g, currentLead?.niche || '[Niche]')
      .replace(/\[Location\]/g, currentLead?.country || '[Location]')
  }, [modalScript, currentLead])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-brand-cyan-ink" />
          <h3 className="font-display text-[15px] font-bold text-brand-navy">
            Call Scripts ({scripts.length})
          </h3>
          <span className="hidden text-[11px] text-zinc-500 sm:inline">
            Click any card to pop open the script &amp; live call analytics
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAddingScript((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-brand-navy px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-navy/90"
        >
          {addingScript ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          {addingScript ? 'Cancel' : 'New Script'}
        </button>
      </div>

      {/* Add Script Form */}
      {addingScript && (
        <div className="glass-surface space-y-2.5 rounded-[22px] p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`Script title (e.g. Cold Open #${scripts.length + 1})`}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px] sm:col-span-2"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px]"
            >
              <option value="Cold Call">Cold Call</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Gatekeeper">Gatekeeper</option>
              <option value="Objection">Objection</option>
            </select>
          </div>
          <textarea
            rows={4}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder="Write script... Use [Name], [Niche], [Location] placeholders."
            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px]"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (!newTitle.trim() || !newBody.trim()) return
                onSaveScript({
                  title: newTitle.trim(),
                  category: newCategory,
                  body: newBody.trim(),
                  isDefault: false,
                })
                setNewTitle('')
                setNewBody('')
                setAddingScript(false)
              }}
              className="cursor-pointer rounded-full bg-brand-navy px-4 py-1.5 text-[12px] font-semibold text-white"
            >
              Save Script #{scripts.length + 1}
            </button>
          </div>
        </div>
      )}

      {/* Clickable Numbered Script Cards Grid */}
      <div
        className={cn(
          'grid gap-3',
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
        )}
      >
        {scripts.map((script, idx) => {
          const stats = scriptStatsMap.get(script.id)
          const isActive = (selectedScriptId || scripts[0]?.id) === script.id
          return (
            <button
              key={script.id}
              type="button"
              onClick={() => setModalScriptId(script.id)}
              className={cn(
                'glass-surface group flex cursor-pointer flex-col justify-between rounded-[24px] p-4 text-left transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_18px_40px_-18px_rgba(13,27,42,0.18)]',
                isActive && 'ring-2 ring-brand-cyan/80',
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-bold',
                        isActive ? 'bg-brand-navy text-white' : 'bg-zinc-100 text-brand-navy',
                      )}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-bold text-brand-navy group-hover:text-brand-cyan-ink">
                        {script.title}
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-400">
                        {script.category}
                      </p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-brand-cyan-ink ring-1 ring-cyan-200/70">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-zinc-500">
                  {script.body.replace(/\s+/g, ' ')}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl bg-zinc-50/90 p-2.5 text-center ring-1 ring-zinc-200/60">
                <div>
                  <p className="text-[9px] font-semibold uppercase text-zinc-400">Dials</p>
                  <p className="font-display text-[14px] font-bold text-brand-navy tabular-nums">
                    {stats?.dials ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase text-zinc-400">Pickup</p>
                  <p className="font-display text-[14px] font-bold text-brand-cyan-ink tabular-nums">
                    {stats?.pickupRate ?? 0}%
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase text-zinc-400">Drop</p>
                  <p className="font-display text-[14px] font-bold text-rose-600 tabular-nums">
                    {stats?.dropRate ?? 0}%
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase text-zinc-400">Booked</p>
                  <p className="font-display text-[14px] font-bold text-emerald-700 tabular-nums">
                    {stats?.bookingRate ?? 0}%
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {untaggedCalls > 0 && (
        <p className="text-[11px] text-zinc-500">
          Note: {untaggedCalls} older cold call{untaggedCalls === 1 ? ' was' : 's were'} logged before script tracking was enabled.
        </p>
      )}

      {/* Pop-up Script & Analytics Modal */}
      {modalScript && modalStats && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-label={modalScript.title}
          onClick={() => setModalScriptId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-surface flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-white/95 shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 border-b border-zinc-200/80 bg-zinc-50/70 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-[18px] font-bold text-brand-navy">
                    {modalScript.title}
                  </h4>
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-zinc-600">
                    {modalScript.category}
                  </span>
                  {(selectedScriptId || scripts[0]?.id) === modalScript.id && (
                    <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[10px] font-semibold text-brand-cyan-ink ring-1 ring-cyan-200/70">
                      Active Script
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[12px] text-zinc-500">
                  Full script body, live call conversion rates &amp; recent call log
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalScriptId(null)}
                aria-label="Close script modal"
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-200/60 hover:text-brand-navy"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  Script Text
                </p>
                <pre className="whitespace-pre-wrap rounded-2xl bg-zinc-50/90 p-4 font-sans text-[13px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200/70">
                  {interpolatedBody}
                </pre>

                {modalStats.recentCalls.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                      Recent Calls With This Script ({modalStats.recentCalls.length})
                    </p>
                    {modalStats.recentCalls.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[12px] ring-1 ring-zinc-200/60"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-brand-navy">{c.outcome}</span>
                          {c.notes && (
                            <span className="ml-2 truncate text-zinc-500">— {c.notes}</span>
                          )}
                        </div>
                        <span className="shrink-0 text-[10px] text-zinc-400 tabular-nums">
                          {format(new Date(c.occurredAt), 'MMM d, HH:mm')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 lg:col-span-5">
                <div className="flex items-center gap-1.5 text-[12px] font-bold text-brand-navy">
                  <BarChart3 className="h-4 w-4 text-brand-cyan-ink" />
                  Live Performance Analytics
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Total Dials', value: modalStats.dials, sub: `${modalStats.noAnswer} no-pickup` },
                    { label: 'Pickup Rate', value: `${modalStats.pickupRate}%`, sub: `${modalStats.pickups} reached` },
                    { label: 'Drop / Hang-up', value: `${modalStats.dropRate}%`, sub: `${modalStats.drops} rejected/DNC` },
                    { label: 'Booking Rate', value: `${modalStats.bookingRate}%`, sub: `${modalStats.bookings} booked` },
                    { label: 'Interest Rate', value: `${modalStats.interestRate}%`, sub: `${modalStats.interested} warm/callback` },
                    { label: 'Conversations', value: modalStats.conversations, sub: 'live talks' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-2xl bg-zinc-50/90 px-3 py-2.5 ring-1 ring-zinc-200/70"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-400">
                        {m.label}
                      </p>
                      <p className="mt-0.5 font-display text-[18px] font-bold text-brand-navy tabular-nums">
                        {m.value}
                      </p>
                      <p className="text-[10px] text-zinc-500">{m.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 pt-1">
                  {CALL_OUTCOMES.filter((o) => (modalStats.outcomeCounts[o] ?? 0) > 0).map((o) => {
                    const count = modalStats.outcomeCounts[o] ?? 0
                    const pct = modalStats.dials > 0 ? Math.round((count / modalStats.dials) * 100) : 0
                    return (
                      <div key={o} className="flex items-center gap-2 text-[11px]">
                        <span className="w-28 truncate text-zinc-600">{o}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full rounded-full bg-brand-cyan"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-semibold tabular-nums text-brand-navy">
                          {count} ({pct}%)
                        </span>
                      </div>
                    )
                  })}
                  {modalStats.dials === 0 && (
                    <p className="rounded-xl bg-zinc-50 px-3 py-2 text-[11px] text-zinc-500">
                      No calls logged with this script yet. Select it and log any outcome in the Cold Call Queue to populate live rates.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-zinc-200/80 bg-zinc-50/70 px-6 py-3.5">
              <div>
                {onDeleteScript && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete script "${modalScript.title}"? Past call logs will be kept.`)) {
                        return
                      }
                      onDeleteScript(modalScript.id)
                      setModalScriptId(null)
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-rose-50 px-4 py-2 text-[12px] font-semibold text-rose-700 ring-1 ring-rose-200/80 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Script
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalScriptId(null)}
                  className="cursor-pointer rounded-full px-4 py-2 text-[12px] font-semibold text-zinc-600 hover:bg-zinc-200/60"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectScript(modalScript.id)
                    setModalScriptId(null)
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white hover:bg-brand-navy/90"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Use This Script for Calls
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </div>
  )
}
