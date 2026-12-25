export type NoteCategory = 'SOP' | 'Research' | 'Meeting Note' | 'Brand Voice' | 'Operations'
export type NoteVisibility = 'Workspace' | 'Admins' | 'Private'
export type SaveStatus = 'saved' | 'saving' | 'failed'

export const NOTE_CATEGORIES: NoteCategory[] = [
  'SOP',
  'Research',
  'Meeting Note',
  'Brand Voice',
  'Operations',
]

export const NOTE_FOLDERS = ['Inbox', 'SOPs', 'Sales', 'Content', 'Research', 'Meetings', 'Daily'] as const

export interface KnowledgeNote {
  id: string
  title: string
  body: string
  category: NoteCategory
  visibility: NoteVisibility
  folder: string
  tags: string[]
  linkedLabel: string | null
  author: string
  sopOwner: string | null
  reviewDate: string | null
  isPinned: boolean
  isFavorite: boolean
  isDaily: boolean
  dailyDate: string | null
  archivedAt: string | null
  deletedAt: string | null
  lastVerifiedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface KnowledgeStoreState {
  notes: KnowledgeNote[]
}

export const CATEGORY_BADGE: Record<NoteCategory, string> = {
  SOP: 'border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490]',
  Research: 'border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]',
  'Meeting Note': 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]',
  'Brand Voice': 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  Operations: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
}

export interface NoteTemplate {
  id: string
  name: string
  category: NoteCategory
  folder: string
  body: string
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'tpl-meeting',
    name: 'Meeting Notes',
    category: 'Meeting Note',
    folder: 'Meetings',
    body: `## Agenda\n- \n\n## Key Decisions\n- \n\n## Action Items\n- [ ] \n`,
  },
  {
    id: 'tpl-call',
    name: 'Call Notes',
    category: 'Research',
    folder: 'Sales',
    body: `## Prospect\n- Company:\n- Contact:\n- Current lead source:\n\n## Pain Points\n- \n\n## Objections & Next Step\n- \n`,
  },
  {
    id: 'tpl-research',
    name: 'Research Brief',
    category: 'Research',
    folder: 'Research',
    body: `## Question / Hypothesis\n\n## Findings\n- \n\n## Sources\n- \n\n## Takeaways\n- \n`,
  },
  {
    id: 'tpl-script',
    name: 'Sales Script',
    category: 'Operations',
    folder: 'Sales',
    body: `## Opener\n"Hi [Name], ..."\n\n## Qualifying Questions\n1. \n2. \n\n## Pitch\n\n## Close\n`,
  },
  {
    id: 'tpl-sop',
    name: 'Standard Operating Procedure (SOP)',
    category: 'SOP',
    folder: 'SOPs',
    body: `## Purpose\n\n## Prerequisites\n- \n\n## Step-by-Step\n1. \n2. \n3. \n\n## Checklist\n- [ ] \n`,
  },
  {
    id: 'tpl-video',
    name: 'Video Idea',
    category: 'Operations',
    folder: 'Content',
    body: `## Title Variants\n1. \n2. \n\n## Hook (First 15s)\n\n## Outline\n- \n\n## Shot List\n- \n\n## Call to Action\n`,
  },
]
