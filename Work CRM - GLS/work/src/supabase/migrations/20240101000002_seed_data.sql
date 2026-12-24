-- Supabase Seed Data for Work CRM Platform
-- =======================================================

-- =======================================================
-- Initial Users (from Supabase Auth)
-- These would be created via signup or admin onboarding
-- =======================================================

-- =======================================================
-- Sample Companies
-- =======================================================

insert into public.companies (id, name, industry, size, website) values
  (gen_random_uuid(), 'Growth Lift Studio', 'Marketing Agency', 'small', 'https://growthliftstudio.in'),
  (gen_random_uuid(), 'Coastal Home Improvements', 'Home Improvement', 'medium', 'https://coastal-home.com'),
  (gen_random_uuid(), 'Mountain Valley Builders', 'Construction', 'large', 'https://mountainvalley-builders.com'),
  (gen_random_uuid(), 'Riverfront Renovations', 'Renovation', 'small', 'https://riverfront-renovations.com');

-- =======================================================
-- Sample Projects
-- =======================================================

insert into public.projects (id, company_id, name, description, status, type, value, start_date, end_date) values
  (gen_random_uuid(), (select id from public.companies where name = 'Coastal Home Improvements'), 'Kitchen Remodel 2024', 'Full kitchen renovation with modern appliances', 'active', 'renovation', 45000, '2024-03-01', '2024-08-15'),
  (gen_random_uuid(), (select id from public.companies where name = 'Coastal Home Improvements'), 'Bathroom Addition', 'Guest bathroom addition with luxury fixtures', 'active', 'renovation', 28000, '2024-04-15', '2024-11-30'),
  (gen_random_uuid(), (select id from public.companies where name = 'Mountain Valley Builders'), 'Commercial Office Build', 'New 5,000 sq ft office space', 'planning', 'construction', 500000, '2024-06-01', '2025-12-31'),
  (gen_random_uuid(), (select id from public.companies where name = 'Riverfront Renovations'), 'Beach House Restoration', 'Coastal property restoration and repair', 'active', 'renovation', 120000, '2024-02-15', '2025-01-31');

-- =======================================================
-- Sample Leads/Prospects
-- =======================================================

insert into public.leads (id, company_id, first_name, last_name, email, phone, source, status, score) values
  (gen_random_uuid(), (select id from public.companies where name = 'Coastal Home Improvements'), 'John', 'Doe', 'john.doe@example.com', '555-0101', 'website', 'qualified', 85.5),
  (gen_random_uuid(), (select id from public.companies where name = 'Coastal Home Improvements'), 'Jane', 'Smith', 'jane.smith@example.com', '555-0102', 'referral', 'new', 0),
  (gen_random_uuid(), (select id from public.companies where name = 'Mountain Valley Builders'), 'Robert', 'Johnson', 'robert.j@example.com', '555-0103', 'ad', 'contacted', 60),
  (gen_random_uuid(), (select id from public.companies where name = 'Riverfront Renovations'), 'Maria', 'Garcia', 'maria.g@example.com', '555-0104', 'website', 'qualified', 92),
  (gen_random_uuid(), (select id from public.companies where name = 'Riverfront Renovations'), 'David', 'Lee', 'david.l@example.com', '555-0105', 'cold_call', 'new', 0);

-- =======================================================
-- Sample Deals
-- =======================================================

insert into public.deals (id, lead_id, project_id, name, value, stage, probability) values
  (gen_random_uuid(), (select id from public.leads where email = 'john.doe@example.com'), (select id from public.projects where name = 'Kitchen Remodel 2024'), 'Kitchen Remodel Deal', 45000, 'proposal', 75),
  (gen_random_uuid(), (select id from public.leads where email = 'maria.g@example.com'), (select id from public.projects where name = 'Beach House Restoration'), 'Beach House Restoration Deal', 120000, 'negotiation', 90),
  (gen_random_uuid(), null, (select id from public.projects where name = 'Commercial Office Build'), 'Office Build Deal', 500000, 'prospecting', 15);

-- =======================================================
-- Sample Tasks
-- =======================================================

insert into public.tasks (id, title, description, status, priority, type, project_id, assigned_to) values
  (gen_random_uuid(), 'Design kitchen layout', 'Create detailed kitchen layout with client', 'todo', 'high', 'design', (select id from public.projects where name = 'Kitchen Remodel 2024'), null),
  (gen_random_uuid(), 'Select appliances', 'Choose kitchen appliances and finishes', 'todo', 'high', 'design', (select id from public.projects where name = 'Kitchen Remodel 2024'), null),
  (gen_random_uuid(), 'Progress meeting', 'Weekly progress check-in with Coastal Home Improvements', 'in_progress', 'medium', 'ops', (select id from public.projects where name = 'Kitchen Remodel 2024'), null),
  (gen_random_uuid(), 'Structural engineering review', 'Review structural plans for office build', 'todo', 'high', 'design', (select id from public.projects where name = 'Commercial Office Build'), null),
  (gen_random_uuid(), 'Permit submission', 'Submit building permits for beach house restoration', 'todo', 'high', 'ops', (select id from public.projects where name = 'Beach House Restoration'), null);

-- =======================================================
-- Sample Content Articles
-- =======================================================

insert into public.content_articles (id, title, slug, excerpt, content, status, type, author_id, tags, meta_title, meta_description) values
  (gen_random_uuid(), 'Kitchen Remodeling Trends 2024', 'kitchen-remodeling-trends-2024', 'Discover the top kitchen remodeling trends for 2024', 'Full content about 2024 kitchen trends', 'published', 'article', null, '["trends", "kitchen", "2024"]', 'Kitchen Remodeling Trends 2024', 'Top kitchen remodeling trends for 2024'),
  (gen_random_uuid(), 'Bathroom Renovation Guide', 'bathroom-renovation-guide', 'A comprehensive guide to bathroom renovation', 'Full guide content about bathrooms', 'published', 'article', null, '["renovation", "bathroom", "guide"]', 'Bathroom Renovation Guide', 'Comprehensive bathroom renovation guide'),
  (gen_random_uuid(), 'Commercial Office Building Process', 'commercial-office-building-process', 'Understanding the commercial office building process', 'Full content about commercial building', 'published', 'article', null, '["commercial", "office", "building"]', 'Commercial Office Building Process', 'Understanding commercial office building process');

-- =======================================================
-- Sample Analytics Events (sample data - would be tracked via client)
-- =======================================================

-- These are just structural placeholders; actual events would be tracked client-side

-- =======================================================
-- Sample Knowledge Base Articles
-- =======================================================

insert into public.knowledge_articles (id, title, slug, content, category, status, author_id, tags) values
  (gen_random_uuid(), 'Supabase Setup Guide', 'supabase-setup-guide', 'Complete guide to setting up Supabase for your project', 'platform', 'published', null, '["supabase", "setup", "guide"]'),
  (gen_random_uuid(), 'Tailwind CSS v4 Migration', 'tailwindcss-v4-migration', 'Migrating from Tailwind v3 to v4: what you need to know', 'styling', 'published', null, '["tailwind", "v4", "migration"]'),
  (gen_random_uuid(), 'React 19 Best Practices', 'react-19-best-practices', 'Best practices for building with React 19', 'development', 'published', null, '["react", "19", "best-practices"]');

-- =======================================================
-- Sample Integrations
-- =======================================================

insert into public.integrations (id, name, type, config, status) values
  (gen_random_uuid(), 'Formspree', 'webhook', '{"endpoint": "https://formspree.io/f/abc123"}', 'active'),
  (gen_random_uuid(), 'Google Analytics', 'api', '{"measurement_id": "G-ABCDEFGHIJ"}', 'active'),
  (gen_random_uuid(), 'Zapier', 'zapier', '{"zap_id": "zap_abc123"}', 'pending');