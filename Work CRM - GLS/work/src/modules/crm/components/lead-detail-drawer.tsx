import * as React from 'react'
import { format } from 'date-fns'
import {
  Calendar,
  ExternalLink,
  Mail,
  MessageSquare,
  Phone,
  PhoneOff,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { RecordDrawer } from '@/components/ui/record-drawer'
import {
  CALL_OUTCOMES,
  LEAD_QUALIFICATIONS,
  LEAD_STAGES,
  LEAD_STATUS_META,
  LEAD_TEMPERATURES,
  OUTCOME_META,
  TEMP_META,
  type ActivityType,
  type Appointment,
  type CallOutcome,
  type CrmLead,
  type LeadQualification,
  type LeadStatus,
  type LeadTemperature,
  type OutreachActivity,
} from '@/modules/crm/types/crm'
import { addDaysKey } from '@/modules/crm/lib/crm-utils'

interface LeadDetailDrawerProps {
  lead: CrmLead | null
  activities: OutreachActivity[]
  appointments: Appointment[]
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  hasPrev?: boolean
  hasNext?: boolean
  onUpdate: (id: string, patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>) => void
  onSoftDelete: (id: string) => void
  onLogActivity: (input: {
    leadId: string
    type: ActivityType
    outcome: string
    notes: string
    nextFollowUp: string
    createFollowUpTask?: boolean
  }) => void
  onBookAppointment: (input: {
    leadId: string
    scheduledAt: string
    meetingUrl: string
    notes: string
    assignedTo: string
  }) => void
}

const ACTIVITY_TYPES: ActivityType[] = [
  'Cold Call',
  'Instagram DM',
  'Facebook DM',
  'LinkedIn',
  'Email',
  'Follow-up',
  'Meeting',
]

export const LeadDetailDrawer: React.FC<LeadDetailDrawerProps> = ({
  lead,
  activities,
  appointments,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onUpdate,
  onSoftDelete,
  onLogActivity,
  onBookAppointment,
}) => {
  const [actType, setActType] = React.useState<ActivityType>('Cold Call')
  const [outcome, setOutcome] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [nextFollowUp, setNextFollowUp] = React.useState(() => addDaysKey(1))
  const [aptDate, setAptDate] = React.useState('')
  const [aptUrl, setAptUrl] = React.useState('')
  const [aptNotes, setAptNotes] = React.useState('')
  const [newTag, setNewTag] = React.useState('')

  const shareUrl = lead
    ? `${window.location.origin}/crm?lead=${encodeURIComponent(lead.id)}`
    : undefined

  // Build unified chronological timeline
  const timeline = React.useMemo(() => {
    const items: Array<{ id: string; when: string; kind: 'activity' | 'appointment'; title: string; detail: string; badge: string }> = []
    for (const a of activities) {
      items.push({
        id: `a-${a.id}`,
        when: a.occurredAt,
        kind: 'activity',
        title: `${a.type} · ${a.outcome}`,
        detail: a.notes,
        badge: a.performedBy,
      })
    }
    for (const apt of appointments) {
      items.push({
        id: `apt-${apt.id}`,
        when: apt.scheduledAt,
        kind: 'appointment',
        title: `Appointment · ${apt.status}`,
        detail: [apt.notes, apt.meetingUrl].filter(Boolean).join(' — '),
        badge: apt.assignedTo,
      })
    }
    return items.sort((a, b) => (a.when < b.when ? 1 : -1))
  }, [activities, appointments])

  return (
    <RecordDrawer
      open={Boolean(lead)}
      title={lead?.businessName ?? ''}
      subtitle={lead ? `${lead.contactName || 'No contact'} · ${lead.niche || 'General'} · ${lead.country}` : undefined}
      badge={
        lead?.doNotCall ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
            <PhoneOff className="h-3 w-3" />
            DNC
          </span>
        ) : lead ? (
          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', TEMP_META[lead.temperature])}>
            {lead.temperature}
          </span>
        ) : null
      }
      onClose={onClose}
      onPrev={onPrev}
      onNext={onNext}
      hasPrev={hasPrev}
      hasNext={hasNext}
      shareUrl={shareUrl}
      headerActions={
        lead && (
          <button
            type="button"
            onClick={() => {
              onSoftDelete(lead.id)
              onClose()
            }}
            title="Move to Trash"
            aria-label="Move lead to trash"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200/80 bg-white text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )
      }
    >
      {lead && (
        <div className="space-y-5">
          {/* Quick status / temp / qualification / DNC controls */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <select
              aria-label="Stage"
              value={lead.status}
              onChange={(e) => onUpdate(lead.id, { status: e.target.value as LeadStatus })}
              className={cn(
                'rounded-xl border px-2.5 py-2 text-[11px] font-semibold',
                LEAD_STATUS_META[lead.status].badge,
              )}
            >
              {LEAD_STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              aria-label="Temperature"
              value={lead.temperature}
              onChange={(e) => onUpdate(lead.id, { temperature: e.target.value as LeadTemperature })}
              className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-brand-navy"
            >
              {LEAD_TEMPERATURES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            <select
              aria-label="Qualification"
              value={lead.qualification}
              onChange={(e) => onUpdate(lead.id, { qualification: e.target.value as LeadQualification })}
              className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-brand-navy"
            >
              {LEAD_QUALIFICATIONS.map((q) => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onUpdate(lead.id, { doNotCall: !lead.doNotCall })}
              className={cn(
                'inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-semibold ring-1',
                lead.doNotCall
                  ? 'bg-rose-600 text-white ring-rose-600'
                  : 'bg-white text-zinc-600 ring-zinc-200 hover:bg-rose-50 hover:text-rose-700',
              )}
            >
              <PhoneOff className="h-3 w-3" />
              {lead.doNotCall ? 'DNC On' : 'Mark DNC'}
            </button>
          </div>

          {/* Contact details */}
          <section className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-[12px]">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-zinc-700">
                <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                {lead.doNotCall ? (
                  <span className="text-rose-600 line-through">{lead.phone || '—'}</span>
                ) : lead.phone ? (
                  <a href={`tel:${lead.phone}`} className="font-semibold text-brand-navy hover:text-brand-cyan-ink">
                    {lead.phone}
                  </a>
                ) : (
                  <span className="text-zinc-400">No phone</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-zinc-700">
                <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                {lead.email ? (
                  <a href={`mailto:${lead.email}`} className="truncate hover:text-brand-cyan-ink">
                    {lead.email}
                  </a>
                ) : (
                  <span className="text-zinc-400">No email</span>
                )}
              </div>
              {lead.website && (
                <a
                  href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-brand-cyan-ink hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {lead.website}
                </a>
              )}
              <div className="text-zinc-500">
                Value: <strong className="text-brand-navy">${lead.dealValue.toLocaleString()}</strong> · Calls: <strong className="text-brand-navy">{lead.attemptCount}</strong>
              </div>
            </div>

            {lead.phones.length > 0 && (
              <div className="mt-2 border-t border-zinc-200/60 pt-2 text-[11px] text-zinc-500">
                Alt phones: {lead.phones.map((p) => `${p.label}: ${p.value}`).join(' · ')}
              </div>
            )}

            {/* Tags */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-200/60 pt-2.5">
              {lead.tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700 ring-1 ring-zinc-200"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => onUpdate(lead.id, { tags: lead.tags.filter((x) => x !== t) })}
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
                    onUpdate(lead.id, {
                      tags: Array.from(new Set([...lead.tags, newTag.trim()])),
                    })
                    setNewTag('')
                  }
                }}
                placeholder="+ Add tag (Enter)"
                className="w-28 rounded-full border border-dashed border-zinc-300 bg-white px-2.5 py-0.5 text-[10px] focus:border-brand-cyan focus:outline-none"
              />
            </div>
          </section>

          {/* Quick 1-click Call Outcomes */}
          {!lead.doNotCall && (
            <section>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                Quick Call Outcome
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CALL_OUTCOMES.map((o: CallOutcome) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => {
                      const days = OUTCOME_META[o].suggestFollowUpDays
                      onLogActivity({
                        leadId: lead.id,
                        type: 'Cold Call',
                        outcome: o,
                        notes: notes.trim(),
                        nextFollowUp: days !== null ? addDaysKey(days) : '',
                        createFollowUpTask: days !== null,
                      })
                      setNotes('')
                    }}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors',
                      OUTCOME_META[o].tone,
                    )}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Custom Outreach Logger */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-3.5">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold text-brand-navy">
              <MessageSquare className="h-3.5 w-3.5 text-brand-cyan-ink" />
              Log Outreach Activity
            </h3>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value as ActivityType)}
                  className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
                >
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="Outcome (e.g. Left VM)"
                  className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
                />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes..."
                className="w-full rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    onLogActivity({
                      leadId: lead.id,
                      type: actType,
                      outcome: outcome.trim() || 'Logged',
                      notes: notes.trim(),
                      nextFollowUp,
                      createFollowUpTask: Boolean(nextFollowUp),
                    })
                    setOutcome('')
                    setNotes('')
                  }}
                  className="ml-auto rounded-full bg-brand-navy px-4 py-1.5 text-[11px] font-semibold text-white"
                >
                  Log Activity
                </button>
              </div>
            </div>
          </section>

          {/* Book Appointment */}
          <section className="rounded-2xl border border-zinc-200/80 bg-white p-3.5">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold text-brand-navy">
              <Calendar className="h-3.5 w-3.5 text-brand-cyan-ink" />
              Book Appointment
            </h3>
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="datetime-local"
                  value={aptDate}
                  onChange={(e) => setAptDate(e.target.value)}
                  className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
                />
                <input
                  value={aptUrl}
                  onChange={(e) => setAptUrl(e.target.value)}
                  placeholder="Meeting URL (Zoom/Meet)"
                  className="rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={aptNotes}
                  onChange={(e) => setAptNotes(e.target.value)}
                  placeholder="Appointment notes"
                  className="flex-1 rounded-xl border border-zinc-200 px-2.5 py-1.5 text-[12px]"
                />
                <button
                  type="button"
                  disabled={!aptDate}
                  onClick={() => {
                    onBookAppointment({
                      leadId: lead.id,
                      scheduledAt: aptDate,
                      meetingUrl: aptUrl,
                      notes: aptNotes,
                      assignedTo: lead.assignedTo,
                    })
                    setAptDate('')
                    setAptUrl('')
                    setAptNotes('')
                  }}
                  className="rounded-full bg-brand-navy px-4 py-1.5 text-[11px] font-semibold text-white disabled:opacity-40"
                >
                  Book
                </button>
              </div>
            </div>
          </section>

          {/* Unified Timeline */}
          <section>
            <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
              Full Timeline ({timeline.length})
            </h3>
            {timeline.length === 0 ? (
              <p className="rounded-2xl bg-zinc-50 p-4 text-center text-[12px] text-zinc-400">
                No activities or appointments logged yet.
              </p>
            ) : (
              <div className="space-y-2 border-l-2 border-zinc-200 pl-3.5">
                {timeline.map((item) => (
                  <div key={item.id} className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-2.5 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-brand-navy">{item.title}</span>
                      <span className="text-[10px] text-zinc-400 tabular-nums">
                        {format(new Date(item.when), 'MMM d, HH:mm')}
                      </span>
                    </div>
                    {item.detail && <p className="mt-1 text-zinc-600">{item.detail}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </RecordDrawer>
  )
}
