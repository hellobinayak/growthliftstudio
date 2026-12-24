-- ============================================================================
-- READ-ONLY PREFLIGHT CHECKS for 20261224000001_p1_security_hardening.sql
-- Safe to run in Supabase Dashboard -> SQL Editor (SELECT statements only).
-- Does NOT modify any data or schema.
-- ============================================================================

-- 1. Live RLS flags on all public tables
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by c.relname;

-- 2. Live policies on all public tables
select
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3. Live triggers on all public tables
select
  event_object_table as table_name,
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- 4. Live foreign keys on all public tables
select
  tc.table_name,
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name as referenced_table,
  ccu.column_name as referenced_column,
  rc.delete_rule
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on tc.constraint_name = kcu.constraint_name
  and tc.table_schema = kcu.table_schema
join information_schema.referential_constraints rc
  on rc.constraint_name = tc.constraint_name
  and rc.constraint_schema = tc.table_schema
join information_schema.constraint_column_usage ccu
  on ccu.constraint_name = rc.unique_constraint_name
  and ccu.constraint_schema = rc.unique_constraint_schema
where tc.constraint_type = 'FOREIGN KEY'
  and tc.table_schema = 'public'
order by tc.table_name, tc.constraint_name, kcu.ordinal_position;

-- 5. Confirm every workspace owner has an active 'owner' row in workspace_members
select
  w.id as workspace_id,
  w.slug,
  w.owner_id,
  wm.role as member_role,
  wm.status as member_status
from public.workspaces w
left join public.workspace_members wm
  on wm.workspace_id = w.id
  and wm.user_id = w.owner_id
where w.owner_id is null
   or wm.id is null
   or wm.role <> 'owner'
   or wm.status <> 'active';

-- 6. Find child rows whose workspace_id differs from their parent's workspace_id
select 'content_items.parent_content_id' as check_name, c.id as child_id, c.workspace_id as child_ws, p.workspace_id as parent_ws
from public.content_items c
join public.content_items p on p.id = c.parent_content_id
where c.workspace_id <> p.workspace_id

union all
select 'content_items.primary_channel_id', c.id, c.workspace_id, p.workspace_id
from public.content_items c
join public.channels p on p.id = c.primary_channel_id
where c.workspace_id <> p.workspace_id

union all
select 'content_status_history.content_id', c.id, c.workspace_id, p.workspace_id
from public.content_status_history c
join public.content_items p on p.id = c.content_id
where c.workspace_id <> p.workspace_id

union all
select 'content_versions.content_id', c.id, c.workspace_id, p.workspace_id
from public.content_versions c
join public.content_items p on p.id = c.content_id
where c.workspace_id <> p.workspace_id

union all
select 'content_publications.content_id', c.id, c.workspace_id, p.workspace_id
from public.content_publications c
join public.content_items p on p.id = c.content_id
where c.workspace_id <> p.workspace_id

union all
select 'content_publications.channel_id', c.id, c.workspace_id, p.workspace_id
from public.content_publications c
join public.channels p on p.id = c.channel_id
where c.workspace_id <> p.workspace_id

union all
select 'content_metrics.publication_id', c.id, c.workspace_id, p.workspace_id
from public.content_metrics c
join public.content_publications p on p.id = c.publication_id
where c.workspace_id <> p.workspace_id

union all
select 'tasks.project_id', c.id, c.workspace_id, p.workspace_id
from public.tasks c
join public.projects p on p.id = c.project_id
where c.workspace_id <> p.workspace_id

union all
select 'task_links.task_id', c.id, c.workspace_id, p.workspace_id
from public.task_links c
join public.tasks p on p.id = c.task_id
where c.workspace_id <> p.workspace_id

union all
select 'note_links.note_id', c.id, c.workspace_id, p.workspace_id
from public.note_links c
join public.notes p on p.id = c.note_id
where c.workspace_id <> p.workspace_id

union all
select 'outreach_activities.lead_id', c.id, c.workspace_id, p.workspace_id
from public.outreach_activities c
join public.leads p on p.id = c.lead_id
where c.workspace_id <> p.workspace_id

union all
select 'appointments.lead_id', c.id, c.workspace_id, p.workspace_id
from public.appointments c
join public.leads p on p.id = c.lead_id
where c.workspace_id <> p.workspace_id

union all
select 'clients.lead_id', c.id, c.workspace_id, p.workspace_id
from public.clients c
join public.leads p on p.id = c.lead_id
where c.workspace_id <> p.workspace_id

union all
select 'sync_logs.integration_id', c.id, c.workspace_id, p.workspace_id
from public.sync_logs c
join public.integrations p on p.id = c.integration_id
where c.workspace_id <> p.workspace_id

union all
select 'metric_snapshots.integration_id', c.id, c.workspace_id, p.workspace_id
from public.metric_snapshots c
join public.integrations p on p.id = c.integration_id
where c.workspace_id <> p.workspace_id;

-- 7. Check notes with NULL created_by (would become invisible if Private)
select id, workspace_id, title, visibility, created_by
from public.notes
where created_by is null;
