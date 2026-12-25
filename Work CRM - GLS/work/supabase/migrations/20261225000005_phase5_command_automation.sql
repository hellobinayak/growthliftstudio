-- ============================================================================
-- WORK — Phase 5: Notifications & Toggleable Automation Rules
-- Backward-compatible additive migration (does NOT drop/truncate user data).
-- Rollback: supabase/rollbacks/20261225000005_phase5_command_automation_rollback.sql
-- ============================================================================

create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id      uuid references auth.users(id) on delete cascade,
  title        text not null,
  body         text default '',
  category     text not null default 'info',
  entity_type  text,
  entity_id    uuid,
  link_path    text,
  is_read      boolean not null default false,
  created_at   timestamptz not null default now()
);

create index if not exists idx_notifications_ws_unread on public.notifications (workspace_id, is_read, created_at desc);

alter table public.notifications enable row level security;
drop policy if exists "notifications_select" on public.notifications;
drop policy if exists "notifications_insert" on public.notifications;
drop policy if exists "notifications_update" on public.notifications;
drop policy if exists "notifications_delete" on public.notifications;

create policy "notifications_select" on public.notifications
  for select using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer'])
    and (user_id is null or user_id = auth.uid())
  );
create policy "notifications_insert" on public.notifications
  for insert with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "notifications_update" on public.notifications
  for update using (
    public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer'])
    and (user_id is null or user_id = auth.uid())
  );
create policy "notifications_delete" on public.notifications
  for delete using (
    public.has_workspace_role(workspace_id, array['owner', 'admin'])
    or user_id = auth.uid()
  );

create table if not exists public.automation_rules (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  rule_key     text not null,
  label        text not null,
  description  text default '',
  enabled      boolean not null default true,
  updated_at   timestamptz not null default now(),
  unique (workspace_id, rule_key)
);

alter table public.automation_rules enable row level security;
drop policy if exists "automation_rules_select" on public.automation_rules;
drop policy if exists "automation_rules_insert" on public.automation_rules;
drop policy if exists "automation_rules_update" on public.automation_rules;
drop policy if exists "automation_rules_delete" on public.automation_rules;

create policy "automation_rules_select" on public.automation_rules
  for select using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
create policy "automation_rules_insert" on public.automation_rules
  for insert with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));
create policy "automation_rules_update" on public.automation_rules
  for update using (public.has_workspace_role(workspace_id, array['owner', 'admin']))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']));
create policy "automation_rules_delete" on public.automation_rules
  for delete using (public.has_workspace_role(workspace_id, array['owner', 'admin']));
