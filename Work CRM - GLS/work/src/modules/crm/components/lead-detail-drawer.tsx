import * as React from 'react'
import { format, parseISO } from 'date-fns'
import { Calendar, Mail, Phone, Plus, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CRM_TEAM,
  LEAD_STAGES,
  LEAD_STATUS_META,
  type ActivityType,
  type CrmLead,
  type CrmStoreState,
  type LeadStatus,
} from '@/modules/crm/types/crm'

interface LeadDetailDrawerProps {
  leadId: string | null
  state: CrmStoreState
  onClose: () => void
  onUpdate: (id: string, patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>) => void
  onDelete: (id: string) => void
  onLogActivity: (input: {
    leadId: string
    type: ActivityType
    outcome: string
    notes: string
    nextFollowUp: string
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
  'Instagram DM',
  'Facebook DM',
  'LinkedIn',
  'Cold Call',
  'Email',
  'Follow-up',
  'Meeting',
]

export const LeadDetailDrawer: React.FC<LeadDetailDrawerProps> = ({
  leadId,
  state,
  onClose,
  onUpdate,
  onDelete,
  onLogActivity,
  onBookAppointment,
}) => {
  const lead = state.leads.find((l) => l.id === leadId) ?? null
  const [actType, setActType] = React.useState<ActivityType>('Cold Call')
  const [outcome, setOutcome] = React.useState('Interested')
  const [notes, setNotes] = React.useState('')
  const [nextFollowUp, setNextFollowUp] = React.useState('')
  const [aptDate, setAptDate] = React.useState('')
  const [aptUrl, setAptUrl] = React.useState('')

  if (!lead) return null

  const activities = state.activities.filter((a) => a.leadId === lead.id)
  const appointments = state.appointments.filter((a) => a.leadId === lead.id)

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault()
    onLogActivity({ leadId: lead.id, type: actType, outcome, notes, nextFollowUp })
    setNotes('')
    setNextFollowUp('')
  }

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault()
    if (!aptDate) return
    onBookAppointment({
      leadId: lead.id,
      scheduledAt: aptDate,
      meetingUrl: aptUrl,
      notes: `Meeting with ${lead.contactName || lead.businessName}`,
      assignedTo: lead.assignedTo,
    })
    setAptDate('')
    setAptUrl('')
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/35" role="dialog" aria-modal="true" aria-label="Lead detail">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#E5E7EB] bg-white/95 backdrop-blur-xl shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className={cn('rounded border px-1.5 py-0.5 text-[10px] font-medium', LEAD_STATUS_META[lead.status].badge)}>
                {lead.status}
              </span>
              <span className="text-[11px] text-[#64748B]">{lead.source} · {lead.niche}</span>
            </div>
            <h2 className="mt-1.5 truncate text-[17px] font-semibold text-[#0F172A]">
              {lead.businessName}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#475569]">
              {lead.contactName} · {lead.country}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onDelete(lead.id)
                onClose()
              }}
              aria-label="Delete lead"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lead drawer"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Quick Contact Strip */}
          <div className="flex flex-wrap gap-3 text-[12px] text-[#334155]">
            {lead.email && (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1">
                <Mail className="h-3.5 w-3.5 text-[#64748B]" />
                {lead.email}
              </span>
            )}
            {lead.phone && (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2.5 py-1 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-[#64748B]" />
                {lead.phone}
              </span>
            )}
          </div>

          {/* Pipeline Controls */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">Stage</label>
              <select
                value={lead.status}
                onChange={(e) => onUpdate(lead.id, { status: e.target.value as LeadStatus })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A]"
              >
                {LEAD_STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">Value ($/mo)</label>
              <input
                type="number"
                value={lead.dealValue}
                onChange={(e) => onUpdate(lead.id, { dealValue: Number(e.target.value) || 0 })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">Owner</label>
              <select
                value={lead.assignedTo}
                onChange={(e) => onUpdate(lead.id, { assignedTo: e.target.value })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A]"
              >
                {CRM_TEAM.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-[0.04em] text-[#64748B]">Next Follow-up</label>
              <input
                type="date"
                value={lead.nextFollowUp}
                onChange={(e) => onUpdate(lead.id, { nextFollowUp: e.target.value })}
                className="w-full rounded border border-[#E5E7EB] bg-[#FFFFFF] px-2 py-1.5 text-[12px] text-[#0F172A] tabular-nums"
              />
            </div>
          </div>

          {/* Log Outreach Form */}
          <form onSubmit={handleLog} className="space-y-3 glass-surface rounded-[24px] p-4">
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#334155]">
              Log Outreach Activity
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={actType}
                onChange={(e) => setActType(e.target.value as ActivityType)}
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1.5 text-[12px] text-[#0F172A]"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <input
                type="text"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="Outcome (Interested, Left VM)"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A]"
              />
              <input
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1.5 text-[12px] text-[#0F172A] tabular-nums"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Quick summary note..."
                className="flex-1 rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-1.5 text-[12px] text-[#0F172A]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded bg-brand-navy px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Log
              </button>
            </div>
          </form>

          {/* Book Appointment */}
          <form onSubmit={handleBook} className="space-y-2.5 glass-surface rounded-[24px] p-4">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-[#334155]">
              <Calendar className="h-3.5 w-3.5 text-brand-cyan" />
              Book Appointment ({appointments.length})
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="datetime-local"
                value={aptDate}
                onChange={(e) => setAptDate(e.target.value)}
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1.5 text-[12px] text-[#0F172A] tabular-nums"
              />
              <input
                type="url"
                value={aptUrl}
                onChange={(e) => setAptUrl(e.target.value)}
                placeholder="Meeting URL (optional)"
                className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#0F172A]"
              />
              <button
                type="submit"
                className="rounded border border-brand-cyan/30 bg-brand-cyan/10 px-3 py-1.5 text-[12px] font-medium text-brand-cyan hover:bg-brand-cyan/15"
              >
                Schedule Call
              </button>
            </div>
          </form>

          {/* Activity Timeline */}
          <div>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
              Outreach Timeline ({activities.length})
            </h3>
            <div className="divide-y divide-[#E5E7EB] glass-surface rounded-[24px]">
              {activities.length === 0 ? (
                <p className="p-4 text-[12px] text-[#64748B]">No outreach logged yet.</p>
              ) : (
                activities.map((a) => (
                  <div key={a.id} className="px-4 py-3 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#0F172A]">
                        {a.type} · <span className="text-brand-cyan">{a.outcome}</span>
                      </span>
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        {format(parseISO(a.occurredAt), 'MMM d, HH:mm')}
                      </span>
                    </div>
                    {a.notes && <p className="mt-1 text-[#334155]">{a.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
