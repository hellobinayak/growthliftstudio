-- ============================================================================
-- WORK — Business Operating Platform (Growth Lift Studio)
-- Dedicated Supabase PostgreSQL Schema + Row Level Security (RLS)
-- Safe to run in Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. UTILITY: updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. IDENTITY & WORKSPACE
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  timezone text default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  owner_id uuid references auth.users(id) on delete set null,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor', 'viewer')) default 'editor',
  status text not null check (status in ('active', 'invited', 'inactive')) default 'active',
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- Membership helper for RLS policies
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = auth.uid()
      and wm.status = 'active'
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. CONTENT STUDIO
-- ----------------------------------------------------------------------------
create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  platform text not null,
  channel_url text default '',
  brand text default 'GrowthLift Studio',
  external_account_id text,
  status text not null check (status in ('active', 'inactive')) default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  parent_content_id uuid references public.content_items(id) on delete set null,
  primary_channel_id uuid references public.channels(id) on delete restrict,
  title text not null,
  description text default '',
  type text not null default 'Video',
  objective text not null default 'Education',
  status text not null default 'Idea',
  priority text not null check (priority in ('Low', 'Normal', 'High')) default 'Normal',
  assignee_id uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  due_date date,
  draft_body text default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_status_history (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  content_id uuid not null references public.content_items(id) on delete cascade,
  old_status text,
  new_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  changed_at timestamptz not null default now()
);

create table if not exists public.content_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  content_id uuid not null references public.content_items(id) on delete cascade,
  version_number integer not null,
  body text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.content_publications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  content_id uuid not null references public.content_items(id) on delete cascade,
  channel_id uuid not null references public.channels(id) on delete restrict,
  status text not null check (status in ('Scheduled', 'Published')) default 'Scheduled',
  scheduled_at timestamptz,
  published_at timestamptz,
  external_content_id text,
  url text default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.content_metrics (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  publication_id uuid not null references public.content_publications(id) on delete cascade,
  metric_date date not null,
  views bigint not null default 0,
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  watch_time_seconds bigint not null default 0,
  subscribers_gained bigint not null default 0,
  engagement_count bigint not null default 0,
  source text not null default 'manual',
  raw_metrics jsonb not null default '{}'::jsonb,
  fetched_at timestamptz not null default now(),
  unique (publication_id, metric_date, source)
);

-- ----------------------------------------------------------------------------
-- 4. DAILY OPERATIONS (PROJECTS, TASKS, KNOWLEDGE HUB)
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text default '',
  status text not null check (status in ('active', 'completed')) default 'active',
  owner_id uuid references auth.users(id) on delete set null,
  start_date date,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text default '',
  status text not null check (status in ('todo', 'in-progress', 'done')) default 'todo',
  priority text not null check (priority in ('Low', 'Normal', 'High', 'Urgent')) default 'Normal',
  assigned_to uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  due_date date,
  completed_at timestamptz,
  source text not null default 'manual', -- 'manual' | 'google_calendar' | 'google_tasks'
  external_event_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, source, external_event_id)
);

create table if not exists public.task_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  entity_type text not null, -- 'content' | 'lead' | 'project'
  entity_id uuid not null
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  body text default '',
  category text not null default 'SOP',
  visibility text not null check (visibility in ('Workspace', 'Admins', 'Private')) default 'Workspace',
  tags text[] not null default '{}',
  source_url text,
  last_verified_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.note_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  note_id uuid not null references public.notes(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null, -- 'content' | 'task' | 'lead' | 'note'
  entity_id uuid not null,
  user_id uuid references auth.users(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. CRM & OUTREACH
-- ----------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  business_name text not null,
  contact_name text default '',
  niche text default '',
  country text default 'USA',
  website text default '',
  email text default '',
  phone text default '',
  source text not null default 'Cold Call',
  status text not null default 'New',
  deal_value numeric(12, 2) not null default 0,
  assigned_to uuid references auth.users(id) on delete set null,
  next_follow_up date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outreach_activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  type text not null,
  direction text not null check (direction in ('Outbound', 'Inbound')) default 'Outbound',
  outcome text default '',
  notes text default '',
  performed_by uuid references auth.users(id) on delete set null,
  occurred_at timestamptz not null default now(),
  next_follow_up date
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  scheduled_at timestamptz not null,
  status text not null check (status in ('Scheduled', 'Completed', 'Canceled')) default 'Scheduled',
  meeting_url text default '',
  notes text default '',
  assigned_to uuid references auth.users(id) on delete set null,
  external_event_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  client_name text not null,
  contract_value numeric(12, 2) not null default 0,
  status text not null check (status in ('active', 'paused', 'churned')) default 'active',
  start_date date,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. INTEGRATIONS & ANALYTICS SNAPSHOTS
-- ----------------------------------------------------------------------------
create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  provider text not null, -- 'google_calendar' | 'google_tasks' | 'youtube' | 'ga4' | 'gsc' | 'meta' | 'gohighlevel'
  account_name text default '',
  external_account_id text default '',
  connection_status text not null default 'not_connected',
  scopes text[] not null default '{}',
  connected_by uuid references auth.users(id) on delete set null,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider, external_account_id)
);

create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid references public.integrations(id) on delete set null,
  provider text not null,
  sync_type text not null default 'manual',
  status text not null check (status in ('success', 'pending', 'failed')) default 'pending',
  records_processed integer not null default 0,
  error_message text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  integration_id uuid references public.integrations(id) on delete set null,
  entity_type text not null,
  entity_external_id text not null,
  metric_name text not null,
  metric_value numeric not null,
  dimensions jsonb not null default '{}'::jsonb,
  period_start date not null,
  period_end date not null,
  captured_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. INDEXES
-- ----------------------------------------------------------------------------
create index if not exists idx_content_items_ws_status on public.content_items (workspace_id, status);
create index if not exists idx_content_items_due_date on public.content_items (due_date);
create index if not exists idx_tasks_ws_status on public.tasks (workspace_id, status);
create index if not exists idx_tasks_due_date on public.tasks (due_date);
create index if not exists idx_leads_ws_status on public.leads (workspace_id, status);
create index if not exists idx_appointments_ws_scheduled on public.appointments (workspace_id, scheduled_at);
create index if not exists idx_sync_logs_ws_started on public.sync_logs (workspace_id, started_at desc);

-- ----------------------------------------------------------------------------
-- 8. UPDATED_AT TRIGGERS
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'workspaces', 'channels', 'content_items',
    'projects', 'tasks', 'notes', 'leads', 'integrations'
  ]
  loop
    execute format('drop trigger if exists set_updated_at_%I on public.%I;', t, t);
    execute format(
      'create trigger set_updated_at_%I before update on public.%I for each row execute function public.handle_updated_at();',
      t, t
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;

drop policy if exists "profiles_self" on public.profiles;
create policy "profiles_self" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "workspaces_member_select" on public.workspaces;
create policy "workspaces_member_select" on public.workspaces
  for select using (owner_id = auth.uid() or public.is_workspace_member(id));

drop policy if exists "workspaces_owner_manage" on public.workspaces;
create policy "workspaces_owner_manage" on public.workspaces
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "workspace_members_read" on public.workspace_members;
create policy "workspace_members_read" on public.workspace_members
  for select using (user_id = auth.uid() or public.is_workspace_member(workspace_id));

-- Apply workspace-scoped RLS across all business tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'channels', 'content_items', 'content_status_history', 'content_versions',
    'content_publications', 'content_metrics', 'projects', 'tasks', 'task_links',
    'notes', 'note_links', 'comments', 'leads', 'outreach_activities',
    'appointments', 'clients', 'integrations', 'sync_logs', 'metric_snapshots'
  ]
  loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "ws_member_all" on public.%I;', tbl);
    execute format(
      'create policy "ws_member_all" on public.%I for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));',
      tbl
    );
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 10. INITIAL WORKSPACE SEED (Growth Lift Studio)
-- ----------------------------------------------------------------------------
insert into public.workspaces (name, slug)
values ('Growth Lift Studio', 'growth-lift-studio')
on conflict (slug) do nothing;
