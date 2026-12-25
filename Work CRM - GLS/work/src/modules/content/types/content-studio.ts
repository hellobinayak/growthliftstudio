export type ContentPlatform = 'YouTube' | 'Website' | 'Instagram' | 'Facebook' | 'LinkedIn'

export type ContentStatus =
  | 'Idea'
  | 'Research'
  | 'Script'
  | 'Review'
  | 'Scheduled'
  | 'Published'

export const CONTENT_STAGES: ContentStatus[] = [
  'Idea',
  'Research',
  'Script',
  'Review',
  'Scheduled',
  'Published',
]

export type ContentType = 'Video' | 'Blog' | 'Social' | 'Short' | 'Case Study'
export type ContentPriority = 'Low' | 'Normal' | 'High'
export type ContentObjective =
  | 'Education'
  | 'Authority'
  | 'LeadGen'
  | 'BrandAwareness'
  | 'Testimonial'

export interface Channel {
  id: string
  name: string
  platform: ContentPlatform
  url: string
  brand: string
  status: 'active' | 'inactive'
  createdAt: string
}

export interface ContentTag {
  id: string
  name: string
  color: string
}

export interface ChecklistItem {
  id: string
  label: string
  done: boolean
}

export type FormatTemplate = 'Long-Form' | 'Shorts'

export interface ContentItem {
  id: string
  title: string
  description: string
  type: ContentType
  objective: ContentObjective
  status: ContentStatus
  priority: ContentPriority
  primaryChannelId: string
  assignee: string
  dueDate: string // YYYY-MM-DD
  tags: string[]
  parentContentId: string | null
  draftBody: string
  formatTemplate?: FormatTemplate
  hook?: string
  shotList?: string
  titleVariants?: string[]
  prePublishChecklist?: ChecklistItem[]
  createdBy: string
  createdAt: string
  updatedAt: string
}

export const DEFAULT_YOUTUBE_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', label: 'Hook (first 15s) finalized', done: false },
  { id: 'c2', label: 'Thumbnail ready (A/B variant if possible)', done: false },
  { id: 'c3', label: 'Captions / SRT proofread', done: false },
  { id: 'c4', label: 'Description, chapters & links added', done: false },
  { id: 'c5', label: 'End screen / CTA wired', done: false },
]

export interface ContentStatusHistory {
  id: string
  contentId: string
  oldStatus: ContentStatus | null
  newStatus: ContentStatus
  changedBy: string
  changedAt: string
  note?: string
}

export interface ContentVersion {
  id: string
  contentId: string
  versionNumber: number
  body: string
  createdBy: string
  createdAt: string
}

export interface ContentPublication {
  id: string
  contentId: string
  channelId: string
  status: 'Scheduled' | 'Published'
  scheduledAt: string | null
  publishedAt: string | null
  url: string
  createdBy: string
}

export interface ContentComment {
  id: string
  contentId: string
  author: string
  body: string
  createdAt: string
}

export interface ResearchNote {
  id: string
  title: string
  body: string
  sourceUrl: string
  tags: string[]
  createdAt: string
  promotedContentId: string | null
}

export interface ContentStudioState {
  channels: Channel[]
  tags: ContentTag[]
  items: ContentItem[]
  history: ContentStatusHistory[]
  versions: ContentVersion[]
  publications: ContentPublication[]
  comments: ContentComment[]
  researchNotes: ResearchNote[]
}

export type ContentStudioTab = 'overview' | 'planner' | 'calendar' | 'research' | 'channels'

export const TEAM_MEMBERS = ['Weel', 'Alex', 'Maya', 'Sam'] as const

export const STATUS_META: Record<ContentStatus, { label: string; dot: string; badge: string }> = {
  Idea: {
    label: 'Idea',
    dot: 'bg-[#64748B]',
    badge: 'border-[#E5E7EB] bg-[#F8FAFC] text-[#475569]',
  },
  Research: {
    label: 'Research',
    dot: 'bg-[#38BDF8]',
    badge: 'border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]',
  },
  Script: {
    label: 'Script / Draft',
    dot: 'bg-[#A78BFA]',
    badge: 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]',
  },
  Review: {
    label: 'Review',
    dot: 'bg-[#FBBF24]',
    badge: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  Scheduled: {
    label: 'Scheduled',
    dot: 'bg-brand-cyan',
    badge: 'border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490]',
  },
  Published: {
    label: 'Published',
    dot: 'bg-[#34D399]',
    badge: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
}

export const PRIORITY_META: Record<ContentPriority, { label: string; className: string }> = {
  Low: { label: 'Low', className: 'text-[#64748B]' },
  Normal: { label: 'Normal', className: 'text-[#475569]' },
  High: { label: 'High', className: 'text-[#DC2626]' },
}
