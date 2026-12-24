-- ============================================================================
-- WORK — P1 Security Hardening Migration
-- Do NOT apply directly to production before running preflight_check.sql
-- and testing on a local or staging Supabase project.
-- Requires PostgreSQL 15+ (for ON DELETE SET NULL (column)).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. HARDENED SECURITY DEFINER ROLE HELPERS
-- ----------------------------------------------------------------------------
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  );
$$;

create or replace function public.has_workspace_role(ws_id uuid, roles text[])
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
      and wm.role = any(roles)
  );
$$;

-- Helper for checking note visibility (used by notes, note_links, and comments)
create or replace function public.can_access_note(p_note_id uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.notes n
    where n.id = p_note_id
      and (
        (n.visibility = 'Workspace' and public.is_workspace_member(n.workspace_id))
        or (n.visibility = 'Admins' and public.has_workspace_role(n.workspace_id, array['owner', 'admin']))
        or (n.visibility = 'Private' and n.created_by = auth.uid() and public.is_workspace_member(n.workspace_id))
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. PREVENT EDITORS FROM CHANGING notes.created_by
-- ----------------------------------------------------------------------------
create or replace function public.enforce_note_creator_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.created_by is distinct from old.created_by then
    if not public.has_workspace_role(old.workspace_id, array['owner', 'admin']) then
      raise exception 'Only workspace owners or admins can change notes.created_by';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notes_creator_immutable on public.notes;
create trigger trg_notes_creator_immutable
  before update on public.notes
  for each row
  execute function public.enforce_note_creator_immutable();

-- ----------------------------------------------------------------------------
-- 3. DROP ws_member_all AND CREATE EXPLICIT PER-OPERATION POLICIES
--    Rules:
--    - viewer: SELECT only
--    - editor: SELECT, INSERT, UPDATE, DELETE on business tables
--    - owner / admin: everything
--    - integrations: only owner / admin can INSERT, UPDATE, DELETE
--      (Note: client sync code writes to sync_logs & metric_snapshots, not
--       integrations, so editors can still run Calendar/Tasks/Analytics syncs.)
--    - notes (+ note_links & comments targeting notes): visibility enforced
-- ----------------------------------------------------------------------------

-- Standard business tables (14 tables; channels, notes, note_links, comments, integrations handled below)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'content_items',
    'content_status_history',
    'content_versions',
    'content_publications',
    'content_metrics',
    'projects',
    'tasks',
    'task_links',
    'leads',
    'outreach_activities',
    'appointments',
    'clients',
    'sync_logs',
    'metric_snapshots'
  ]
  loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "ws_member_all" on public.%I;', tbl);
    execute format('drop policy if exists "%s_select" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%s_insert" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%s_update" on public.%I;', tbl, tbl);
    execute format('drop policy if exists "%s_delete" on public.%I;', tbl, tbl);

    execute format(
      'create policy "%s_select" on public.%I for select using (public.has_workspace_role(workspace_id, array[''owner'', ''admin'', ''editor'', ''viewer'']));',
      tbl, tbl
    );
    execute format(
      'create policy "%s_insert" on public.%I for insert with check (public.has_workspace_role(workspace_id, array[''owner'', ''admin'', ''editor'']));',
      tbl, tbl
    );
    execute format(
      'create policy "%s_update" on public.%I for update using (public.has_workspace_role(workspace_id, array[''owner'', ''admin'', ''editor''])) with check (public.has_workspace_role(workspace_id, array[''owner'', ''admin'', ''editor'']));',
      tbl, tbl
    );
    execute format(
      'create policy "%s_delete" on public.%I for delete using (public.has_workspace_role(workspace_id, array[''owner'', ''admin'', ''editor'']));',
      tbl, tbl
    );
  end loop;
end $$;

-- channels: all active members SELECT; editor/admin/owner UPDATE; only owner / admin INSERT and DELETE
alter table public.channels enable row level security;
drop policy if exists "ws_member_all" on public.channels;
drop policy if exists "channels_select" on public.channels;
drop policy if exists "channels_insert" on public.channels;
drop policy if exists "channels_update" on public.channels;
drop policy if exists "channels_delete" on public.channels;

create policy "channels_select" on public.channels
  for select using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));

create policy "channels_insert" on public.channels
  for insert with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy "channels_update" on public.channels
  for update using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));

create policy "channels_delete" on public.channels
  for delete using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- integrations: all active members SELECT; only owner / admin write
alter table public.integrations enable row level security;
drop policy if exists "ws_member_all" on public.integrations;
drop policy if exists "integrations_select" on public.integrations;
drop policy if exists "integrations_insert" on public.integrations;
drop policy if exists "integrations_update" on public.integrations;
drop policy if exists "integrations_delete" on public.integrations;

create policy "integrations_select" on public.integrations
  for select using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));

create policy "integrations_insert" on public.integrations
  for insert with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy "integrations_update" on public.integrations
  for update using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy "integrations_delete" on public.integrations
  for delete using (public.has_workspace_role(workspace_id, array['owner', 'admin']));

-- Default created_by to the authenticated caller so inserts never silently store NULL
alter table public.notes
  alter column created_by set default auth.uid();

-- notes: visibility enforced across SELECT, INSERT, UPDATE, DELETE
--   Workspace -> all active members (SELECT); editor/admin/owner (write)
--   Admins    -> owner/admin only
--   Private   -> created_by = auth.uid() (and active member)
alter table public.notes enable row level security;
drop policy if exists "ws_member_all" on public.notes;
drop policy if exists "notes_select" on public.notes;
drop policy if exists "notes_insert" on public.notes;
drop policy if exists "notes_update" on public.notes;
drop policy if exists "notes_delete" on public.notes;

create policy "notes_select" on public.notes
  for select using (
    (visibility = 'Workspace' and public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']))
    or (visibility = 'Admins' and public.has_workspace_role(workspace_id, array['owner', 'admin']))
    or (visibility = 'Private' and created_by = auth.uid() and public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']))
  );

create policy "notes_insert" on public.notes
  for insert with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and (
      created_by = auth.uid()
      or public.has_workspace_role(workspace_id, array['owner', 'admin'])
    )
    and (
      visibility = 'Workspace'
      or (visibility = 'Admins' and public.has_workspace_role(workspace_id, array['owner', 'admin']))
      or (visibility = 'Private' and created_by = auth.uid())
    )
  );

create policy "notes_update" on public.notes
  for update
  using (
    (visibility = 'Workspace' and public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
    or (visibility = 'Admins' and public.has_workspace_role(workspace_id, array['owner', 'admin']))
    or (visibility = 'Private' and created_by = auth.uid() and public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and (
      visibility = 'Workspace'
      or (visibility = 'Admins' and public.has_workspace_role(workspace_id, array['owner', 'admin']))
      or (visibility = 'Private' and created_by = auth.uid())
    )
  );

create policy "notes_delete" on public.notes
  for delete using (
    (visibility = 'Workspace' and public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
    or (visibility = 'Admins' and public.has_workspace_role(workspace_id, array['owner', 'admin']))
    or (visibility = 'Private' and created_by = auth.uid() and public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
  );

-- note_links: must be able to access the parent note AND (if entity_type = 'note') the target note
alter table public.note_links enable row level security;
drop policy if exists "ws_member_all" on public.note_links;
drop policy if exists "note_links_select" on public.note_links;
drop policy if exists "note_links_insert" on public.note_links;
drop policy if exists "note_links_update" on public.note_links;
drop policy if exists "note_links_delete" on public.note_links;

create policy "note_links_select" on public.note_links
  for select using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer'])
    and public.can_access_note(note_id)
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

create policy "note_links_insert" on public.note_links
  for insert with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and public.can_access_note(note_id)
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

create policy "note_links_update" on public.note_links
  for update
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and public.can_access_note(note_id)
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and public.can_access_note(note_id)
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

create policy "note_links_delete" on public.note_links
  for delete using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and public.can_access_note(note_id)
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

-- comments: enforce note visibility when entity_type = 'note'
alter table public.comments enable row level security;
drop policy if exists "ws_member_all" on public.comments;
drop policy if exists "comments_select" on public.comments;
drop policy if exists "comments_insert" on public.comments;
drop policy if exists "comments_update" on public.comments;
drop policy if exists "comments_delete" on public.comments;

create policy "comments_select" on public.comments
  for select using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer'])
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

create policy "comments_insert" on public.comments
  for insert with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

create policy "comments_update" on public.comments
  for update
  using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  )
  with check (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

create policy "comments_delete" on public.comments
  for delete using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor'])
    and (entity_type <> 'note' or public.can_access_note(entity_id))
  );

-- ----------------------------------------------------------------------------
-- 4. COMPOSITE (workspace_id, id) UNIQUE KEYS + FOREIGN KEYS
--    Prevents cross-workspace references even for multi-workspace members.
--    Uses PostgreSQL 15+ ON DELETE SET NULL (col) so workspace_id is never nulled.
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
    execute format(
      'alter table public.%I add constraint %I unique (workspace_id, id);',
      tbl, tbl || '_workspace_id_id_key'
    );
  end loop;
end $$;

-- Drop existing single-column FKs and replace with composite FKs
alter table public.content_items
  drop constraint if exists content_items_parent_content_id_fkey,
  drop constraint if exists content_items_primary_channel_id_fkey,
  add constraint content_items_parent_content_ws_fkey
    foreign key (workspace_id, parent_content_id)
    references public.content_items (workspace_id, id)
    on delete set null (parent_content_id),
  add constraint content_items_primary_channel_ws_fkey
    foreign key (workspace_id, primary_channel_id)
    references public.channels (workspace_id, id)
    on delete restrict;

alter table public.content_status_history
  drop constraint if exists content_status_history_content_id_fkey,
  add constraint content_status_history_content_ws_fkey
    foreign key (workspace_id, content_id)
    references public.content_items (workspace_id, id)
    on delete cascade;

alter table public.content_versions
  drop constraint if exists content_versions_content_id_fkey,
  add constraint content_versions_content_ws_fkey
    foreign key (workspace_id, content_id)
    references public.content_items (workspace_id, id)
    on delete cascade;

alter table public.content_publications
  drop constraint if exists content_publications_content_id_fkey,
  drop constraint if exists content_publications_channel_id_fkey,
  add constraint content_publications_content_ws_fkey
    foreign key (workspace_id, content_id)
    references public.content_items (workspace_id, id)
    on delete cascade,
  add constraint content_publications_channel_ws_fkey
    foreign key (workspace_id, channel_id)
    references public.channels (workspace_id, id)
    on delete restrict;

alter table public.content_metrics
  drop constraint if exists content_metrics_publication_id_fkey,
  add constraint content_metrics_publication_ws_fkey
    foreign key (workspace_id, publication_id)
    references public.content_publications (workspace_id, id)
    on delete cascade;

alter table public.tasks
  drop constraint if exists tasks_project_id_fkey,
  add constraint tasks_project_ws_fkey
    foreign key (workspace_id, project_id)
    references public.projects (workspace_id, id)
    on delete set null (project_id);

alter table public.task_links
  drop constraint if exists task_links_task_id_fkey,
  add constraint task_links_task_ws_fkey
    foreign key (workspace_id, task_id)
    references public.tasks (workspace_id, id)
    on delete cascade;

alter table public.note_links
  drop constraint if exists note_links_note_id_fkey,
  add constraint note_links_note_ws_fkey
    foreign key (workspace_id, note_id)
    references public.notes (workspace_id, id)
    on delete cascade;

alter table public.outreach_activities
  drop constraint if exists outreach_activities_lead_id_fkey,
  add constraint outreach_activities_lead_ws_fkey
    foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id)
    on delete cascade;

alter table public.appointments
  drop constraint if exists appointments_lead_id_fkey,
  add constraint appointments_lead_ws_fkey
    foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id)
    on delete cascade;

alter table public.clients
  drop constraint if exists clients_lead_id_fkey,
  add constraint clients_lead_ws_fkey
    foreign key (workspace_id, lead_id)
    references public.leads (workspace_id, id)
    on delete set null (lead_id);

alter table public.sync_logs
  drop constraint if exists sync_logs_integration_id_fkey,
  add constraint sync_logs_integration_ws_fkey
    foreign key (workspace_id, integration_id)
    references public.integrations (workspace_id, id)
    on delete set null (integration_id);

alter table public.metric_snapshots
  drop constraint if exists metric_snapshots_integration_id_fkey,
  add constraint metric_snapshots_integration_ws_fkey
    foreign key (workspace_id, integration_id)
    references public.integrations (workspace_id, id)
    on delete set null (integration_id);

-- ----------------------------------------------------------------------------
-- 5. POLYMORPHIC REFERENCE VALIDATION TRIGGER
--    Rejects unknown entity_type or entity_id outside NEW.workspace_id
--    on task_links, note_links, and comments.
-- ----------------------------------------------------------------------------
create or replace function public.validate_polymorphic_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exists boolean := false;
begin
  case new.entity_type
    when 'content' then
      select exists (
        select 1 from public.content_items
        where id = new.entity_id and workspace_id = new.workspace_id
      ) into v_exists;
    when 'task' then
      select exists (
        select 1 from public.tasks
        where id = new.entity_id and workspace_id = new.workspace_id
      ) into v_exists;
    when 'lead' then
      select exists (
        select 1 from public.leads
        where id = new.entity_id and workspace_id = new.workspace_id
      ) into v_exists;
    when 'project' then
      select exists (
        select 1 from public.projects
        where id = new.entity_id and workspace_id = new.workspace_id
      ) into v_exists;
    when 'note' then
      select exists (
        select 1 from public.notes
        where id = new.entity_id and workspace_id = new.workspace_id
      ) into v_exists;
    else
      raise exception 'Unknown entity_type "%" on table %', new.entity_type, tg_table_name;
  end case;

  if not v_exists then
    raise exception 'Referenced % (%) does not exist in workspace %', new.entity_type, new.entity_id, new.workspace_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_task_links on public.task_links;
create trigger trg_validate_task_links
  before insert or update on public.task_links
  for each row execute function public.validate_polymorphic_link();

drop trigger if exists trg_validate_note_links on public.note_links;
create trigger trg_validate_note_links
  before insert or update on public.note_links
  for each row execute function public.validate_polymorphic_link();

drop trigger if exists trg_validate_comments on public.comments;
create trigger trg_validate_comments
  before insert or update on public.comments
  for each row execute function public.validate_polymorphic_link();
