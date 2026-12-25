-- ============================================================================
-- WORK — Phase 4: Content & YouTube Planner
-- Backward-compatible additive migration (does NOT drop/truncate user data).
-- Rollback: supabase/rollbacks/20261225000004_phase4_content_rollback.sql
-- ============================================================================

alter table public.content_items
  add column if not exists title_variants   jsonb not null default '[]'::jsonb,
  add column if not exists hook             text default '',
  add column if not exists shot_list        text default '',
  add column if not exists format_template  text default 'Long-Form',
  add column if not exists pre_publish_checklist jsonb not null default '[]'::jsonb,
  add column if not exists deleted_at       timestamptz;

create index if not exists idx_content_items_ws_format on public.content_items (workspace_id, format_template) where deleted_at is null;
