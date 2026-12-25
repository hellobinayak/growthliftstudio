import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { format } from 'date-fns'
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { UndoToastStack, type UndoToastItem } from '@/components/ui/undo-toast'
import { useCrmStore } from '@/modules/crm/hooks/use-crm-store'
import { ColdCallQueue } from '@/modules/crm/components/cold-call-queue'
import { CallScriptsPanel } from '@/modules/crm/components/call-scripts-panel'
import { LeadGrid } from '@/modules/crm/components/lead-grid'
import { LeadImportModal } from '@/modules/crm/components/lead-import-modal'
import { LeadMergeModal } from '@/modules/crm/components/lead-merge-modal'
import { LeadDetailDrawer } from '@/modules/crm/components/lead-detail-drawer'
import {
  LEAD_STAGES,
  LEAD_STATUS_META,
  type CrmTab,
  type LeadSource,
  type LeadStatus,
} from '@/modules/crm/types/crm'

const SOURCES: LeadSource[] = [
  'Cold Call',
  'Instagram',
  'Facebook',
  'LinkedIn',
  'Website',
  'Referral',
]

export const CrmStudioPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    state,
    isLiveSupabase,
    loading,
    syncError,
    hasPhase1Columns,
    createLead,
    bulkImportLeads,
    updateLead,
    bulkUpdateLeads,
    moveLeadStatus,
    softDeleteLead,
    restoreLead,
    deleteLead,
    mergeLeads,
    logActivity,
    bookAppointment,
    updateAppointmentStatus,
    saveView,
    deleteView,
    saveCallScript,
    deleteCallScript,
  } = useCrmStore()

  const [tab, setTab] = React.useState<CrmTab>('queue')
  const [selectedScriptId, setSelectedScriptId] = React.useState(state.callScripts[0]?.id ?? '')
  const [draggingId, setDraggingId] = React.useState<string | null>(null)
  const [newOpen, setNewOpen] = React.useState(false)
  const [importOpen, setImportOpen] = React.useState(false)
  const [mergeOpen, setMergeOpen] = React.useState(false)
  const [toasts, setToasts] = React.useState<UndoToastItem[]>([])

  const [businessName, setBusinessName] = React.useState('')
  const [contactName, setContactName] = React.useState('')
  const [niche, setNiche] = React.useState('')
  const [country, setCountry] = React.useState('USA')
  const [email, setEmail] = React.useState('')
  const [phone, setPhone] = React.useState('')
  const [source, setSource] = React.useState<LeadSource>('Cold Call')
  const [dealValue, setDealValue] = React.useState('1500')

  const selectedLeadId = searchParams.get('lead')
  const activeLeads = React.useMemo(
    () => state.leads.filter((l) => !l.deletedAt),
    [state.leads],
  )
  const trashedLeads = React.useMemo(
    () => state.leads.filter((l) => Boolean(l.deletedAt)),
    [state.leads],
  )

  const selectedIndex = activeLeads.findIndex((l) => l.id === selectedLeadId)
  const selectedLead = selectedIndex >= 0 ? activeLeads[selectedIndex] : null

  const pushToast = React.useCallback((toast: Omit<UndoToastItem, 'id'>) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
    setToasts((prev) => [...prev, { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 6000)
  }, [])

  const openLead = (id: string) => {
    const next = new URLSearchParams(searchParams)
    next.set('lead', id)
    setSearchParams(next, { replace: false })
  }

  const closeLead = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('lead')
    setSearchParams(next, { replace: true })
  }

  const handleSoftDelete = (id: string) => {
    const lead = state.leads.find((l) => l.id === id)
    softDeleteLead(id)
    pushToast({
      message: `Moved "${lead?.businessName ?? 'lead'}" to Trash`,
      onUndo: () => restoreLead(id),
    })
  }

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault()
    if (!businessName.trim()) return
    const created = createLead({
      businessName,
      contactName,
      niche,
      country,
      email,
      phone,
      source,
      dealValue: Number(dealValue) || 0,
      assignedTo: 'Binayak',
    })
    setBusinessName('')
    setContactName('')
    setNiche('')
    setEmail('')
    setPhone('')
    setNewOpen(false)
    pushToast({ message: `Created "${created.businessName}"`, tone: 'success' })
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <header className="sticky top-0 z-20 mx-4 mt-4 glass-surface rounded-[26px] px-5 pt-3.5 pb-2.5 md:mx-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-[18px] font-bold tracking-tight text-brand-navy">
              CRM & Outreach
            </h1>
            <span className="hidden h-3.5 w-px bg-zinc-200 sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] text-zinc-500 sm:inline">
              Cold Calling, Lead Grid & Pipeline
            </span>
            {isLiveSupabase && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                Live · Supabase
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-navy px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-brand-navy/90"
          >
            <Plus className="h-3.5 w-3.5" />
            New Lead
          </button>
        </div>

        <nav aria-label="CRM sections" className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'queue', label: 'Cold Call Queue' },
              { id: 'scripts', label: `Scripts (${state.callScripts.length})` },
              { id: 'leads', label: `Leads Grid (${activeLeads.length})` },
              { id: 'pipeline', label: 'Pipeline' },
              { id: 'appointments', label: `Appointments (${state.appointments.length})` },
              { id: 'trash', label: `Trash (${trashedLeads.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'mb-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all',
                tab === item.id
                  ? 'bg-brand-navy text-white shadow-sm'
                  : 'text-zinc-600 hover:bg-white/75 hover:text-brand-navy',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto w-full max-w-[1400px] flex-1 space-y-4 px-4 py-5 md:px-6">
        {syncError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-[12px] font-medium text-rose-700 ring-1 ring-rose-200/80"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {syncError}
          </div>
        )}

        {isLiveSupabase && !hasPhase1Columns && (
          <div className="flex items-start gap-2 rounded-2xl bg-amber-50/90 px-4 py-2.5 text-[12px] font-medium text-amber-900 ring-1 ring-amber-200/80">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              Phase 1 database columns (DNC, temperature, tags, attempt count, Trash) are not applied on Supabase yet. Run <code className="font-mono">supabase/migrations/20261225000001_phase1_crm_foundations.sql</code> to persist all new fields permanently.
            </div>
          </div>
        )}

        {loading ? (
          <div className="glass-surface rounded-[24px] p-10 text-center text-[13px] text-zinc-500">
            Loading CRM data...
          </div>
        ) : tab === 'queue' ? (
          <ColdCallQueue
            leads={state.leads}
            activities={state.activities}
            scripts={state.callScripts}
            onOpenLead={openLead}
            onLogActivity={logActivity}
            onSaveScript={saveCallScript}
            onDeleteScript={deleteCallScript}
          />
        ) : tab === 'scripts' ? (
          <CallScriptsPanel
            scripts={state.callScripts}
            activities={state.activities}
            selectedScriptId={selectedScriptId}
            onSelectScript={setSelectedScriptId}
            onSaveScript={saveCallScript}
            onDeleteScript={deleteCallScript}
          />
        ) : tab === 'leads' ? (
          <LeadGrid
            leads={state.leads}
            savedViews={state.savedViews}
            onSelectLead={openLead}
            onUpdateLead={updateLead}
            onBulkUpdate={bulkUpdateLeads}
            onSoftDelete={handleSoftDelete}
            onOpenImport={() => setImportOpen(true)}
            onOpenMerge={() => setMergeOpen(true)}
            onSaveView={saveView}
            onDeleteView={deleteView}
          />
        ) : tab === 'pipeline' ? (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {LEAD_STAGES.map((stage) => {
              const stageLeads = activeLeads.filter((l) => l.status === stage)
              const total = stageLeads.reduce((s, l) => s + l.dealValue, 0)
              return (
                <div
                  key={stage}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggingId) moveLeadStatus(draggingId, stage as LeadStatus)
                    setDraggingId(null)
                  }}
                  className="glass-surface flex min-h-[420px] w-[265px] shrink-0 flex-col rounded-[24px] p-3"
                >
                  <div className="mb-2.5 flex items-center justify-between px-1">
                    <span className="flex items-center gap-1.5 text-[12px] font-bold text-brand-navy">
                      <span className={cn('h-2 w-2 rounded-full', LEAD_STATUS_META[stage].dot)} />
                      {stage} ({stageLeads.length})
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-500 tabular-nums">
                      ${total.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex-1 space-y-2">
                    {stageLeads.map((lead) => (
                      <button
                        key={lead.id}
                        type="button"
                        draggable
                        onDragStart={() => setDraggingId(lead.id)}
                        onClick={() => openLead(lead.id)}
                        className="w-full rounded-2xl bg-white p-3 text-left shadow-xs ring-1 ring-zinc-200/70 transition-shadow hover:shadow-md"
                      >
                        <p className="truncate text-[13px] font-semibold text-brand-navy">
                          {lead.businessName}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                          {lead.contactName || lead.niche || lead.country}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="font-bold text-brand-navy tabular-nums">
                            ${lead.dealValue.toLocaleString()}
                          </span>
                          <span className="text-zinc-400">{lead.attemptCount} calls</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        ) : tab === 'appointments' ? (
          <Section title="Appointments" description="Booked discovery and strategy calls">
            <div className="glass-surface overflow-x-auto rounded-[24px]">
              <table className="w-full min-w-[640px] text-left text-[12px]">
                <thead className="border-b border-zinc-200/70 bg-white/60 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Date & Time</th>
                    <th className="px-3 py-3">Lead</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Link</th>
                    <th className="px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60">
                  {state.appointments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                        No appointments booked yet.
                      </td>
                    </tr>
                  ) : (
                    state.appointments.map((apt) => {
                      const lead = state.leads.find((l) => l.id === apt.leadId)
                      return (
                        <tr key={apt.id} className="hover:bg-white/60">
                          <td className="px-4 py-3 font-medium tabular-nums text-brand-navy">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                              {format(new Date(apt.scheduledAt), 'MMM d, yyyy · HH:mm')}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => lead && openLead(lead.id)}
                              className="font-semibold text-brand-navy hover:text-brand-cyan-ink"
                            >
                              {lead?.businessName ?? 'Unknown'}
                            </button>
                          </td>
                          <td className="px-3 py-3">
                            <select
                              value={apt.status}
                              onChange={(e) =>
                                updateAppointmentStatus(apt.id, e.target.value as 'Scheduled' | 'Completed' | 'Canceled')
                              }
                              className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold"
                            >
                              <option value="Scheduled">Scheduled</option>
                              <option value="Completed">Completed</option>
                              <option value="Canceled">Canceled</option>
                            </select>
                          </td>
                          <td className="px-3 py-3">
                            {apt.meetingUrl ? (
                              <a
                                href={apt.meetingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-brand-cyan-ink hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Join
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3 text-zinc-600">{apt.notes || '—'}</td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        ) : (
          <Section title="Trash" description="Recover soft-deleted leads or permanently delete them">
            <div className="glass-surface overflow-x-auto rounded-[24px]">
              <table className="w-full min-w-[580px] text-left text-[12px]">
                <thead className="border-b border-zinc-200/70 bg-white/60 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-3 py-3">Contact</th>
                    <th className="px-3 py-3">Deleted</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/60">
                  {trashedLeads.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                        Trash is empty.
                      </td>
                    </tr>
                  ) : (
                    trashedLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="px-4 py-3 font-semibold text-brand-navy">{lead.businessName}</td>
                        <td className="px-3 py-3 text-zinc-600">{lead.contactName || '—'}</td>
                        <td className="px-3 py-3 text-zinc-500 tabular-nums">
                          {lead.deletedAt ? format(new Date(lead.deletedAt), 'MMM d, HH:mm') : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => restoreLead(lead.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Restore
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Permanently delete "${lead.businessName}"? This cannot be undone.`)) {
                                  deleteLead(lead.id)
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete Forever
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        )}
      </div>

      {/* New Lead Modal */}
      {newOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/35 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="New Lead"
        >
          <form
            onSubmit={handleCreateLead}
            className="glass-surface w-full max-w-md space-y-3.5 rounded-[28px] bg-white/95 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-bold text-brand-navy">New Lead</h2>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Business / Company Name *"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-[13px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Contact Name"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px]"
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                type="email"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px]"
              />
              <input
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Niche / Industry"
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-[12px]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-[12px]"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Location"
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-[12px]"
              />
              <input
                type="number"
                value={dealValue}
                onChange={(e) => setDealValue(e.target.value)}
                placeholder="Value"
                className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-[12px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="rounded-full px-4 py-2 text-[12px] font-semibold text-zinc-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-brand-navy px-5 py-2 text-[12px] font-semibold text-white"
              >
                Create Lead
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Drawers & Wizards */}
      <LeadDetailDrawer
        lead={selectedLead}
        activities={state.activities.filter((a) => a.leadId === selectedLead?.id)}
        appointments={state.appointments.filter((a) => a.leadId === selectedLead?.id)}
        onClose={closeLead}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < activeLeads.length - 1}
        onPrev={() => selectedIndex > 0 && openLead(activeLeads[selectedIndex - 1].id)}
        onNext={() =>
          selectedIndex >= 0 &&
          selectedIndex < activeLeads.length - 1 &&
          openLead(activeLeads[selectedIndex + 1].id)
        }
        onUpdate={updateLead}
        onSoftDelete={handleSoftDelete}
        onLogActivity={logActivity}
        onBookAppointment={bookAppointment}
      />

      <LeadImportModal
        open={importOpen}
        existingLeads={state.leads}
        onClose={() => setImportOpen(false)}
        onImport={bulkImportLeads}
      />

      <LeadMergeModal
        open={mergeOpen}
        leads={state.leads}
        onClose={() => setMergeOpen(false)}
        onMerge={mergeLeads}
      />

      <UndoToastStack
        items={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}
