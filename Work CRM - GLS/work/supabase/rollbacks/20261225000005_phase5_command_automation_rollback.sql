-- ============================================================================
-- ROLLBACK SQL for 20261225000005_phase5_command_automation.sql
-- ============================================================================

begin;

drop table if exists public.automation_rules;
drop table if exists public.notifications;

commit;
