-- ============================================================================
-- ROLLBACK SQL for 20261225000002_phase2_knowledge.sql
-- Removes only the additive columns/indexes added in Phase 2.
-- ============================================================================

begin;

drop index if exists idx_notes_search_vector;
drop index if exists idx_notes_ws_daily_date;
drop index if exists idx_notes_ws_pinned;
drop index if exists idx_notes_ws_folder;

alter table public.notes
  drop column if exists search_vector,
  drop column if exists review_date,
  drop column if exists sop_owner,
  drop column if exists archived_at,
  drop column if exists daily_date,
  drop column if exists is_daily,
  drop column if exists is_favorite,
  drop column if exists is_pinned,
  drop column if exists folder;

commit;
