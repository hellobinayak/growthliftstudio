import * as React from 'react'
import {
  Flame,
  MessageCircle,
  Phone,
  PhoneOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { CallScriptsPanel } from '@/modules/crm/components/call-scripts-panel'
import {
  CALL_OUTCOMES,
  OUTCOME_META,
  TEMP_META,
  type ActivityType,
  type CallOutcome,
  type CallScript,
  type CrmLead,
  type OutreachActivity,
} from '@/modules/crm/types/crm'
import { addDaysKey, getLocalDayPrefix, getTodayKey } from '@/modules/crm/lib/crm-utils'

type QueueKey = 'active' | 'callbacks' | 'overdue' | 'never' | 'warm'

interface ColdCallQueueProps {
  leads: CrmLead[]
  activities: OutreachActivity[]
  scripts: CallScript[]
  onOpenLead: (leadId: string) => void
  onLogActivity: (input: {
    leadId: string
    type: ActivityType
    outcome: string
    notes: string
    nextFollowUp: string
    scriptId?: string | null
    createFollowUpTask?: boolean
  }) => void
  onSaveScript: (script: Omit<CallScript, 'id'>) => void
  onDeleteScript?: (scriptId: string) => void
}

const QUEUE_TABS: Array<{ id: QueueKey; label: string }> = [
  { id: 'active', label: 'Active Queue' },
  { id: 'callbacks', label: 'Callbacks Due Today' },
  { id: 'overdue', label: 'Overdue Follow-ups' },
  { id: 'never', label: 'Never Contacted' },
  { id: 'warm', label: 'Warm Leads' },
]

export const ColdCallQueue: React.FC<ColdCallQueueProps> = ({
  leads,
  activities,
  scripts,
  onOpenLead,
  onLogActivity,
  onSaveScript,
  onDeleteScript,
}) => {
  const today = getTodayKey()
  const [queue, setQueue] = React.useState<QueueKey>('active')
  const [selectedLeadId, setSelectedLeadId] = React.useState<string | null>(null)
  const [notes, setNotes] = React.useState('')
  const [followUpDate, setFollowUpDate] = React.useState(() => addDaysKey(1))
  const [createTask, setCreateTask] = React.useState(true)
  const [scriptId, setScriptId] = React.useState(scripts[0]?.id ?? '')

  const calledTodayIds = React.useMemo(() => {
    const s = new Set<string>()
    for (const a of activities) {
      if (a.type === 'Cold Call' && getLocalDayPrefix(a.occurredAt) === today) {
        s.add(a.leadId)
      }
    }
    return s
  }, [activities, today])

  // Daily calling metrics
  const callStats = React.useMemo(() => {
    const todaysCalls = activities.filter(
      (a) => a.type === 'Cold Call' && getLocalDayPrefix(a.occurredAt) === today,
    )
    const conversations = todaysCalls.filter((a) =>
      ['Conversation', 'Callback', 'Interested', 'Meeting Booked'].includes(a.outcome),
    ).length
    const callbacks = todaysCalls.filter((a) => a.outcome === 'Callback').length
    const meetings = todaysCalls.filter((a) => a.outcome === 'Meeting Booked').length
    const convRate = todaysCalls.length > 0 ? Math.round((meetings / todaysCalls.length) * 100) : 0
    return { total: todaysCalls.length, conversations, callbacks, meetings, convRate }
  }, [activities, today])

  // Exclude deleted AND Do Not Call contacts from every calling queue!
  const callableLeads = React.useMemo(
    () => leads.filter((l) => !l.deletedAt && !l.doNotCall && l.status !== 'Won' && l.status !== 'Lost'),
    [leads],
  )

  const queueMap = React.useMemo<Record<QueueKey, CrmLead[]>>(() => {
    return {
      active: callableLeads.filter((l) => !calledTodayIds.has(l.id)),
      callbacks: callableLeads.filter((l) => l.nextFollowUp === today),
      overdue: callableLeads.filter((l) => l.nextFollowUp && l.nextFollowUp < today),
      never: callableLeads.filter((l) => l.attemptCount === 0 && !l.lastContactAt),
      warm: callableLeads.filter((l) => l.temperature === 'Hot' || l.temperature === 'Warm'),
    }
  }, [callableLeads, calledTodayIds, today])

  const activeList = queueMap[queue]
  const currentLead =
    activeList.find((l) => l.id === selectedLeadId) ?? activeList[0] ?? null
  const currentScript = scripts.find((s) => s.id === scriptId) ?? scripts[0] ?? null

  const handleLogOutcome = (outcome: CallOutcome) => {
    if (!currentLead) return
    const meta = OUTCOME_META[outcome]
    const suggested =
      meta.suggestFollowUpDays !== null ? addDaysKey(meta.suggestFollowUpDays) : ''
    const nextDate = outcome === 'Do Not Call' || outcome === 'Not Interested'
      ? ''
      : followUpDate || suggested

    onLogActivity({
      leadId: currentLead.id,
      type: 'Cold Call',
      outcome,
      notes: notes.trim(),
      nextFollowUp: nextDate,
      scriptId: currentScript?.id ?? null,
      createFollowUpTask: createTask && Boolean(nextDate),
    })

    setNotes('')
    const currentIdx = activeList.findIndex((l) => l.id === currentLead.id)
    const nextLead = activeList[currentIdx + 1] ?? activeList[0] ?? null
    setSelectedLeadId(nextLead && nextLead.id !== currentLead.id ? nextLead.id : null)
  }

  const handleQuickDm = (type: 'Instagram DM' | 'Facebook DM' | 'LinkedIn') => {
    if (!currentLead) return
    onLogActivity({
      leadId: currentLead.id,
      type,
      outcome: 'Sent DM',
      notes: notes.trim() || `Sent ${type} outreach`,
      nextFollowUp: addDaysKey(2),
      createFollowUpTask: createTask,
    })
    setNotes('')
  }

  return (
    <div className="space-y-4">
      {/* Daily Calling KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Calls Today', value: callStats.total },
          { label: 'Conversations', value: callStats.conversations },
          { label: 'Callbacks', value: callStats.callbacks },
          { label: 'Meetings Booked', value: callStats.meetings },
          { label: 'Conversion', value: `${callStats.convRate}%` },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-surface rounded-[22px] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
              {kpi.label}
            </p>
            <p className="mt-1 font-display text-[22px] font-bold text-brand-navy tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Queue Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUEUE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setQueue(t.id)
              setSelectedLeadId(null)
            }}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all',
              queue === t.id
                ? 'bg-brand-navy text-white shadow-sm'
                : 'bg-white/75 text-zinc-600 ring-1 ring-zinc-200/70 hover:text-brand-navy',
            )}
          >
            {t.label} ({queueMap[t.id].length})
          </button>
        ))}
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Queue List */}
        <div className="glass-surface max-h-[640px] overflow-y-auto rounded-[24px] p-2 lg:col-span-4">
          {activeList.length === 0 ? (
            <div className="p-6 text-center text-[12px] text-zinc-500">
              Queue is clear! Do Not Call contacts are automatically excluded.
            </div>
          ) : (
            <div className="space-y-1">
              {activeList.map((lead) => {
                const isSelected = currentLead?.id === lead.id
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={cn(
                      'flex w-full items-start justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left transition-colors',
                      isSelected ? 'bg-brand-navy text-white' : 'hover:bg-white/80',
                    )}
                  >
                    <div className="min-w-0">
                      <p className={cn('truncate text-[13px] font-semibold', isSelected ? 'text-white' : 'text-brand-navy')}>
                        {lead.businessName}
                      </p>
                      <p className={cn('truncate text-[11px]', isSelected ? 'text-white/75' : 'text-zinc-500')}>
                        {lead.contactName || lead.niche || lead.country} · {lead.phone || 'No phone'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[9px] font-bold',
                          isSelected ? 'bg-white/20 text-white' : TEMP_META[lead.temperature],
                        )}
                      >
                        {lead.temperature === 'Hot' && <Flame className="mr-0.5 inline h-2.5 w-2.5" />}
                        {lead.temperature}
                      </span>
                      <span className={cn('text-[10px] tabular-nums', isSelected ? 'text-white/70' : 'text-zinc-400')}>
                        {lead.attemptCount} calls
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Active Call Console */}
        <div className="space-y-4 lg:col-span-8">
          {!currentLead ? (
            <div className="glass-surface rounded-[24px] p-10 text-center text-[13px] text-zinc-500">
              Select a lead from the queue (or switch queue tabs) to start calling.
            </div>
          ) : (
            <div className="glass-surface space-y-5 rounded-[24px] p-5">
              {/* Lead header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200/70 pb-4">
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenLead(currentLead.id)}
                    className="font-display text-[20px] font-bold tracking-tight text-brand-navy hover:text-brand-cyan-ink"
                  >
                    {currentLead.businessName}
                  </button>
                  <p className="mt-0.5 text-[12px] text-zinc-500">
                    {currentLead.contactName || 'Unknown contact'} · {currentLead.niche || 'General'} · {currentLead.country} · Attempt #{currentLead.attemptCount + 1}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {currentLead.doNotCall ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-[12px] font-semibold text-white">
                      <PhoneOff className="h-3.5 w-3.5" />
                      Blocked (Do Not Call)
                    </span>
                  ) : currentLead.phone ? (
                    <a
                      href={`tel:${currentLead.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-[12px] font-semibold text-white shadow-sm hover:bg-emerald-700"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      Call {currentLead.phone}
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onOpenLead(currentLead.id)}
                    className="rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-[12px] font-semibold text-brand-navy hover:bg-zinc-50"
                  >
                    Full Profile
                  </button>
                </div>
              </div>

              {/* Conversation Notes + Next Follow-up */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                    Conversation Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="What did they say? Objections, current lead source, budget..."
                    className="w-full rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-[12px] text-brand-navy focus:border-brand-cyan focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                      Next Follow-Up
                    </label>
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-[12px] text-brand-navy"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-zinc-600">
                    <input
                      type="checkbox"
                      checked={createTask}
                      onChange={(e) => setCreateTask(e.target.checked)}
                    />
                    Create follow-up task on /tasks
                  </label>
                </div>
              </div>

              {/* One-Click Outcomes */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  One-Click Call Outcome
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CALL_OUTCOMES.map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => handleLogOutcome(outcome)}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors',
                        OUTCOME_META[outcome].tone,
                      )}
                    >
                      {outcome}
                    </button>
                  ))}
                </div>
              </div>

              {/* One-Click Social DM */}
              <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200/70 pt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
                  <MessageCircle className="h-3.5 w-3.5" />
                  Log DM:
                </span>
                {(['Instagram DM', 'Facebook DM', 'LinkedIn'] as const).map((dm) => (
                  <button
                    key={dm}
                    type="button"
                    onClick={() => handleQuickDm(dm)}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-brand-navy ring-1 ring-zinc-200/80 hover:bg-zinc-50"
                  >
                    {dm}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Numbered Call Script Cards + Live Analytics */}
          <CallScriptsPanel
            scripts={scripts}
            activities={activities}
            selectedScriptId={scriptId}
            currentLead={currentLead}
            compact
            onSelectScript={setScriptId}
            onSaveScript={onSaveScript}
            onDeleteScript={onDeleteScript}
          />
        </div>
      </div>
    </div>
  )
}
