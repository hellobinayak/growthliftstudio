export type NoteCategory = 'SOP' | 'Research' | 'Meeting Note' | 'Brand Voice' | 'Operations'
export type NoteVisibility = 'Workspace' | 'Admins' | 'Private'

export const NOTE_CATEGORIES: NoteCategory[] = [
  'SOP',
  'Research',
  'Meeting Note',
  'Brand Voice',
  'Operations',
]

export interface KnowledgeNote {
  id: string
  title: string
  body: string
  category: NoteCategory
  visibility: NoteVisibility
  tags: string[]
  linkedLabel: string | null
  author: string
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
