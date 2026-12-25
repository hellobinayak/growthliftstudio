-- ============================================================================
-- WORK — Phase 1: Shared Foundations, Lead Grid, Import & Cold Calling
-- Backward-compatible additive migration (does NOT drop/truncate user data).
-- Run ONLY after review on staging/production Supabase SQL Editor.
-- Rollback: supabase/rollbacks/20261225000001_phase1_crm_foundations_rollback.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SOFT DELETE (TRASH) COLUMNS ON CORE TABLES
-- ----------------------------------------------------------------------------
alter table public.leads         add column if not exists deleted_at timestamptz;
alter table public.tasks         add column if not exists deleted_at timestamptz;
alter table public.notes         add column if not exists deleted_at timestamptz;
alter table public.content_items add column if not exists deleted_at timestamptz;
alter table public.projects      add column if not exists deleted_at timestamptz;
alter table public.appointments  add column if not exists deleted_at timestamptz;

create index if not exists idx_leads_ws_active         on public.leads (workspace_id) where deleted_at is null;
create index if not exists idx_tasks_ws_active         on public.tasks (workspace_id) where deleted_at is null;
create index if not exists idx_notes_ws_active         on public.notes (workspace_id) where deleted_at is null;
create index if not exists idx_content_items_ws_active on public.content_items (workspace_id) where deleted_at is null;

-- ----------------------------------------------------------------------------
-- 2. EXTEND public.leads FOR RICH CRM & COLD CALLING
-- ----------------------------------------------------------------------------
alter table public.leads
  add column if not exists phones           jsonb not null default '[]'::jsonb,
  add column if not exists emails           jsonb not null default '[]'::jsonb,
  add column if not exists company_name     text default '',
  add column if not exists temperature      text not null default 'Warm'
    check (temperature in ('Hot', 'Warm', 'Cold')),
  add column if not exists qualification    text not null default 'Unqualified'
    check (qualification in ('Unqualified', 'MQL', 'SQL', 'Disqualified')),
  add column if not exists priority         text not null default 'Normal'
    check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  add column if not exists attempt_count    integer not null default 0,
  add column if not exists do_not_call      boolean not null default false,
  add column if not exists tags             text[] not null default '{}',
  add column if not exists custom_fields    jsonb not null default '{}'::jsonb,
  add column if not exists last_contact_at  timestamptz,
  add column if not exists phone_normalized text generated always as (
    regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g')
  ) stored,
  add column if not exists email_normalized text generated always as (
    lower(trim(coalesce(email, '')))
  ) stored;

create index if not exists idx_leads_ws_phone_norm on public.leads (workspace_id, phone_normalized) where phone_normalized <> '';
create index if not exists idx_leads_ws_email_norm on public.leads (workspace_id, email_normalized) where email_normalized <> '';
create index if not exists idx_leads_ws_dnc        on public.leads (workspace_id, do_not_call);
create index if not exists idx_leads_ws_temp       on public.leads (workspace_id, temperature);
create index if not exists idx_leads_ws_followup   on public.leads (workspace_id, next_follow_up);

-- ----------------------------------------------------------------------------
-- 3. EXTEND public.outreach_activities FOR COLD CALLING METRICS
-- ----------------------------------------------------------------------------
alter table public.outreach_activities
  add column if not exists duration_seconds integer,
  add column if not exists script_id        uuid;

-- ----------------------------------------------------------------------------
-- 4. SAVED VIEWS (workspace-scoped table filters / column layouts)
-- ----------------------------------------------------------------------------
create table if not exists public.saved_views (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  module       text not null check (module in ('leads', 'tasks', 'content', 'notes', 'pipeline')),
  name         text not null,
  config       jsonb not null default '{}'::jsonb,
  created_by   uuid references auth.users(id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_saved_views_ws_module on public.saved_views (workspace_id, module);

drop trigger if exists set_updated_at_saved_views on public.saved_views;
create trigger set_updated_at_saved_views
  before update on public.saved_views
  for each row execute function public.handle_updated_at();

alter table public.saved_views enable row level security;
drop policy if exists "saved_views_select" on public.saved_views;
drop policy if exists "saved_views_insert" on public.saved_views;
drop policy if exists "saved_views_update" on public.saved_views;
drop policy if exists "saved_views_delete" on public.saved_views;

create policy "saved_views_select" on public.saved_views
  for select using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
create policy "saved_views_insert" on public.saved_views
  for insert with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "saved_views_update" on public.saved_views
  for update using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "saved_views_delete" on public.saved_views
  for delete using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));

-- ----------------------------------------------------------------------------
-- 5. CALL SCRIPTS (workspace-scoped reusable cold call scripts)
-- ----------------------------------------------------------------------------
create table if not exists public.call_scripts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title        text not null,
  category     text not null default 'Cold Call',
  body         text not null default '',
  is_default   boolean not null default false,
  created_by   uuid references auth.users(id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_call_scripts_ws on public.call_scripts (workspace_id);

drop trigger if exists set_updated_at_call_scripts on public.call_scripts;
create trigger set_updated_at_call_scripts
  before update on public.call_scripts
  for each row execute function public.handle_updated_at();

alter table public.call_scripts enable row level security;
drop policy if exists "call_scripts_select" on public.call_scripts;
drop policy if exists "call_scripts_insert" on public.call_scripts;
drop policy if exists "call_scripts_update" on public.call_scripts;
drop policy if exists "call_scripts_delete" on public.call_scripts;

create policy "call_scripts_select" on public.call_scripts
  for select using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
create policy "call_scripts_insert" on public.call_scripts
  for insert with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "call_scripts_update" on public.call_scripts
  for update using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "call_scripts_delete" on public.call_scripts
  for delete using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));
