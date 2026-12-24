import * as React from 'react'
import {
  Calendar,
  DollarSign,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { StatCard } from '@/components/ui/stat-card'
import { useCrmStore } from '@/modules/crm/hooks/use-crm-store'
import { LeadDetailDrawer } from '@/modules/crm/components/lead-detail-drawer'
import {
  CRM_TEAM,
  LEAD_STAGES,
  LEAD_STATUS_META,
  type CrmTab,
  type LeadSource,
  type LeadStatus,
} from '@/modules/crm/types/crm'

const TABS: Array<{ id: CrmTab; label: string }> = [
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'leads', label: 'Leads Table' },
  { id: 'appointments', label: 'Appointments' },
]

const SOURCES: LeadSource[] = ['Instagram', 'Facebook', 'LinkedIn', 'Cold Call', 'Website', 'Referral']

export const CrmStudioPage = () => {
  const {
    state,
    isLiveSupabase,
    syncError,
    createLead,
    updateLead,
    moveLeadStatus,
    deleteLead,
    logActivity,
    bookAppointment,
    updateAppointmentStatus,
    resetDemoData,
  } = useCrmStore()

  const [activeTab, setActiveTab] = React.useState<CrmTab>('pipeline')
  const [selectedLeadId, setSelectedLeadId] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState('')
  const [sourceFilter, setSourceFilter] = React.useState('all')
  const [draggedId, setDraggedId] = React.useState<string | null>(null)
  const [newOpen, setNewOpen] = React.useState(false)

  // New lead form
  const [businessName, setBusinessName] = React.useState('')
  const [contactName, setContactName] = React.useState('')
  const [niche, setNiche] = React.useState('Bathroom Remodeling')
  const [source, setSource] = React.useState<LeadSource>('Cold Call')
  const [dealValue, setDealValue] = React.useState('3500')

  const leadMap = React.useMemo(
    () => new Map(state.leads.map((l) => [l.id, l])),
    [state.leads],
  )

  const filteredLeads = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return state.leads.filter((l) => {
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false
      if (q && !`${l.businessName} ${l.contactName} ${l.niche}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [state.leads, search, sourceFilter])

  const kpis = React.useMemo(() => {
    const total = state.leads.length
    const activeValue = state.leads
      .filter((l) => !['Lost'].includes(l.status))
      .reduce((sum, l) => sum + l.dealValue, 0)
    const won = state.leads.filter((l) => l.status === 'Won').length
    const scheduledApts = state.appointments.filter((a) => a.status === 'Scheduled').length
    const winRate = total > 0 ? Math.round((won / total) * 100) : 0
    return { total, activeValue, scheduledApts, winRate }
  }, [state.leads, state.appointments])

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault()
    if (!businessName.trim()) return
    const created = createLead({
      businessName,
      contactName,
      niche,
      country: 'USA',
      source,
      dealValue: Number(dealValue) || 0,
      assignedTo: CRM_TEAM[0],
    })
    setBusinessName('')
    setContactName('')
    setNewOpen(false)
    setSelectedLeadId(created.id)
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[16px] font-semibold tracking-[-0.02em] text-[#0F172A]">
              CRM & Outreach
            </h1>
            <span className="hidden h-3.5 w-px bg-white/[0.1] sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-[#64748B] sm:inline">GrowthLift Studio</span>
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
              onClick={() => setNewOpen(true)}
              className="inline-flex h-[30px] items-center gap-1.5 rounded-md bg-brand-navy px-3.5 text-[11px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              New Lead
            </button>
          </div>
        </div>

        <nav aria-label="CRM sections" className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all mb-1',
                activeTab === t.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 md:px-6">
        {syncError && (
          <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80">
            Supabase sync error: {syncError}
          </div>
        )}
        {/* KPI Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total leads" value={kpis.total} subtitle="Across all stages" icon={Users} />
          <StatCard title="Pipeline value" value={`$${kpis.activeValue.toLocaleString()}`} subtitle="Monthly retainer potential" icon={DollarSign} />
          <StatCard title="Appointments booked" value={kpis.scheduledApts} subtitle="Upcoming scheduled" icon={Calendar} />
          <StatCard title="Win rate" value={`${kpis.winRate}%`} subtitle="Won / total leads" icon={TrendingUp} tone="positive" />
        </div>

        {/* Filter Bar */}
        {activeTab !== 'appointments' && (
          <div className="flex flex-wrap items-center gap-2 glass-surface rounded-[24px] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search business or niche..."
                className="w-56 rounded border border-[#E5E7EB] bg-[#F7F8FA] py-1.5 pl-8 pr-2.5 text-[12px] text-[#0F172A] placeholder-[#94A3B8] focus:border-brand-cyan/60 focus:outline-none"
              />
            </div>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1.5 text-[12px] text-[#334155]"
            >
              <option value="all">All sources</option>
              {SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <span className="ml-auto text-[11px] text-[#64748B] tabular-nums">
              {filteredLeads.length} leads
            </span>
          </div>
        )}

        {/* PIPELINE KANBAN */}
        {activeTab === 'pipeline' && (
          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[1080px] grid-cols-6 gap-3">
              {LEAD_STAGES.map((stage: LeadStatus) => {
                const colLeads = filteredLeads.filter((l) => l.status === stage)
                const meta = LEAD_STATUS_META[stage]
                return (
                  <div
                    key={stage}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedId) {
                        moveLeadStatus(draggedId, stage)
                        setDraggedId(null)
                      }
                    }}
                    className="flex min-h-[380px] flex-col rounded-[24px] border border-white/80 bg-white/55 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(13,27,42,0.08)]"
                  >
                    <div className="flex items-center gap-2 border-b border-[#E5E7EB] px-3 py-2.5">
                      <span className={cn('h-2 w-2 rounded-full', meta.dot)} />
                      <h3 className="text-[12px] font-semibold text-[#334155]">{meta.label}</h3>
                      <span className="text-[11px] text-[#64748B] tabular-nums">{colLeads.length}</span>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-2">
                      {colLeads.map((lead) => (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={() => setDraggedId(lead.id)}
                          onDragEnd={() => setDraggedId(null)}
                          onClick={() => setSelectedLeadId(lead.id)}
                          className="cursor-pointer glass-surface rounded-[24px] p-3 hover:border-[#94A3B8]"
                        >
                          <p className="text-[12px] font-medium text-[#0F172A]">{lead.businessName}</p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">{lead.niche}</p>
                          <div className="mt-2.5 flex items-center justify-between text-[11px]">
                            <span className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] text-[#475569]">
                              {lead.source}
                            </span>
                            <span className="font-medium text-[#334155] tabular-nums">
                              ${lead.dealValue.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* LEADS TABLE */}
        {activeTab === 'leads' && (
          <div className="overflow-x-auto glass-surface rounded-[24px]">
            <table className="w-full min-w-[780px] text-left text-[12px]">
              <thead className="border-b border-[#E5E7EB] bg-[#F4F5F7] text-[11px] uppercase tracking-[0.04em] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Business</th>
                  <th className="px-3 py-2.5">Contact</th>
                  <th className="px-3 py-2.5">Niche</th>
                  <th className="px-3 py-2.5">Source</th>
                  <th className="px-3 py-2.5">Stage</th>
                  <th className="px-3 py-2.5 text-right">Value</th>
                  <th className="px-4 py-2.5 text-right">Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredLeads.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => setSelectedLeadId(l.id)}
                    className="cursor-pointer hover:bg-[#F8FAFC]"
                  >
                    <td className="px-4 py-3 font-medium text-[#0F172A]">{l.businessName}</td>
                    <td className="px-3 py-3 text-[#475569]">{l.contactName || '—'}</td>
                    <td className="px-3 py-3 text-[#475569]">{l.niche}</td>
                    <td className="px-3 py-3 text-[#475569]">{l.source}</td>
                    <td className="px-3 py-3">
                      <span className={cn('rounded border px-1.5 py-0.5 text-[10px] font-medium', LEAD_STATUS_META[l.status].badge)}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right text-[#0F172A] tabular-nums">
                      ${l.dealValue.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-[#475569] tabular-nums">
                      {l.nextFollowUp || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="divide-y divide-[#E5E7EB] overflow-hidden glass-surface rounded-[24px]">
            {state.appointments.length === 0 ? (
              <p className="p-8 text-center text-[12px] text-[#64748B]">No appointments scheduled yet.</p>
            ) : (
              state.appointments.map((apt) => {
                const lead = leadMap.get(apt.leadId)
                return (
                  <div key={apt.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-[12px]">
                    <div>
                      <p className="font-medium text-[#0F172A]">
                        {lead?.businessName ?? 'Unknown lead'}{' '}
                        <span className="font-normal text-[#64748B]">· {lead?.contactName}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569] tabular-nums">
                        {apt.scheduledAt.replace('T', ' ')} · Owner: {apt.assignedTo}
                        {apt.notes ? ` · ${apt.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const startDt = new Date(apt.scheduledAt)
                        const valid = !Number.isNaN(startDt.getTime())
                        if (!valid) return null
                        const endDt = new Date(startDt.getTime() + 30 * 60 * 1000)
                        const fmt = (d: Date) =>
                          d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
                        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                          `Call: ${lead?.businessName ?? 'Client'}`,
                        )}&dates=${fmt(startDt)}/${fmt(endDt)}&details=${encodeURIComponent(
                          apt.notes || `Meeting with ${lead?.contactName ?? ''}`,
                        )}`
                        return (
                          <a
                            href={gcalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-brand-navy hover:bg-zinc-50"
                          >
                            <Calendar className="h-3 w-3 text-brand-cyan-ink" />
                            Add to GCal
                          </a>
                        )
                      })()}
                      {apt.meetingUrl && (
                        <a
                          href={apt.meetingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] px-2 py-1 text-[11px] text-brand-cyan hover:bg-[#F8FAFC]"
                        >
                          Join
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <select
                        value={apt.status}
                        onChange={(e) =>
                          updateAppointmentStatus(apt.id, e.target.value as typeof apt.status)
                        }
                        className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-1 text-[11px] text-[#0F172A]"
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="Completed">Completed</option>
                        <option value="Canceled">Canceled</option>
                      </select>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      {/* New Lead Modal */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md glass-surface rounded-[24px] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
              <h2 className="text-[14px] font-semibold text-[#0F172A]">New Lead</h2>
              <button type="button" onClick={() => setNewOpen(false)} className="text-[#64748B] hover:text-[#0F172A]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="space-y-3 p-5">
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Business name *"
                className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[13px] text-[#0F172A]"
              />
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact name"
                className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[13px] text-[#0F172A]"
              />
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Niche (e.g. Roofing)"
                className="w-full rounded border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2 text-[13px] text-[#0F172A]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as LeadSource)}
                  className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A]"
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={dealValue}
                  onChange={(e) => setDealValue(e.target.value)}
                  placeholder="Est. $/mo"
                  className="rounded border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-2 text-[12px] text-[#0F172A] tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-[#E5E7EB] pt-3">
                <button type="button" onClick={() => setNewOpen(false)} className="rounded border border-[#E5E7EB] px-3 py-1.5 text-[12px] text-[#334155]">
                  Cancel
                </button>
                <button type="submit" className="rounded bg-brand-navy px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm">
                  Add Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <LeadDetailDrawer
        leadId={selectedLeadId}
        state={state}
        onClose={() => setSelectedLeadId(null)}
        onUpdate={updateLead}
        onDelete={deleteLead}
        onLogActivity={logActivity}
        onBookAppointment={bookAppointment}
      />
    </div>
  )
}
