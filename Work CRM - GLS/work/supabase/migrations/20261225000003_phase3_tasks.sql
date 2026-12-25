-- ============================================================================
-- WORK — Phase 3: Tasks & Productivity + Calendar Scheduling
-- Backward-compatible additive migration (does NOT drop/truncate user data).
-- Rollback: supabase/rollbacks/20261225000003_phase3_tasks_rollback.sql
-- ============================================================================

alter table public.tasks
  add column if not exists planned_date  date,
  add column if not exists hard_deadline date,
  add column if not exists recurrence    text,
  add column if not exists subtasks      jsonb not null default '[]'::jsonb,
  add column if not exists reminder_at   timestamptz,
  add column if not exists deleted_at    timestamptz;

create index if not exists idx_tasks_ws_planned_date  on public.tasks (workspace_id, planned_date) where deleted_at is null;
create index if not exists idx_tasks_ws_hard_deadline on public.tasks (workspace_id, hard_deadline) where deleted_at is null;
