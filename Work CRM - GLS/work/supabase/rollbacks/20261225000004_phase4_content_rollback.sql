-- ============================================================================
-- ROLLBACK SQL for 20261225000004_phase4_content.sql
-- ============================================================================

begin;

drop index if exists idx_content_items_ws_format;

alter table public.content_items
  drop column if exists pre_publish_checklist,
  drop column if exists format_template,
  drop column if exists shot_list,
  drop column if exists hook,
  drop column if exists title_variants;

commit;
