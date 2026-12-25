-- ============================================================================
-- WORK — Phase 2: Notes & Knowledge Hub
-- Backward-compatible additive migration (does NOT drop/truncate user data).
-- Rollback: supabase/rollbacks/20261225000002_phase2_knowledge_rollback.sql
-- ============================================================================

-- Note: deleted_at was already added to public.notes in Phase 1.
alter table public.notes
  add column if not exists folder       text not null default 'Inbox',
  add column if not exists is_pinned    boolean not null default false,
  add column if not exists is_favorite  boolean not null default false,
  add column if not exists is_daily     boolean not null default false,
  add column if not exists daily_date   date,
  add column if not exists archived_at  timestamptz,
  add column if not exists sop_owner    text,
  add column if not exists review_date  date,
  add column if not exists deleted_at   timestamptz;

create index if not exists idx_notes_ws_folder     on public.notes (workspace_id, folder) where deleted_at is null;
create index if not exists idx_notes_ws_pinned     on public.notes (workspace_id, is_pinned) where deleted_at is null;
create index if not exists idx_notes_ws_daily_date on public.notes (workspace_id, daily_date) where is_daily = true;

-- Generated full-text search vector on title + body
alter table public.notes
  add column if not exists search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(body, ''))
  ) stored;

create index if not exists idx_notes_search_vector on public.notes using gin (search_vector);
