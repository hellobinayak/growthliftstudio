-- ============================================================================
-- ROLLBACK SQL for 20261225000003_phase3_tasks.sql
-- ============================================================================

begin;

drop index if exists idx_tasks_ws_hard_deadline;
drop index if exists idx_tasks_ws_planned_date;

alter table public.tasks
  drop column if exists reminder_at,
  drop column if exists subtasks,
  drop column if exists recurrence,
  drop column if exists hard_deadline,
  drop column if exists planned_date;

commit;
