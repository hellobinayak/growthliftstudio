export interface Channel {
  id: string
  workspace_id: string
  name: string
  platform: 'YouTube' | 'Website' | 'Instagram' | 'Facebook' | 'LinkedIn'
  channel_url: string
  external_account_id: string
  integration_id: string | null
  status: 'active' | 'inactive'
  created_at: string
}

export type ContentStatus = 'Idea' | 'Research' | 'Brief' | 'Drafting' | 'Production' | 'Editing' | 'Review' | 'Scheduled' | 'Published' | 'Archived'
export type ContentPriority = 'Low' | 'Medium' | 'High'
export type ContentType = 'Tutorial' | 'Testimonial' | 'Education' | 'Article' | 'Post' | 'Video' | 'Research' | 'Other'

import type { BaseRecord } from '@/types/index'

export interface ContentItem extends BaseRecord {
  title: string
  description: string
  content_type: ContentType
  objective: 'Education' | 'Authority' | 'LeadGen' | 'BrandAware' | 'PersonalDoc' | 'Testimonials'
  status: ContentStatus
  priority: ContentPriority
  assignee_id: string | null
  due_date: string | null
  parent_content_id: string | null
  tags: string[]
}

export interface ContentVersion {
  id: string
  content_id: string
  version_number: number
  body: Record<string, any>
  created_by: string
  created_at: string
}

export interface ContentPublication {
  id: string
  content_id: string
  channel_id: string
  publication_status: string
  scheduled_at: string | null
  published_at: string | null
  external_content_id: string
  published_url: string
  created_by: string
}

export interface ContentMetric {
  id: string
  publication_id: string
  metric_date: string
  views: number
  impressions: number
  clicks: number
  watch_time_seconds: number
  subscribers_gained: number
  engagement_count: number
  raw_metrics: Record<string, any>
  source: string
  fetched_at: string
}

export interface Task {
  id: string
  workspace_id: string
  project_id: string | null
  title: string
  description: string
  status: 'todo' | 'in-progress' | 'done'
  priority: ContentPriority
  assigned_to: string | null
  created_by: string
  due_at: string | null
  completed_at: string | null
}

export interface Project {
  id: string
  workspace_id: string
  name: string
  description: string
  status: 'active' | 'completed'
  owner_id: string
  start_date: string | null
  due_date: string | null
}

export interface Lead {
  id: string
  workspace_id: string
  business_name: string
  website: string
  country: string
  niche: string
  contact_name: string
  email: string
  phone: string
  source: string
  status: string
  assigned_to: string | null
  created_at: string
}

export interface OutreachActivity {
  id: string
  workspace_id: string
  lead_id: string
  activity_type: string
  direction: 'inbound' | 'outbound'
  outcome: string
  notes: string
  performed_by: string
  occurred_at: string
  next_follow_up_at: string | null
}

export interface Note {
  id: string
  workspace_id: string
  title: string
  body: string
  category: string
  visibility: string
  created_by: string
  updated_by: string
  created_at: string
  updated_at: string
}

export interface Integration {
  id: string
  workspace_id: string
  provider: string
  account_name: string
  external_account_id: string
  connection_status: string
  connected_by: string | null
  last_synced_at: string | null
  created_at: string
}
