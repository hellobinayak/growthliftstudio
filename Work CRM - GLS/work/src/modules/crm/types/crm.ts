export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost'
export const LEAD_STAGES: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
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

export interface CrmLead {
  id: string
  businessName: string
  contactName: string
  niche: string
  country: string
  website: string
  email: string
  phone: string
  source: LeadSource
  status: LeadStatus
  dealValue: number
  assignedTo: string
  nextFollowUp: string // YYYY-MM-DD or ''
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
}

export interface Appointment {
  id: string
  leadId: string
  scheduledAt: string // YYYY-MM-DDTHH:mm
  status: 'Scheduled' | 'Completed' | 'Canceled'
  meetingUrl: string
  notes: string
  assignedTo: string
}

export interface CrmStoreState {
  leads: CrmLead[]
  activities: OutreachActivity[]
  appointments: Appointment[]
}

export type CrmTab = 'pipeline' | 'leads' | 'appointments'

export const CRM_TEAM = ['Weel', 'Alex', 'Maya', 'Sam'] as const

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
