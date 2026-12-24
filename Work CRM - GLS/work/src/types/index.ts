// Core types for the Work platform
export type UserId = string
export type WorkspaceId = string
export type ProfileId = string
export type ContentId = string
export type ChannelId = string
export type TaskId = string
export type ProjectId = string
export type LeadId = string
export type NoteId = string

export type UserRole = 'Owner' | 'Admin' | 'Editor' | 'Viewer'

export interface UserProfile {
  id: UserId
  full_name: string
  avatar_url: string
  timezone: string
  created_at: string
}

export interface Workspace {
  id: WorkspaceId
  name: string
  slug: string
  logo_url: string
  owner_id: UserId
  settings: Record<string, any>
  created_at: string
}

export interface WorkspaceMember {
  id: string
  workspace_id: WorkspaceId
  user_id: UserId
  role: UserRole
  status: string
  joined_at: string
}

export interface AuthState {
  user: UserProfile | null
  workspace: Workspace | null
  loading: boolean
  error: string | null
}

export interface BaseRecord {
  id: string
  workspace_id: WorkspaceId
  created_at: string
  updated_at: string
}