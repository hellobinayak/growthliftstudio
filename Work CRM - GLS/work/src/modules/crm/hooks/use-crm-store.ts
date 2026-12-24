import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/services/supabase/client'
import { getActiveWorkspaceId } from '@/services/supabase/workspace'
import { useAuth } from '@/app/auth'
import { createInitialCrmState } from '@/data/crm-sample-data'
import type {
  ActivityType,
  Appointment,
  CrmLead,
  CrmStoreState,
  LeadSource,
  LeadStatus,
  OutreachActivity,
} from '@/modules/crm/types/crm'

const STORAGE_KEY = 'work_gls_crm_v1'

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function loadLocalState(): CrmStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CrmStoreState
      if (parsed && Array.isArray(parsed.leads)) return parsed
    }
  } catch {
    // Fallback
  }
  return createInitialCrmState()
}

export interface CreateLeadInput {
  businessName: string
  contactName: string
  niche: string
  country: string
  website?: string
  email?: string
  phone?: string
  source: LeadSource
  dealValue: number
  assignedTo: string
}

function mapDbLead(r: Record<string, unknown>): CrmLead {
  return {
    id: String(r.id),
    businessName: String(r.business_name ?? ''),
    contactName: String(r.contact_name ?? ''),
    niche: String(r.niche ?? ''),
    country: String(r.country ?? 'USA'),
    website: String(r.website ?? ''),
    email: String(r.email ?? ''),
    phone: String(r.phone ?? ''),
    source: (r.source as LeadSource) ?? 'Cold Call',
    status: (r.status as LeadStatus) ?? 'New',
    dealValue: Number(r.deal_value ?? 0),
    assignedTo: 'Binayak',
    nextFollowUp: r.next_follow_up ? String(r.next_follow_up).slice(0, 10) : '',
    createdAt: String(r.created_at ?? new Date().toISOString()),
    updatedAt: String(r.updated_at ?? new Date().toISOString()),
  }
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
  }
}

export function useCrmStore() {
  const { user } = useAuth()
  const [state, setState] = useState<CrmStoreState>(loadLocalState)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [isLiveSupabase, setIsLiveSupabase] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)

  useEffect(() => {
    if (isLiveSupabase) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore
    }
  }, [state, isLiveSupabase])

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

        setWorkspaceId(wsId)
        setIsLiveSupabase(true)
        setSyncError(null)
        setState({
          leads: (leadRes.data ?? []).map((r) => mapDbLead(r as Record<string, unknown>)),
          activities: (actRes.data ?? []).map((r) => mapDbActivity(r as Record<string, unknown>)),
          appointments: (aptRes.data ?? []).map((r) => mapDbAppointment(r as Record<string, unknown>)),
        })
      } catch (err) {
        if (!active) return
        setSyncError(err instanceof Error ? err.message : 'Failed to load CRM from Supabase.')
      }
    })()

    return () => {
      active = false
    }
  }, [user?.id])

  const createLead = useCallback(
    (input: CreateLeadInput): CrmLead => {
      const now = new Date().toISOString()
      const tempLead: CrmLead = {
        id: makeId('ld'),
        businessName: input.businessName.trim(),
        contactName: input.contactName.trim(),
        niche: input.niche.trim(),
        country: input.country.trim() || 'USA',
        website: (input.website ?? '').trim(),
        email: (input.email ?? '').trim(),
        phone: (input.phone ?? '').trim(),
        source: input.source,
        status: 'New',
        dealValue: Number(input.dealValue) || 0,
        assignedTo: input.assignedTo,
        nextFollowUp: '',
        createdAt: now,
        updatedAt: now,
      }
      setState((prev) => ({ ...prev, leads: [tempLead, ...prev.leads] }))

      if (isLiveSupabase && workspaceId && user?.id) {
        void supabase
          .from('leads')
          .insert({
            workspace_id: workspaceId,
            business_name: tempLead.businessName,
            contact_name: tempLead.contactName,
            niche: tempLead.niche,
            country: tempLead.country,
            website: tempLead.website,
            email: tempLead.email,
            phone: tempLead.phone,
            source: tempLead.source,
            status: 'New',
            deal_value: tempLead.dealValue,
            assigned_to: user.id,
          })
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
    [isLiveSupabase, workspaceId, user?.id],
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
        if (patch.status !== undefined) dbPatch.status = patch.status
        if (patch.dealValue !== undefined) dbPatch.deal_value = patch.dealValue
        if (patch.nextFollowUp !== undefined) dbPatch.next_follow_up = patch.nextFollowUp || null
        void supabase
          .from('leads')
          .update(dbPatch)
          .eq('id', id)
          .eq('workspace_id', workspaceId)
          .select('id')
          .then(({ data, error }) => {
            if (error || !data || data.length === 0) {
              setSyncError(
                error ? `Update lead failed: ${error.message}` : 'Update lead failed: no rows modified (permission denied or lead missing).',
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
    [state.leads, isLiveSupabase, workspaceId],
  )

  const moveLeadStatus = useCallback(
    (id: string, status: LeadStatus) => {
      updateLead(id, { status })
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
                error ? `Delete lead failed: ${error.message}` : 'Delete lead failed: no rows removed (permission denied or lead missing).',
              )
              if (previousLead) {
                setState((prev) => ({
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

  const logActivity = useCallback(
    (input: {
      leadId: string
      type: ActivityType
      outcome: string
      notes: string
      nextFollowUp: string
      performedBy?: string
    }) => {
      const now = new Date().toISOString()
      setState((prev) => ({
        ...prev,
        activities: [
          {
            id: makeId('act'),
            leadId: input.leadId,
            type: input.type,
            direction: 'Outbound',
            outcome: input.outcome.trim() || 'Logged',
            notes: input.notes.trim(),
            performedBy: input.performedBy ?? 'Binayak',
            occurredAt: now,
            nextFollowUp: input.nextFollowUp || null,
          },
          ...prev.activities,
        ],
        leads: prev.leads.map((l) =>
          l.id === input.leadId
            ? {
                ...l,
                nextFollowUp: input.nextFollowUp || l.nextFollowUp,
                status: l.status === 'New' ? 'Contacted' : l.status,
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
            outcome: input.outcome.trim() || 'Logged',
            notes: input.notes.trim(),
            performed_by: user.id,
            next_follow_up: input.nextFollowUp || null,
          })
          .then(({ error }) => {
            if (error) setSyncError(`Log activity failed: ${error.message}`)
          })
      }
    },
    [isLiveSupabase, workspaceId, user?.id],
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
                error ? `Update appointment failed: ${error.message}` : 'Update appointment failed: no rows modified (permission denied or appointment missing).',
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

  const resetDemoData = useCallback(() => {
    if (isLiveSupabase) return
    setState(createInitialCrmState())
  }, [isLiveSupabase])

  return {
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
  }
}
