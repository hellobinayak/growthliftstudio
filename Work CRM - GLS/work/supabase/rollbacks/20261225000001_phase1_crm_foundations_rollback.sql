-- ============================================================================
-- ROLLBACK SQL for 20261225000001_phase1_crm_foundations.sql
-- Removes only the additive columns/tables added in Phase 1.
-- ============================================================================

begin;

drop table if exists public.call_scripts;
drop table if exists public.saved_views;

alter table public.outreach_activities
  drop column if exists duration_seconds,
  drop column if exists script_id;

drop index if exists idx_leads_ws_phone_norm;
drop index if exists idx_leads_ws_email_norm;
drop index if exists idx_leads_ws_dnc;
drop index if exists idx_leads_ws_temp;
drop index if exists idx_leads_ws_followup;

alter table public.leads
  drop column if exists phone_normalized,
  drop column if exists email_normalized,
  drop column if exists last_contact_at,
  drop column if exists custom_fields,
  drop column if exists tags,
  drop column if exists do_not_call,
  drop column if exists attempt_count,
  drop column if exists priority,
  drop column if exists qualification,
  drop column if exists temperature,
  drop column if exists company_name,
  drop column if exists emails,
  drop column if exists phones;

drop index if exists idx_leads_ws_active;
drop index if exists idx_tasks_ws_active;
drop index if exists idx_notes_ws_active;
drop index if exists idx_content_items_ws_active;

alter table public.leads         drop column if exists deleted_at;
alter table public.tasks         drop column if exists deleted_at;
alter table public.notes         drop column if exists deleted_at;
alter table public.content_items drop column if exists deleted_at;
alter table public.projects      drop column if exists deleted_at;
alter table public.appointments  drop column if exists deleted_at;

commit;
