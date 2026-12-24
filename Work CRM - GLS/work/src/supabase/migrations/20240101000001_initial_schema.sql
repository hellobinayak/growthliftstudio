-- Supabase Initial Schema Migration for Work CRM Platform
-- =======================================================

-- Enable UUID extension
create extension if not exists "uuid-oss";

-- =======================================================
-- Core Tables
-- =======================================================

-- Users table - extends Supabase auth users
create table if not exists public.users (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'user',
  company text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint users_email_unique unique (email)
);

alter table public.users enable row level security;

create trigger handle_users_updated_at
  before update on public.users
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Companies (Agency/Client Companies)
-- =======================================================

create table if not exists public.companies (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  industry text,
  size text,
  website text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint companies_name_unique unique (name)
);

alter table public.companies enable row level security;

create trigger handle_companies_updated_at
  before update on public.companies
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Projects (Client Projects)
-- =======================================================

create table if not exists public.projects (
  id uuid references auth.users on delete cascade primary key,
  company_id uuid references public.companies on delete cascade,
  name text not null,
  description text,
  status text not null default 'active',
  type text,
  value decimal(12, 2),
  start_date date,
  end_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint projects_name_unique unique (company_id, name)
);

alter table public.projects enable row level security;

create trigger handle_projects_updated_at
  before update on public.projects
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Leads/Prospects (CRM)
-- =======================================================

create table if not exists public.leads (
  id uuid references auth.users on delete cascade primary key,
  company_id uuid references public.companies on delete cascade,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  source text,  -- 'website', 'referral', 'ad', 'cold_call', etc.
  status text not null default 'new',
  score decimal(5, 2) default 0,
  assigned_to uuid references auth.users on delete set null,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint leads_email_unique unique (email, company_id)
);

alter table public.leads enable row level security;

create trigger handle_leads_updated_at
  before update on public.leads
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Deals/Pipelines (CRM Sales)
-- =======================================================

create table if not exists public.deals (
  id uuid references auth.users on delete cascade primary key,
  lead_id uuid references public.leads on delete set null,
  project_id uuid references public.projects on delete set null,
  name text not null,
  value decimal(12, 2) not null,
  stage text not null default 'prospecting',
  probability integer default 0,  -- 0-100
  expected_value decimal(12, 2) generated always as (value * probability / 100) stored,
  closed_at timestamp with time zone,
  lost_reason text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint deals_name_unique unique (lead_id, name)
);

alter table public.deals enable row level security;

create trigger handle_deals_updated_at
  before update on public.deals
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Tasks (Tasks & Projects)
-- =======================================================

create table if not exists public.tasks (
  id uuid references auth.users on delete cascade primary key,
  title text not null,
  description text,
  status text not null default 'todo',
  priority text not null default 'medium',
  type text,  -- 'development', 'design', 'marketing', 'sales', 'ops'
  project_id uuid references public.projects on delete cascade,
  assigned_to uuid references auth.users on delete set null,
  due_date date,
  completed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint tasks_title_unique unique (project_id, title)
);

alter table public.tasks enable row level security;

create trigger handle_tasks_updated_at
  before update on public.tasks
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Content Articles/Blog Posts
-- =======================================================

create table if not exists public.content_articles (
  id uuid references auth.users on delete cascade primary key,
  title text not null,
  slug text not null,
  excerpt text,
  content text not null,
  status text not null default 'draft',  -- 'draft', 'published', 'archived'
  type text not null default 'article',  -- 'article', 'case_study', 'blog_post'
  category text,
  author_id uuid references auth.users on delete set null,
  tags jsonb default '[]',
  meta_title text,
  meta_description text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint content_articles_slug_unique unique (slug)
);

alter table public.content_articles enable row level security;

create trigger handle_content_articles_updated_at
  before update on public.content_articles
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Analytics Events/Metrics
-- =======================================================

create table if not exists public.analytics_events (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  properties jsonb default '{}',
  user_id uuid references public.users on delete set null,
  company_id uuid references public.companies on delete set null,
  project_id uuid references public.projects on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  constraint analytics_events_name_unique unique (name, user_id, company_id)
);

alter table public.analytics_events enable row level security;

create trigger handle_analytics_events_updated_at
  before update on public.analytics_events
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Knowledge Base Articles
-- =======================================================

create table if not exists public.knowledge_articles (
  id uuid references auth.users on delete cascade primary key,
  title text not null,
  slug text not null,
  content text not null,
  category text,
  status text not null default 'draft',  -- 'draft', 'published', 'archived'
  author_id uuid references auth.users on delete set null,
  tags jsonb default '[]',
  view_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint knowledge_articles_slug_unique unique (slug)
);

alter table public.knowledge_articles enable row level security;

create trigger handle_knowledge_articles_updated_at
  before update on public.knowledge_articles
  for each row
  execute function handle_updated_at();

-- =======================================================
-- Integrations
-- =======================================================

create table if not exists public.integrations (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  type text not null,  -- 'api', 'webhook', 'zapier', 'make', etc.
  config jsonb default '{}',
  status text not null default 'pending',  -- 'pending', 'active', 'error'
  last_checked timestamp with time zone,
  error_message text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now()),
  constraint integrations_name_unique unique (name)
);

alter table public.integrations enable row level security;

create trigger handle_integrations_updated_at
  before update on public.integrations
  for each row
  execute function handle_updated_at();

-- =======================================================
-- RLS Policies
-- =======================================================

-- Users RLS
create policy "Users can read own data" on public.users
  for select using (auth.uid() = id);

create policy "Users can update own data" on public.users
  for update using (auth.uid() = id);

-- Companies RLS
create policy "Companies are viewable by authenticated users" on public.companies
  for select using (true);

-- Projects RLS
create policy "Projects are viewable by company members" on public.projects
  for select using (
    exists (select 1 from public.companies where id = company_id)
  );

-- Leads RLS
create policy "Leads are viewable by company members" on public.leads
  for select using (
    exists (select 1 from public.companies where id = company_id)
  );

-- Deals RLS
create policy "Deals are viewable by project members" on public.deals
  for select using (
    exists (select 1 from public.projects where id = project_id)
  );

-- Tasks RLS
create policy "Tasks are viewable by project members" on public.tasks
  for select using (
    exists (select 1 from public.projects where id = project_id)
  );

-- Content Articles RLS
create policy "Content articles are viewable by authenticated users" on public.content_articles
  for select using (true);

-- Analytics Events RLS
create policy "Analytics events are viewable by authenticated users" on public.analytics_events
  for select using (true);

-- Knowledge Articles RLS
create policy "Knowledge articles are viewable by authenticated users" on public.knowledge_articles
  for select using (true);

-- Integrations RLS
create policy "Integrations are viewable by authenticated users" on public.integrations
  for select using (true);

-- =======================================================
-- Helper Functions
-- =======================================================

create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language 'plpgsql' strict;