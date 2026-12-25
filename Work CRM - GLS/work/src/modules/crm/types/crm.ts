export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost'
export const LEAD_STAGES: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
]

export type LeadTemperature = 'Hot' | 'Warm' | 'Cold'
export const LEAD_TEMPERATURES: LeadTemperature[] = ['Hot', 'Warm', 'Cold']

export type LeadQualification = 'Unqualified' | 'MQL' | 'SQL' | 'Disqualified'
export const LEAD_QUALIFICATIONS: LeadQualification[] = [
  'Unqualified',
  'MQL',
  'SQL',
  'Disqualified',
]

export type LeadPriority = 'Low' | 'Normal' | 'High' | 'Urgent'
export const LEAD_PRIORITIES: LeadPriority[] = ['Low', 'Normal', 'High', 'Urgent']

export type CallOutcome =
  | 'No Answer'
  | 'Busy'
  | 'Voicemail'
  | 'Gatekeeper'
  | 'Conversation'
  | 'Callback'
  | 'Interested'
  | 'Meeting Booked'
  | 'Not Interested'
  | 'Do Not Call'

export const CALL_OUTCOMES: CallOutcome[] = [
  'No Answer',
  'Busy',
  'Voicemail',
  'Gatekeeper',
  'Conversation',
  'Callback',
  'Interested',
  'Meeting Booked',
  'Not Interested',
  'Do Not Call',
]

export type LeadSource =
  | 'Instagram'
  | 'Facebook'
  | 'LinkedIn'
  | 'Cold Call'
  | 'Website'
  | 'Referral'

export type ActivityType =
  | 'Instagram DM'
  | 'Facebook DM'
  | 'LinkedIn'
  | 'Cold Call'
  | 'Email'
  | 'Follow-up'
  | 'Meeting'

export interface ContactChannel {
  label: string
  value: string
  primary?: boolean
}

export interface CrmLead {
  id: string
  businessName: string
  companyName: string
  contactName: string
  niche: string
  country: string
  website: string
  email: string
  phone: string
  phones: ContactChannel[]
  emails: ContactChannel[]
  source: LeadSource
  status: LeadStatus
  temperature: LeadTemperature
  qualification: LeadQualification
  priority: LeadPriority
  attemptCount: number
  doNotCall: boolean
  tags: string[]
  customFields: Record<string, string>
  dealValue: number
  assignedTo: string
  nextFollowUp: string // YYYY-MM-DD or ''
  lastContactAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface OutreachActivity {
  id: string
  leadId: string
  type: ActivityType
  direction: 'Outbound' | 'Inbound'
  outcome: string
  notes: string
  performedBy: string
  occurredAt: string
  nextFollowUp: string | null
  durationSeconds?: number | null
  scriptId?: string | null
}

export interface Appointment {
  id: string
  leadId: string
  scheduledAt: string // YYYY-MM-DDTHH:mm
  status: 'Scheduled' | 'Completed' | 'Canceled'
  meetingUrl: string
  notes: string
  assignedTo: string
  deletedAt?: string | null
}

export interface CallScript {
  id: string
  title: string
  category: string
  body: string
  isDefault: boolean
}

export interface SavedLeadView {
  id: string
  name: string
  search?: string
  statusFilter?: LeadStatus | 'all'
  tempFilter?: LeadTemperature | 'all'
  sourceFilter?: LeadSource | 'all'
  tagFilter?: string
  hiddenColumns?: string[]
}

export interface CrmStoreState {
  leads: CrmLead[]
  activities: OutreachActivity[]
  appointments: Appointment[]
  callScripts: CallScript[]
  savedViews: SavedLeadView[]
}

export type CrmTab = 'queue' | 'scripts' | 'leads' | 'pipeline' | 'appointments' | 'trash'

export const CRM_TEAM = ['Binayak', 'Alex', 'Maya', 'Sam'] as const

export const LEAD_STATUS_META: Record<LeadStatus, { label: string; dot: string; badge: string }> = {
  New: {
    label: 'New',
    dot: 'bg-[#64748B]',
    badge: 'border-[#E5E7EB] bg-[#F8FAFC] text-[#475569]',
  },
  Contacted: {
    label: 'Contacted',
    dot: 'bg-[#38BDF8]',
    badge: 'border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]',
  },
  Qualified: {
    label: 'Qualified',
    dot: 'bg-brand-cyan',
    badge: 'border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490]',
  },
  Proposal: {
    label: 'Proposal',
    dot: 'bg-[#FBBF24]',
    badge: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  Won: {
    label: 'Won',
    dot: 'bg-[#34D399]',
    badge: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
  Lost: {
    label: 'Lost',
    dot: 'bg-[#F87171]',
    badge: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  },
}

export const TEMP_META: Record<LeadTemperature, string> = {
  Hot: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  Warm: 'bg-amber-50 text-amber-800 ring-amber-200/80',
  Cold: 'bg-sky-50 text-sky-700 ring-sky-200/80',
}

export const OUTCOME_META: Record<CallOutcome, { tone: string; suggestFollowUpDays: number | null }> = {
  'No Answer': { tone: 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200', suggestFollowUpDays: 1 },
  Busy: { tone: 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200', suggestFollowUpDays: 1 },
  Voicemail: { tone: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/70 hover:bg-sky-100', suggestFollowUpDays: 2 },
  Gatekeeper: { tone: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/70 hover:bg-amber-100', suggestFollowUpDays: 2 },
  Conversation: { tone: 'bg-cyan-50 text-brand-cyan-ink ring-1 ring-cyan-200/70 hover:bg-cyan-100', suggestFollowUpDays: 3 },
  Callback: { tone: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70 hover:bg-indigo-100', suggestFollowUpDays: 1 },
  Interested: { tone: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 hover:bg-emerald-100', suggestFollowUpDays: 1 },
  'Meeting Booked': { tone: 'bg-emerald-600 text-white hover:bg-emerald-700', suggestFollowUpDays: null },
  'Not Interested': { tone: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70 hover:bg-rose-100', suggestFollowUpDays: null },
  'Do Not Call': { tone: 'bg-rose-700 text-white hover:bg-rose-800', suggestFollowUpDays: null },
}

export const DEFAULT_CALL_SCRIPTS: CallScript[] = [
  {
    id: 'scr-default-1',
    title: 'Home Improvement Cold Open #1',
    category: 'Cold Call',
    isDefault: true,
    body: `Hi [Name], this is Binayak with Growth Lift Studio.\n\nI know I'm catching you out of the blue — do you have 30 seconds for me to tell you why I'm calling?\n\nWe help [Niche] contractors in [Location] book qualified homeowner estimates on autopilot. You only pay 1.5% on jobs you actually win — zero monthly retainer and your first 5 appointments are free.\n\nWould it make sense to grab 10 minutes this week so I can show you how it works?`,
  },
  {
    id: 'scr-default-2',
    title: 'Callback / Follow-up #2',
    category: 'Follow-up',
    isDefault: false,
    body: `Hey [Name], Binayak from Growth Lift Studio following up like we discussed.\n\nQuick check — did you get a chance to think about adding 5–10 extra qualified [Niche] estimates next month?`,
  },
  {
    id: 'scr-default-3',
    title: 'Gatekeeper / Direct Owner #3',
    category: 'Gatekeeper',
    isDefault: false,
    body: `Hi there — quick question, is [Name] in today? It's Binayak calling about their [Niche] estimates in [Location].\n\n(If unavailable): No problem — when is usually the best time to catch them for two minutes?`,
  },
]
