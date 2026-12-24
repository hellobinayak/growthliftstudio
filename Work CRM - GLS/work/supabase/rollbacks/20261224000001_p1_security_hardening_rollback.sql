-- ============================================================================
-- ROLLBACK SQL for 20261224000001_p1_security_hardening.sql
-- Run ONLY on a local/staging database (or production if explicitly rolling
-- back 20261224000001_p1_security_hardening.sql).
-- Restores the schema state created by 20261223000001_work_schema.sql.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. DROP TRIGGERS
-- ----------------------------------------------------------------------------
drop trigger if exists trg_notes_creator_immutable on public.notes;
drop trigger if exists trg_validate_task_links on public.task_links;
drop trigger if exists trg_validate_note_links on public.note_links;
drop trigger if exists trg_validate_comments on public.comments;

-- ----------------------------------------------------------------------------
-- 2. DROP DEFAULT ON notes.created_by
-- ----------------------------------------------------------------------------
alter table public.notes
  alter column created_by drop default;

-- ----------------------------------------------------------------------------
-- 3. DROP PER-OPERATION POLICIES & RESTORE ws_member_all ON ALL 19 TABLES
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'channels',
    'content_items',
    'content_status_history',
    'content_versions',
    'content_publications',
    'content_metrics',
    'projects',
    'tasks',
    'task_links',
    'notes',
    'note_links',
    'comments',
    'leads',
    'outreach_activities',
    'appointments',
    'clients',
    'integrations',
    'sync_logs',
    'metric_snapshots'
  ]
  loop
    execute format('drop policy if exists "%s_select" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%s_insert" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%s_update" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%s_delete" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "ws_member_all" on public.%I;', tbl);
    execute format(
      'create policy "ws_member_all" on public.%I for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));',
      tbl
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 4. DROP COMPOSITE FOREIGN KEYS & RESTORE SINGLE-COLUMN FOREIGN KEYS
-- ----------------------------------------------------------------------------
alter table public.content_items
  drop constraint if exists content_items_parent_content_ws_fkey,
  drop constraint if exists content_items_primary_channel_ws_fkey,
  add constraint content_items_parent_content_id_fkey
    foreign key (parent_content_id) references public.content_items(id) on delete set null,
  add constraint content_items_primary_channel_id_fkey
    foreign key (primary_channel_id) references public.channels(id) on delete restrict;

alter table public.content_status_history
  drop constraint if exists content_status_history_content_ws_fkey,
  add constraint content_status_history_content_id_fkey
    foreign key (content_id) references public.content_items(id) on delete cascade;

alter table public.content_versions
  drop constraint if exists content_versions_content_ws_fkey,
  add constraint content_versions_content_id_fkey
    foreign key (content_id) references public.content_items(id) on delete cascade;

alter table public.content_publications
  drop constraint if exists content_publications_content_ws_fkey,
  drop constraint if exists content_publications_channel_ws_fkey,
  add constraint content_publications_content_id_fkey
    foreign key (content_id) references public.content_items(id) on delete cascade,
  add constraint content_publications_channel_id_fkey
    foreign key (channel_id) references public.channels(id) on delete restrict;

alter table public.content_metrics
  drop constraint if exists content_metrics_publication_ws_fkey,
  add constraint content_metrics_publication_id_fkey
    foreign key (publication_id) references public.content_publications(id) on delete cascade;

alter table public.tasks
  drop constraint if exists tasks_project_ws_fkey,
  add constraint tasks_project_id_fkey
    foreign key (project_id) references public.projects(id) on delete set null;

alter table public.task_links
  drop constraint if exists task_links_task_ws_fkey,
  add constraint task_links_task_id_fkey
    foreign key (task_id) references public.tasks(id) on delete cascade;

alter table public.note_links
  drop constraint if exists note_links_note_ws_fkey,
  add constraint note_links_note_id_fkey
    foreign key (note_id) references public.notes(id) on delete cascade;

alter table public.outreach_activities
  drop constraint if exists outreach_activities_lead_ws_fkey,
  add constraint outreach_activities_lead_id_fkey
    foreign key (lead_id) references public.leads(id) on delete cascade;

alter table public.appointments
  drop constraint if exists appointments_lead_ws_fkey,
  add constraint appointments_lead_id_fkey
    foreign key (lead_id) references public.leads(id) on delete cascade;

alter table public.clients
  drop constraint if exists clients_lead_ws_fkey,
  add constraint clients_lead_id_fkey
    foreign key (lead_id) references public.leads(id) on delete set null;

alter table public.sync_logs
  drop constraint if exists sync_logs_integration_ws_fkey,
  add constraint sync_logs_integration_id_fkey
    foreign key (integration_id) references public.integrations(id) on delete set null;

alter table public.metric_snapshots
  drop constraint if exists metric_snapshots_integration_ws_fkey,
  add constraint metric_snapshots_integration_id_fkey
    foreign key (integration_id) references public.integrations(id) on delete set null;

-- ----------------------------------------------------------------------------
-- 5. DROP COMPOSITE UNIQUE CONSTRAINTS
-- ----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'channels',
    'content_items',
    'content_publications',
    'projects',
    'tasks',
    'notes',
    'leads',
    'integrations'
  ]
  loop
    execute format(
      'alter table public.%I drop constraint if exists %I;',
      tbl, tbl || '_workspace_id_id_key'
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 6. DROP NEW FUNCTIONS (keep public.is_workspace_member)
-- ----------------------------------------------------------------------------
drop function if exists public.validate_polymorphic_link();
drop function if exists public.enforce_note_creator_immutable();
drop function if exists public.can_access_note(uuid);
drop function if exists public.has_workspace_role(uuid, text[]);

commit;
