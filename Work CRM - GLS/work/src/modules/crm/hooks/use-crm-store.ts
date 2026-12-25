import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { useAuth } from '@/app/auth'
import { createInitialCrmState } from '@/data/crm-sample-data'
import {
  DEFAULT_CALL_SCRIPTS,
  type ActivityType,
  type Appointment,
  type CallScript,
  type ContactChannel,
  type CrmLead,
  type CrmStoreState,
  type LeadPriority,
  type LeadQualification,
  type LeadSource,
  type LeadStatus,
  type LeadTemperature,
  type OutreachActivity,
  type SavedLeadView,
} from '@/modules/crm/types/crm'
import { normalizeEmail, normalizePhone } from '@/modules/crm/lib/crm-utils'

const STORAGE_KEY = 'work_gls_crm_v2'
const SAVED_VIEWS_KEY = 'work_gls_crm_saved_views_v1'
const SCRIPTS_KEY = 'work_gls_crm_call_scripts_v2'

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function hydrateLead(partial: Partial<CrmLead> & Pick<CrmLead, 'id' | 'businessName'>): CrmLead {
  const now = new Date().toISOString()
  return {
    id: partial.id,
    businessName: partial.businessName,
    companyName: partial.companyName ?? partial.businessName,
    contactName: partial.contactName ?? '',
    niche: partial.niche ?? '',
    country: partial.country ?? 'USA',
    website: partial.website ?? '',
    email: partial.email ?? '',
    phone: partial.phone ?? '',
    phones: Array.isArray(partial.phones) ? partial.phones : [],
    emails: Array.isArray(partial.emails) ? partial.emails : [],
    source: partial.source ?? 'Cold Call',
    status: partial.status ?? 'New',
    temperature: partial.temperature ?? 'Warm',
    qualification: partial.qualification ?? 'Unqualified',
    priority: partial.priority ?? 'Normal',
    attemptCount: Number(partial.attemptCount ?? 0),
    doNotCall: Boolean(partial.doNotCall),
    tags: Array.isArray(partial.tags) ? partial.tags : [],
    customFields: partial.customFields ?? {},
    dealValue: Number(partial.dealValue ?? 0),
    assignedTo: partial.assignedTo ?? 'Binayak',
    nextFollowUp: partial.nextFollowUp ?? '',
    lastContactAt: partial.lastContactAt ?? null,
    deletedAt: partial.deletedAt ?? null,
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  }
}

function loadLocalSavedViews(): SavedLeadView[] {
  try {
    const raw = window.localStorage.getItem(SAVED_VIEWS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as SavedLeadView[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Ignore
  }
  return []
}

function loadLocalScripts(): CallScript[] {
  try {
    const raw = window.localStorage.getItem(SCRIPTS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CallScript[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // Ignore
  }
  return DEFAULT_CALL_SCRIPTS
}

function loadLocalState(): CrmStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CrmStoreState
      if (parsed && Array.isArray(parsed.leads)) {
        return {
          leads: parsed.leads.map((l) => hydrateLead(l)),
          activities: parsed.activities ?? [],
          appointments: parsed.appointments ?? [],
          callScripts: parsed.callScripts?.length ? parsed.callScripts : loadLocalScripts(),
          savedViews: parsed.savedViews ?? loadLocalSavedViews(),
        }
      }
    }
  } catch {
    // Fallback
  }
  const seed = createInitialCrmState()
  return {
    leads: seed.leads.map((l) => hydrateLead(l as Partial<CrmLead> & Pick<CrmLead, 'id' | 'businessName'>)),
    activities: seed.activities,
    appointments: seed.appointments,
    callScripts: loadLocalScripts(),
    savedViews: loadLocalSavedViews(),
  }
}

export interface CreateLeadInput {
  businessName: string
  companyName?: string
  contactName: string
  niche: string
  country: string
  website?: string
  email?: string
  phone?: string
  phones?: ContactChannel[]
  emails?: ContactChannel[]
  source: LeadSource
  status?: LeadStatus
  temperature?: LeadTemperature
  qualification?: LeadQualification
  priority?: LeadPriority
  tags?: string[]
  dealValue: number
  assignedTo: string
  nextFollowUp?: string
  doNotCall?: boolean
}

function mapDbLead(r: Record<string, unknown>): CrmLead {
  return hydrateLead({
    id: String(r.id),
    businessName: String(r.business_name ?? ''),
    companyName: String(r.company_name ?? r.business_name ?? ''),
    contactName: String(r.contact_name ?? ''),
    niche: String(r.niche ?? ''),
    country: String(r.country ?? 'USA'),
    website: String(r.website ?? ''),
    email: String(r.email ?? ''),
    phone: String(r.phone ?? ''),
    phones: Array.isArray(r.phones) ? (r.phones as ContactChannel[]) : [],
    emails: Array.isArray(r.emails) ? (r.emails as ContactChannel[]) : [],
    source: (r.source as LeadSource) ?? 'Cold Call',
    status: (r.status as LeadStatus) ?? 'New',
    temperature: (r.temperature as LeadTemperature) ?? 'Warm',
    qualification: (r.qualification as LeadQualification) ?? 'Unqualified',
    priority: (r.priority as LeadPriority) ?? 'Normal',
    attemptCount: Number(r.attempt_count ?? 0),
    doNotCall: Boolean(r.do_not_call ?? false),
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    customFields: (r.custom_fields as Record<string, string>) ?? {},
    dealValue: Number(r.deal_value ?? 0),
    assignedTo: 'Binayak',
    nextFollowUp: r.next_follow_up ? String(r.next_follow_up).slice(0, 10) : '',
    lastContactAt: r.last_contact_at ? String(r.last_contact_at) : null,
    deletedAt: r.deleted_at ? String(r.deleted_at) : null,
    createdAt: String(r.created_at ?? new Date().toISOString()),
    updatedAt: String(r.updated_at ?? new Date().toISOString()),
  })
}

function mapDbActivity(r: Record<string, unknown>): OutreachActivity {
  return {
    id: String(r.id),
    leadId: String(r.lead_id),
    type: (r.type as ActivityType) ?? 'Cold Call',
    direction: r.direction === 'Inbound' ? 'Inbound' : 'Outbound',
    outcome: String(r.outcome ?? ''),
    notes: String(r.notes ?? ''),
    performedBy: 'Binayak',
    occurredAt: String(r.occurred_at ?? new Date().toISOString()),
    nextFollowUp: r.next_follow_up ? String(r.next_follow_up).slice(0, 10) : null,
    durationSeconds: r.duration_seconds !== undefined && r.duration_seconds !== null ? Number(r.duration_seconds) : null,
    scriptId: r.script_id ? String(r.script_id) : null,
  }
}

function mapDbAppointment(r: Record<string, unknown>): Appointment {
  return {
    id: String(r.id),
    leadId: String(r.lead_id),
    scheduledAt: String(r.scheduled_at ?? '').slice(0, 16),
    status: (r.status as Appointment['status']) ?? 'Scheduled',
    meetingUrl: String(r.meeting_url ?? ''),
    notes: String(r.notes ?? ''),
    assignedTo: 'Binayak',
    deletedAt: r.deleted_at ? String(r.deleted_at) : null,
  }
}

export function useCrmStore() {
  const { user } = useAuth()
  const [state, setState] = useState<CrmStoreState>(loadLocalState)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [isLiveSupabase, setIsLiveSupabase] = useState(false)
  const [loading, setLoading] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [hasPhase1Columns, setHasPhase1Columns] = useState(true)

  useEffect(() => {
    if (isLiveSupabase) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore
    }
  }, [state, isLiveSupabase])

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(state.savedViews))
      window.localStorage.setItem(SCRIPTS_KEY, JSON.stringify(state.callScripts))
    } catch {
      // Ignore
    }
  }, [state.savedViews, state.callScripts])

  useEffect(() => {
    let active = true
    if (!user?.id) {
      setIsLiveSupabase(false)
      setWorkspaceId(null)
      setSyncError(null)
      setState(loadLocalState())
      return
    }

    ;(async () => {
      setLoading(true)
      try {
        const wsId = await getActiveWorkspaceId(user.id)
        if (!active) return
        if (!wsId) {
          setSyncError('No active workspace found for your account.')
          return
        }

        const [leadRes, actRes, aptRes] = await Promise.all([
          supabase.from('leads').select('*').eq('workspace_id', wsId).order('created_at', { ascending: false }),
          supabase.from('outreach_activities').select('*').eq('workspace_id', wsId).order('occurred_at', { ascending: false }),
          supabase.from('appointments').select('*').eq('workspace_id', wsId).order('scheduled_at', { ascending: false }),
        ])

        if (!active) return
        if (leadRes.error) throw leadRes.error
        if (actRes.error) throw actRes.error
        if (aptRes.error) throw aptRes.error

        const sampleRow = (leadRes.data ?? [])[0] as Record<string, unknown> | undefined
        const p1Available = !sampleRow || 'do_not_call' in sampleRow
        setHasPhase1Columns(p1Available)

        // Optional load of call_scripts & saved_views if Phase 1 migration is applied
        let scripts = loadLocalScripts()
        let views = loadLocalSavedViews()
        try {
          const [scrRes, viewRes] = await Promise.all([
            supabase.from('call_scripts').select('*').eq('workspace_id', wsId).order('created_at', { ascending: true }),
            supabase.from('saved_views').select('*').eq('workspace_id', wsId).eq('module', 'leads').order('created_at', { ascending: true }),
          ])
          if (!scrRes.error && scrRes.data && scrRes.data.length > 0) {
            scripts = scrRes.data.map((s) => ({
              id: String(s.id),
              title: String(s.title ?? ''),
              category: String(s.category ?? 'Cold Call'),
              body: String(s.body ?? ''),
              isDefault: Boolean(s.is_default),
            }))
          }
          if (!viewRes.error && viewRes.data) {
            views = viewRes.data.map((v) => ({
              id: String(v.id),
              name: String(v.name ?? 'View'),
              ...(typeof v.config === 'object' && v.config ? (v.config as Record<string, unknown>) : {}),
            })) as SavedLeadView[]
          }
        } catch {
          // Phase 1 tables not migrated yet — gracefully fall back to local views/scripts
        }

        setWorkspaceId(wsId)
        setIsLiveSupabase(true)
        setSyncError(null)
        setState({
          leads: (leadRes.data ?? []).map((r) => mapDbLead(r as Record<string, unknown>)),
          activities: (actRes.data ?? []).map((r) => mapDbActivity(r as Record<string, unknown>)),
          appointments: (aptRes.data ?? []).map((r) => mapDbAppointment(r as Record<string, unknown>)),
          callScripts: scripts,
          savedViews: views,
        })
      } catch (err) {
        if (!active) return
        setSyncError(err instanceof Error ? err.message : 'Failed to load CRM from Supabase.')
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [user?.id])

  const createLead = useCallback(
    (input: CreateLeadInput): CrmLead => {
      const now = new Date().toISOString()
      const tempLead = hydrateLead({
        id: makeId('ld'),
        businessName: input.businessName.trim(),
        companyName: (input.companyName ?? input.businessName).trim(),
        contactName: input.contactName.trim(),
        niche: input.niche.trim(),
        country: input.country.trim() || 'USA',
        website: (input.website ?? '').trim(),
        email: (input.email ?? '').trim(),
        phone: (input.phone ?? '').trim(),
        phones: input.phones ?? [],
        emails: input.emails ?? [],
        source: input.source,
        status: input.status ?? 'New',
        temperature: input.temperature ?? 'Warm',
        qualification: input.qualification ?? 'Unqualified',
        priority: input.priority ?? 'Normal',
        tags: input.tags ?? [],
        dealValue: Number(input.dealValue) || 0,
        assignedTo: input.assignedTo || 'Binayak',
        nextFollowUp: input.nextFollowUp ?? '',
        doNotCall: Boolean(input.doNotCall),
        createdAt: now,
        updatedAt: now,
      })
      setState((prev) => ({ ...prev, leads: [tempLead, ...prev.leads] }))

      if (isLiveSupabase && workspaceId && user?.id) {
        const basePayload: Record<string, unknown> = {
          workspace_id: workspaceId,
          business_name: tempLead.businessName,
          contact_name: tempLead.contactName,
          niche: tempLead.niche,
          country: tempLead.country,
          website: tempLead.website,
          email: tempLead.email,
          phone: tempLead.phone,
          source: tempLead.source,
          status: tempLead.status,
          deal_value: tempLead.dealValue,
          assigned_to: user.id,
          next_follow_up: tempLead.nextFollowUp || null,
        }
        if (hasPhase1Columns) {
          Object.assign(basePayload, {
            company_name: tempLead.companyName,
            phones: tempLead.phones,
            emails: tempLead.emails,
            temperature: tempLead.temperature,
            qualification: tempLead.qualification,
            priority: tempLead.priority,
            tags: tempLead.tags,
            do_not_call: tempLead.doNotCall,
          })
        }

        void supabase
          .from('leads')
          .insert(basePayload)
          .select('*')
          .single()
          .then(({ data, error }) => {
            if (error) {
              setSyncError(`Create lead failed: ${error.message}`)
              setState((prev) => ({
                ...prev,
                leads: prev.leads.filter((l) => l.id !== tempLead.id),
              }))
              return
            }
            if (data) {
              const saved = mapDbLead(data as Record<string, unknown>)
              setState((prev) => ({
                ...prev,
                leads: prev.leads.map((l) => (l.id === tempLead.id ? saved : l)),
              }))
            }
          })
      }
      return tempLead
    },
    [isLiveSupabase, workspaceId, user?.id, hasPhase1Columns],
  )

  const bulkImportLeads = useCallback(
    async (
      inputs: CreateLeadInput[],
      duplicateMode: 'skip' | 'update' | 'create',
    ): Promise<{ created: number; updated: number; skipped: number }> => {
      let created = 0
      let updated = 0
      let skipped = 0

      for (const inp of inputs) {
        const normPhone = normalizePhone(inp.phone ?? '')
        const normEmail = normalizeEmail(inp.email ?? '')
        const existing = state.leads.find(
          (l) =>
            !l.deletedAt &&
            ((normPhone.length >= 7 && normalizePhone(l.phone) === normPhone) ||
              (normEmail.includes('@') && normalizeEmail(l.email) === normEmail)),
        )

        if (existing) {
          if (duplicateMode === 'skip') {
            skipped += 1
            continue
          }
          if (duplicateMode === 'update') {
            const mergedTags = Array.from(new Set([...existing.tags, ...(inp.tags ?? [])]))
            setState((prev) => ({
              ...prev,
              leads: prev.leads.map((l) =>
                l.id === existing.id
                  ? {
                      ...l,
                      contactName: inp.contactName || l.contactName,
                      niche: inp.niche || l.niche,
                      country: inp.country || l.country,
                      website: inp.website || l.website,
                      tags: mergedTags,
                      updatedAt: new Date().toISOString(),
                    }
                  : l,
              ),
            }))
            updated += 1
            continue
          }
        }
        createLead(inp)
        created += 1
      }
      return { created, updated, skipped }
    },
    [state.leads, createLead],
  )

  const updateLead = useCallback(
    (id: string, patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>) => {
      const now = new Date().toISOString()
      const previous = state.leads.find((l) => l.id === id)
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: now } : l)),
      }))
      if (isLiveSupabase && workspaceId) {
        const dbPatch: Record<string, unknown> = {}
        if (patch.businessName !== undefined) dbPatch.business_name = patch.businessName
        if (patch.contactName !== undefined) dbPatch.contact_name = patch.contactName
        if (patch.niche !== undefined) dbPatch.niche = patch.niche
        if (patch.country !== undefined) dbPatch.country = patch.country
        if (patch.website !== undefined) dbPatch.website = patch.website
        if (patch.email !== undefined) dbPatch.email = patch.email
        if (patch.phone !== undefined) dbPatch.phone = patch.phone
        if (patch.source !== undefined) dbPatch.source = patch.source
        if (patch.status !== undefined) dbPatch.status = patch.status
        if (patch.dealValue !== undefined) dbPatch.deal_value = patch.dealValue
        if (patch.nextFollowUp !== undefined) dbPatch.next_follow_up = patch.nextFollowUp || null

        if (hasPhase1Columns) {
          if (patch.companyName !== undefined) dbPatch.company_name = patch.companyName
          if (patch.phones !== undefined) dbPatch.phones = patch.phones
          if (patch.emails !== undefined) dbPatch.emails = patch.emails
          if (patch.temperature !== undefined) dbPatch.temperature = patch.temperature
          if (patch.qualification !== undefined) dbPatch.qualification = patch.qualification
          if (patch.priority !== undefined) dbPatch.priority = patch.priority
          if (patch.attemptCount !== undefined) dbPatch.attempt_count = patch.attemptCount
          if (patch.doNotCall !== undefined) dbPatch.do_not_call = patch.doNotCall
          if (patch.tags !== undefined) dbPatch.tags = patch.tags
          if (patch.customFields !== undefined) dbPatch.custom_fields = patch.customFields
          if (patch.lastContactAt !== undefined) dbPatch.last_contact_at = patch.lastContactAt
          if (patch.deletedAt !== undefined) dbPatch.deleted_at = patch.deletedAt
        }

        if (Object.keys(dbPatch).length === 0) return

        void supabase
          .from('leads')
          .update(dbPatch)
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error
                  ? `Update lead failed: ${error.message}`
                  : 'Update lead failed: no rows modified (permission denied or lead missing).',
              )
              if (previous) {
                setState((prev) => ({
                  ...prev,
                  leads: prev.leads.map((l) => (l.id === id ? previous : l)),
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.leads, isLiveSupabase, workspaceId, hasPhase1Columns],
  )

  const moveLeadStatus = useCallback(
    (id: string, status: LeadStatus) => {
      updateLead(id, { status })
    },
    [updateLead],
  )

  const bulkUpdateLeads = useCallback(
    (ids: string[], patch: Partial<Omit<CrmLead, 'id' | 'createdAt'>>, addTag?: string) => {
      const idSet = new Set(ids)
      for (const lead of state.leads) {
        if (!idSet.has(lead.id)) continue
        const nextPatch = { ...patch }
        if (addTag?.trim()) {
          nextPatch.tags = Array.from(new Set([...lead.tags, addTag.trim()]))
        }
        updateLead(lead.id, nextPatch)
      }
    },
    [state.leads, updateLead],
  )

  const softDeleteLead = useCallback(
    (id: string) => {
      updateLead(id, { deletedAt: new Date().toISOString() })
    },
    [updateLead],
  )

  const restoreLead = useCallback(
    (id: string) => {
      updateLead(id, { deletedAt: null })
    },
    [updateLead],
  )

  const deleteLead = useCallback(
    (id: string) => {
      const previousLead = state.leads.find((l) => l.id === id)
      const previousActivities = state.activities.filter((a) => a.leadId === id)
      const previousAppointments = state.appointments.filter((a) => a.leadId === id)
      setState((prev) => ({
        leads: prev.leads.filter((l) => l.id !== id),
        activities: prev.activities.filter((a) => a.leadId !== id),
        appointments: prev.appointments.filter((a) => a.leadId !== id),
        callScripts: prev.callScripts,
        savedViews: prev.savedViews,
      }))
      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('leads')
          .delete()
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error
                  ? `Delete lead failed: ${error.message}`
                  : 'Delete lead failed: no rows removed (permission denied or lead missing).',
              )
              if (previousLead) {
                setState((prev) => ({
                  ...prev,
                  leads: [previousLead, ...prev.leads],
                  activities: [...previousActivities, ...prev.activities],
                  appointments: [...previousAppointments, ...prev.appointments],
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.leads, state.activities, state.appointments, isLiveSupabase, workspaceId],
  )

  const mergeLeads = useCallback(
    async (primaryId: string, duplicateIds: string[]) => {
      const primary = state.leads.find((l) => l.id === primaryId)
      if (!primary) return
      const dupes = state.leads.filter((l) => duplicateIds.includes(l.id) && l.id !== primaryId)
      if (dupes.length === 0) return

      const mergedTags = Array.from(new Set([...primary.tags, ...dupes.flatMap((d) => d.tags)]))
      const mergedPhones: ContactChannel[] = [
        ...primary.phones,
        ...dupes
          .filter((d) => d.phone && normalizePhone(d.phone) !== normalizePhone(primary.phone))
          .map((d) => ({ label: 'Merged', value: d.phone })),
      ]
      const mergedEmails: ContactChannel[] = [
        ...primary.emails,
        ...dupes
          .filter((d) => d.email && normalizeEmail(d.email) !== normalizeEmail(primary.email))
          .map((d) => ({ label: 'Merged', value: d.email })),
      ]
      const totalAttempts = primary.attemptCount + dupes.reduce((sum, d) => sum + d.attemptCount, 0)
      const anyDnc = primary.doNotCall || dupes.some((d) => d.doNotCall)

      updateLead(primaryId, {
        tags: mergedTags,
        phones: mergedPhones,
        emails: mergedEmails,
        attemptCount: totalAttempts,
        doNotCall: anyDnc,
        dealValue: Math.max(primary.dealValue, ...dupes.map((d) => d.dealValue)),
      })

      // Move activities & appointments in local state
      const dupeSet = new Set(dupes.map((d) => d.id))
      setState((prev) => ({
        ...prev,
        activities: prev.activities.map((a) => (dupeSet.has(a.leadId) ? { ...a, leadId: primaryId } : a)),
        appointments: prev.appointments.map((a) => (dupeSet.has(a.leadId) ? { ...a, leadId: primaryId } : a)),
      }))

      // Re-parent in Supabase before soft-deleting duplicates
      if (isLiveSupabase && workspaceId) {
        for (const d of dupes) {
          await supabase
            .from('outreach_activities')
            .update({ lead_id: primaryId })
            .eq('lead_id', d.id)
            .eq('workspace_id', workspaceId)
          await supabase
            .from('appointments')
            .update({ lead_id: primaryId })
            .eq('lead_id', d.id)
            .eq('workspace_id', workspaceId)
        }
      }

      for (const d of dupes) {
        softDeleteLead(d.id)
      }
    },
    [state.leads, updateLead, softDeleteLead, isLiveSupabase, workspaceId],
  )

  const logActivity = useCallback(
    (input: {
      leadId: string
      type: ActivityType
      outcome: string
      notes: string
      nextFollowUp: string
      performedBy?: string
      scriptId?: string | null
      createFollowUpTask?: boolean
    }) => {
      const now = new Date().toISOString()
      const lead = state.leads.find((l) => l.id === input.leadId)
      const isCall = input.type === 'Cold Call'
      const isDncOutcome = input.outcome === 'Do Not Call'
      const nextAttempts = lead ? lead.attemptCount + (isCall ? 1 : 0) : 0
      const nextStatus: LeadStatus =
        input.outcome === 'Meeting Booked'
          ? 'Qualified'
          : lead?.status === 'New'
            ? 'Contacted'
            : lead?.status ?? 'Contacted'
      const nextTemp: LeadTemperature | undefined =
        input.outcome === 'Interested' || input.outcome === 'Meeting Booked'
          ? 'Hot'
          : input.outcome === 'Not Interested' || isDncOutcome
            ? 'Cold'
            : undefined

      const newActivity: OutreachActivity = {
        id: makeId('act'),
        leadId: input.leadId,
        type: input.type,
        direction: 'Outbound',
        outcome: input.outcome.trim() || 'Logged',
        notes: input.notes.trim(),
        performedBy: input.performedBy ?? 'Binayak',
        occurredAt: now,
        nextFollowUp: input.nextFollowUp || null,
        scriptId: input.scriptId ?? null,
      }

      setState((prev) => ({
        ...prev,
        activities: [newActivity, ...prev.activities],
        leads: prev.leads.map((l) =>
          l.id === input.leadId
            ? {
                ...l,
                attemptCount: nextAttempts,
                lastContactAt: now,
                nextFollowUp: isDncOutcome ? '' : input.nextFollowUp || l.nextFollowUp,
                status: nextStatus,
                temperature: nextTemp ?? l.temperature,
                doNotCall: isDncOutcome ? true : l.doNotCall,
                updatedAt: now,
              }
            : l,
        ),
      }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('outreach_activities')
          .insert({
            workspace_id: workspaceId,
            lead_id: input.leadId,
            type: input.type,
            direction: 'Outbound',
            outcome: newActivity.outcome,
            notes: newActivity.notes,
            performed_by: user.id,
            next_follow_up: isDncOutcome ? null : input.nextFollowUp || null,
            ...(hasPhase1Columns && newActivity.scriptId ? { script_id: newActivity.scriptId } : {}),
          })
          .then(({ error }) => {
            if (error) setSyncError(`Log activity failed: ${error.message}`)
          })

        // Persist updated lead counters/status
        updateLead(input.leadId, {
          status: nextStatus,
          nextFollowUp: isDncOutcome ? '' : input.nextFollowUp || lead?.nextFollowUp || '',
          ...(hasPhase1Columns
            ? {
                attemptCount: nextAttempts,
                lastContactAt: now,
                doNotCall: isDncOutcome ? true : lead?.doNotCall ?? false,
                ...(nextTemp ? { temperature: nextTemp } : {}),
              }
            : {}),
        })

        // Optionally create a real follow-up task in public.tasks linked via task_links
        if (input.createFollowUpTask !== false && input.nextFollowUp && !isDncOutcome && lead) {
          void supabase
            .from('tasks')
            .insert({
              workspace_id: workspaceId,
              title: `Follow up: ${lead.businessName}${lead.contactName ? ` (${lead.contactName})` : ''}`,
              description: `${input.type} outcome: ${newActivity.outcome}\n${newActivity.notes}`.trim(),
              status: 'todo',
              priority: input.outcome === 'Interested' || input.outcome === 'Callback' ? 'High' : 'Normal',
              assigned_to: user.id,
              created_by: user.id,
              due_date: input.nextFollowUp,
              source: 'crm_followup',
            })
            .select('id')
            .single()
            .then(({ data: taskData }) => {
              if (taskData?.id) {
                void supabase.from('task_links').insert({
                  workspace_id: workspaceId,
                  task_id: taskData.id,
                  entity_type: 'lead',
                  entity_id: lead.id,
                })
              }
            })
        }
      }
    },
    [state.leads, isLiveSupabase, workspaceId, user?.id, hasPhase1Columns, updateLead],
  )

  const bookAppointment = useCallback(
    (input: {
      leadId: string
      scheduledAt: string
      meetingUrl: string
      notes: string
      assignedTo: string
    }): Appointment => {
      const tempApt: Appointment = {
        id: makeId('apt'),
        leadId: input.leadId,
        scheduledAt: input.scheduledAt,
        status: 'Scheduled',
        meetingUrl: input.meetingUrl.trim(),
        notes: input.notes.trim(),
        assignedTo: input.assignedTo,
      }
      setState((prev) => ({ ...prev, appointments: [tempApt, ...prev.appointments] }))
      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('appointments')
          .insert({
            workspace_id: workspaceId,
            lead_id: input.leadId,
            scheduled_at: new Date(input.scheduledAt).toISOString(),
            status: 'Scheduled',
            meeting_url: tempApt.meetingUrl,
            notes: tempApt.notes,
            assigned_to: user.id,
          })
          .then(({ error }) => {
            if (error) {
              setSyncError(`Book appointment failed: ${error.message}`)
              setState((prev) => ({
                ...prev,
                appointments: prev.appointments.filter((a) => a.id !== tempApt.id),
              }))
            }
          })
      }
      return tempApt
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const updateAppointmentStatus = useCallback(
    (id: string, status: Appointment['status']) => {
      const previous = state.appointments.find((a) => a.id === id)
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
      }))
      if (isLiveSupabase && workspaceId) {
        void supabase
          .from('appointments')
          .update({ status })
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error
                  ? `Update appointment failed: ${error.message}`
                  : 'Update appointment failed: no rows modified.',
              )
              if (previous) {
                setState((prev) => ({
                  ...prev,
                  appointments: prev.appointments.map((a) => (a.id === id ? previous : a)),
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.appointments, isLiveSupabase, workspaceId],
  )

  const saveView = useCallback(
    (view: Omit<SavedLeadView, 'id'>) => {
      const created: SavedLeadView = { id: makeId('view'), ...view }
      setState((prev) => ({ ...prev, savedViews: [...prev.savedViews, created] }))
      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase.from('saved_views').insert({
          workspace_id: workspaceId,
          module: 'leads',
          name: created.name,
          config: {
            search: created.search,
            statusFilter: created.statusFilter,
            tempFilter: created.tempFilter,
            sourceFilter: created.sourceFilter,
            tagFilter: created.tagFilter,
            hiddenColumns: created.hiddenColumns,
          },
          created_by: user.id,
        })
      }
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const deleteView = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, savedViews: prev.savedViews.filter((v) => v.id !== id) }))
      if (isLiveSupabase && workspaceId) {
        void supabase.from('saved_views').delete().eq('id', id).eq('workspace_id', workspaceId)
      }
    },
    [isLiveSupabase, workspaceId],
  )

  const saveCallScript = useCallback(
    (script: Omit<CallScript, 'id'>) => {
      const created: CallScript = { id: makeId('scr'), ...script }
      setState((prev) => ({ ...prev, callScripts: [...prev.callScripts, created] }))
      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase.from('call_scripts').insert({
          workspace_id: workspaceId,
          title: created.title,
          category: created.category,
          body: created.body,
          is_default: created.isDefault,
          created_by: user.id,
        })
      }
    },
    [isLiveSupabase, workspaceId, user?.id],
  )

  const deleteCallScript = useCallback(
    (id: string) => {
      const previous = state.callScripts.find((s) => s.id === id)
      setState((prev) => ({
        ...prev,
        callScripts: prev.callScripts.filter((s) => s.id !== id),
      }))
      if (isLiveSupabase && workspaceId && !id.startsWith('scr-')) {
        void supabase
          .from('call_scripts')
          .delete()
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error
                  ? `Delete script failed: ${error.message}`
                  : 'Delete script failed: no rows removed.',
              )
              if (previous) {
                setState((prev) => ({
                  ...prev,
                  callScripts: [...prev.callScripts, previous],
                }))
              }
            } else {
              setSyncError(null)
            }
          })
      }
    },
    [state.callScripts, isLiveSupabase, workspaceId],
  )

  const resetDemoData = useCallback(() => {
    if (isLiveSupabase) return
    setState(loadLocalState())
  }, [isLiveSupabase])

  return {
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
    resetDemoData,
  }
}
