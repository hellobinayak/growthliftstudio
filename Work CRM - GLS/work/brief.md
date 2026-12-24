# WORK — Section-by-Section Product & UX Brief

**Workspace:** GrowthLift Studio  
**Version:** 1.0  
**Purpose:** Research-backed specification detailing what every section of **Work** should contain—benchmarking modern web applications (**Linear, Vercel, PostHog, Attio, HubSpot, Pipedrive, Notion, Airtable**) rather than generic dashboard templates.

---

## Executive Summary & Core Philosophy

An internal business operating system succeeds when it optimizes for **low cognitive load, high information density, and fast execution**—not visual decoration.

| Principle | What to Do | What to Avoid ("AI Slop") |
| :--- | :--- | :--- |
| **Visual Hierarchy** | Luminance stacking (`#08111A` canvas → `#0B1622` shell → `#101E2E` panel → `#162638` overlay) + 1px hairline borders (`rgba(255,255,255,0.08)`). | Glassmorphism, heavy drop shadows, neon glowing borders, multi-color mesh gradients. |
| **Color Discipline** | 85–90% neutral dark surfaces and soft white text (`#F1F5F9` / `#94A3B8` / `#64748B`). One brand accent (`#00C2E0`) used sparingly for active states and primary data series. | Rainbow chart palettes, bright accent text on every label, pure `#000000` canvas. |
| **Data Readability** | `tabular-nums` on every KPI, delta, chart axis, and table column. Right-align numeric columns; left-align text. | Proportional numbers that jitter when updated, giant 48px+ hero KPIs that waste viewport space. |
| **Connected Records** | Everything links to a real business activity (content item, lead, task, SOP, publication). | Isolated screens that force users to remember where information lives. |
| **Data Integrity** | Show unavailable metrics explicitly as `Unavailable` / `—`, never `0`. Label mock/placeholder records as `Sample data`. | Fake estimates or silently blending cumulative totals as daily deltas. |

---

## 1. Global Application Shell

**Primary Goal:** Give every team member instant navigation, search, and record creation from anywhere in Work without wasting horizontal space.  
**Benchmarks:** Linear (narrow rail + `Cmd+K`), Vercel (clean sticky header), PostHog (compact controls).

### What It Must Contain
- **Narrow Icon Sidebar (Desktop, `w-14`)**
  - Top: Workspace brand mark (`W` / GrowthLift Studio switcher).
  - Primary links: **Overview, Content, CRM, Tasks, Knowledge, Integrations, Analytics**.
  - Bottom anchor: **Settings**, team profile avatar.
  - Visual cues: active left cyan indicator (`2px`), subtle fill, hover label tooltips.
- **Mobile Navigation (`< md`)**
  - Slim top header bar (`h-12`) with menu toggle opening a slide-over drawer with icon + text labels.
- **Sticky Page Top Bar**
  - Left: Page title, workspace context / breadcrumb, optional data status badge (`Sample data` / `Synced`).
  - Right: Contextual controls (date range picker, view switcher, filter trigger, refresh button, primary CTA like `+ New`).
- **Global Command Palette (`Cmd/Ctrl + K`)** *(Phase 2)*
  - Cross-module search across Content, Leads, Tasks, Notes/SOPs, Channels.
  - Quick actions: Create content idea, Add lead, Create task, New note, Jump to page.
- **Notification Center** *(Phase 2)*
  - Meaningful events only: assignments, review requests, overdue alerts, comments, sync failures.

### What NOT to Build
- No wide, always-expanded `260px` sidebar filled with marketing graphics.
- No separate duplicate navigation bar inside every module.

---

## 2. Overview (`/`)

**Primary Goal:** Answer three executive questions in under 10 seconds: *What happened? Is it on track or falling behind? What needs attention next?*  
**Benchmarks:** PostHog (self-contained "question cards"), Vercel (dense dark telemetry), Agency Executive Dashboards (inverted pyramid layout).

### Recommended Layout (Inverted Pyramid)
1. **Top Control Bar:** Title, workspace label, segmented date range picker (`7D | 30D | 90D | All`), refresh button + `Updated` timestamp.
2. **Data Source Strip:** Quiet status line showing live sync vs. sample data status.
3. **Collapsible Section — Key Metrics (5-column grid on desktop, 1-column on mobile):**
   - `Content published` (count + period delta)
   - `Content in progress` (draft + review count)
   - `New leads` (count + period delta)
   - `Open tasks` (total open + high-priority count)
   - `Overdue tasks` (danger tone when `> 0`)
4. **Collapsible Section — Content & Pipeline (2-column grid):**
   - Line chart: **Content published over time**
   - Bar chart: **Content by status**
5. **Collapsible Section — Acquisition & Execution (2-column grid):**
   - Bar chart: **Leads by source**
   - Line chart: **Tasks completed over time**
6. **Future Additions (Phase 2–3):**
   - *Needs Attention Today* compact list (top 5 overdue tasks / content pending review).
   - *Upcoming Publications* strip (next 7 days across channels).
   - *Recent Team Activity* compact timeline.
   - *Executive Takeaways* short editable note block ("Why numbers moved / Next actions").

### Essential States
- **Loading:** Structural skeletons matching exact card/chart dimensions (no blank flashes).
- **Empty:** Dashed hairline container with concise message ("No data in the selected range").
- **Error:** Inline panel error with concise message and a `Retry` button (never crash the whole page if one service fails).

### Release Status
- **Built & Verified** (currently backed by `overview-sample-data.ts` until Supabase `.env` variables are configured; automatically switches to live `articleService`, `leadService`, `taskService` data).

---

## 3. Content Studio (`/content`)

**Primary Goal:** Run the complete 1-to-many content engine—from raw idea to script/draft, production, repurposing across channels, manual publishing confirmation, and post-publish performance.  
**Benchmarks:** Notion (creative editor & scripts), Airtable (structured multi-channel metadata & calendar), Linear (agile production sprints/cycles).

### Required Sub-views / Tabs
1. **Pipeline (Kanban):** Default workflow stages (`Idea → Research → Brief → Drafting → Production → Editing → Review → Scheduled → Published`), drag-and-drop, column counts, quick card creation.
2. **Library (Table):** High-density spreadsheet view for filtering, sorting, and bulk updates (status, assignee, priority, channel, funnel stage, due date).
3. **Calendar:** Monthly/weekly publishing schedule color-coded softly by channel/platform, drag to reschedule.
4. **Ideas Inbox:** Frictionless quick-capture list for raw topics, competitor URLs, and notes before they enter active production.
5. **Channels Registry:** Manage destinations (`GrowthLift Studio YT`, `Personal YT`, `Website/Blog`, `Instagram`, `Facebook`, `LinkedIn`). Fields: name, platform, URL, active status, linked integration.
6. **Content Detail Drawer / Page (Key UX):**
   - Split layout: **Left = Content Editor** (brief, script/article draft, caption, checklists, autosave, version history). **Right = Metadata & Workflow** (status, assignee, due date, objective, priority, tags, linked research/SOPs, related tasks, comments).
   - **Repurposing Tree (1-to-Many Engine):** Shows parent pillar asset (e.g., 1 long-form YouTube video) and linked derivatives (e.g., 3 Shorts, 2 Reels, 1 Blog post, 1 LinkedIn post), each with its own status, publish date, URL, and metrics.
   - **Publishing Panel:** Target channel, scheduled datetime, final live URL, thumbnail/cover preview, manual "Mark Published" confirmation.
   - **Performance Tab:** Periodic metric snapshots linked to each publication (YouTube views/CTR/watch time; Blog organic clicks/position; Social reach/engagement).

### Essential Metadata & Guardrails
- Enforce structured enums: **Content Type**, **Objective** (`Education`, `Authority`, `LeadGen`, `BrandAware`, `PersonalDoc`, `Testimonials`), **Funnel Stage** (`TOFU`, `MOFU`, `BOFU`), **Priority**.
- **Mandatory Gatekeeper Review stage** before scheduling/publishing to prevent off-brand or inaccurate repurposed content.
- Keep `content_items` separate from `content_publications` and `content_metrics`.

### What NOT to Build (Release 1)
- Do **not** build direct auto-posting to YouTube/Instagram/LinkedIn APIs in R1. Track what needs to be published, when, and where—confirm manually.
- Do **not** rebuild a video editor inside the web app.

### Release Phase
- **R1 (Highest Priority)** — First module to fully connect and operationalize.

---

## 4. CRM & Outreach (`/crm`)

**Primary Goal:** Manage agency lead acquisition cleanly—separating active outbound prospecting from qualified deals—with minimal manual logging friction.  
**Benchmarks:** Attio (relational flexibility & clean tables), Pipedrive (activity-driven visual pipeline), HubSpot (lead source attribution & conversion reporting).

### Required Sub-views / Tabs
1. **Leads Database (Table):** Searchable, filterable record list with inline status updates.
   - Fields: `business_name`, `contact_name`, `email`, `phone`, `website`, `country`, `niche`, `source`, `status`, `deal_value`, `assigned_to`, `last_contacted_at`, `next_follow_up_at`.
2. **Pipeline (Kanban):** Activity-driven stages separating prospecting from active deals:
   - *Prospecting:* `New → Researching → Ready to Contact → Contacted → Responded`
   - *Active Deals:* `Qualified → Discovery / Appt Booked → Proposal Sent → Won / Lost`
3. **Outreach Activity Log:** Fast-entry log linked to a lead, user, channel (`Facebook DM`, `Instagram DM`, `LinkedIn`, `Cold Call`, `Email`, `Follow-up`, `Meeting`), direction, outcome, notes, and next follow-up date.
4. **Follow-ups & Appointments:** Today's due follow-ups, overdue follow-ups, upcoming booked calls with meeting link and outcome status.
5. **Lead Detail Drawer:** Full prospect profile, communication timeline, notes, linked tasks, and source attribution.
6. **Conversion Summary (Mini-KPI strip):**
   - Leads researched · Outreach attempts · Replies & positive reply rate · Calls connected · Appointments booked · Win rate by source · Pipeline coverage ratio.

### Best Practices & Guardrails
- **Design for the busy rep/founder:** Logging a call or DM outcome must take < 5 seconds (1-click outcome chips + optional note).
- **Stage entry/exit discipline:** Moving to `Proposal Sent` should prompt for a proposal link/amount and a follow-up date to avoid stale "graveyard" deals.
- **Post-sale handoff:** Moving a lead to `Won` creates a client record and optional onboarding task checklist.
- **Monthly hygiene indicator:** Visually flag deals stuck in the same stage for > 30 days.

### What NOT to Build
- No bloated enterprise CPQ, complex multi-currency billing, or full inbox email client inside Work.

### Release Phase
- **R3** (after Content Studio and core analytics are running).

---

## 5. Analytics Center (`/analytics`)

**Primary Goal:** Consolidate external platform performance into clear, comparable, executive-ready views without mixing incompatible metrics.  
**Benchmarks:** GA4 + Google Search Console + YouTube Analytics combined agency dashboards (Looker Studio / AgencyDashboard / Coupler patterns).

### Required Sub-views / Dashboards
1. **Executive Overview:**
   - Top scorecards: Blended traffic growth, Total key events/conversions, Leads generated, Pipeline value, Content output.
   - Time-series trends comparing current period vs. previous period (`MoM` / `YoY`).
   - Actionable footer block for written account insights / next steps.
2. **YouTube Analytics:**
   - Total views, watch time (hours), impressions CTR, average view duration, subscribers gained, likes/comments.
   - Breakdown by channel (`GrowthLift Studio` vs. `Personal channel`) and top-performing videos table.
3. **Website Analytics (GA4):**
   - Active users, sessions, **engagement rate** (preferred over legacy bounce rate), key events/conversions, acquisition source/medium breakdown, top landing pages.
4. **SEO (Google Search Console):**
   - Organic clicks, organic impressions, average CTR, average keyword position.
   - Presented alongside GA4 organic landing page traffic to diagnose ranking vs. UX issues.
   - Direct link from blog article record in Content Studio → published URL → GSC/GA4 performance.
5. **Social & Outreach:**
   - Social: reach, impressions, engagement, profile visits, link clicks (explicitly mark API-unavailable metrics).
   - Outreach: touches, reply rate, booked meetings, win rate by source.

### Cross-Dashboard Controls & Rules
- Global date range picker with **previous-period comparison toggle**.
- Platform/channel filters + `Last synced` timestamp + data source badge (`YouTube API`, `GA4`, `GSC`, `Manual`).
- CSV export button on tables.
- **Critical rule:** Never sum daily cumulative counters (e.g., total subscribers or cumulative views) as if they were daily deltas. Store periodic snapshots in `metric_snapshots` / `content_metrics`.

### Release Phase
- **R2** (YouTube + GA4 + GSC sync), expanding in **R4** (Meta + AI summaries).

---

## 6. Tasks & Projects (`/tasks`)

**Primary Goal:** One shared execution engine powering Content Studio, CRM follow-ups, and general agency operations—without forcing separate to-do apps.  
**Benchmarks:** Linear (fast issue workflows, keyboard shortcuts, cycles), Asana/ClickUp (cross-module links & list/board/timeline views).

### Required Sub-views / Tabs
1. **My Tasks:** Focused queue grouped by `Overdue`, `Today`, `Upcoming`, `No Due Date`.
2. **Team Tasks:** Workspace-wide list filterable by assignee, status, priority, project, and linked entity type (`Content`, `Lead`, `Project`, `General`).
3. **Projects:** Higher-level containers grouping related tasks with owner, start/due dates, progress bar (`completed / total`), and status (`Active`, `On Hold`, `Completed`).
4. **Board / Table Toggle:**
   - Board view (`To Do → In Progress → Review → Done → Blocked`).
   - Table view for rapid inline editing and bulk reassignment.

### Required Task Features
- Title, description, status, priority (`Low`, `Medium`, `High`, `Urgent`), assignee, due date.
- **Cross-module linking (`task_links`):** Attach any task to a Content Item, Lead, or Project.
- Subtasks & basic blocker indicator (`blocked by`).
- Comments and attachments inside task detail drawer.
- **Optimistic UI updates:** Status and priority changes apply instantly without waiting on network round-trips.

### Release Phase
- **R1/R2** (basic shared tasks in R1; projects, subtasks, and cross-links in R2).

---

## 7. Knowledge Hub (`/knowledge`)

**Primary Goal:** Eliminate tribal knowledge by keeping research, SOPs, brand voice guidelines, and meeting notes searchable and directly linked to live work.  
**Benchmarks:** Notion (clean structured docs & wiki hierarchy), Guru/KnowHub (verification dates & SOP attestation).

### Required Categories / Spaces
- **Standard Operating Procedures (SOPs)** (editing checklists, publishing workflows, cold-call scripts, client onboarding).
- **Brand Voice & Asset Vault** (tone-of-voice guidelines, approved prompts, logos, templates).
- **Content & Competitor Research** (reference links, teardown notes, audience insights).
- **Business Operations & Meeting Notes** (weekly reviews, decisions, action items).

### Required Document Features
- Clean distraction-free rich-text/Markdown editor with headings, tables, checklists, links, code blocks.
- Tags, category, author, last editor, updated timestamp.
- **Contextual Linking (`note_links`):** Link an SOP or research note straight to a Content Item, Lead, Project, or Task.
- **Verification / Freshness Badge:** `Last verified date` + owner (helps keep SOPs trustworthy and prevents stale instructions).
- Visibility scope (`Workspace`, `Admins only`, `Private`).
- Version history (prevent accidental loss of SOPs).

### Release Phase
- **R2**.

---

## 8. Integrations & Sync Logs (`/integrations`)

**Primary Goal:** Give admins clear visibility into every external connection, token health, and data synchronization job—so broken data never goes unnoticed.  
**Benchmarks:** Zapier / n8n / Airbyte / Vercel Integrations (status cards + inspectable event logs).

### Required Sub-views / Tabs
1. **Connected Services (Card Grid):**
   - Providers: YouTube Data + Analytics API (2 channels), Google Analytics 4, Google Search Console, Meta Graph API (Instagram/Facebook), n8n / Webhooks.
   - Each card shows: provider icon, account name, connection status pill (`Connected`, `Warning`, `Auth Expired`, `Disconnected`), last successful sync, next scheduled sync, granted scopes, `Sync Now` button, `Reconnect / Disconnect` actions.
2. **Sync Logs (Filterable Audit Table):**
   - Columns: `Timestamp`, `Integration`, `Sync Type` (scheduled/manual/backfill), `Status` (`Success`, `Partial`, `Failed`), `Records Processed`, `Duration`, `Error Message`.
   - Expandable detail drawer with sanitized JSON payload preview, copy button, and `Retry` action.
3. **API & Alerting Rules:**
   - Threshold notification (e.g., notify Workspace Admin after 3 consecutive sync failures or expiring OAuth token).

### Security Rules
- Store OAuth refresh tokens and API keys encrypted **server-side only** (Supabase Edge Functions / Vault)—never expose credentials in frontend code.
- Always mask sensitive keys in UI.
- Support idempotent incremental syncs (prevent duplicate rows on retry).

### Release Phase
- **R2** (shell + YouTube/GA4/GSC), expanding in **R4** (Meta + webhooks).

---

## 9. Settings & Administration (`/settings`)

**Primary Goal:** Centralize workspace configuration, team roles, database-enforced permissions, and destructive-action guardrails.  
**Benchmarks:** Linear / Vercel / WorkOS (clean categorized settings sidebar + explicit RBAC matrix).

### Required Sub-sections
1. **Workspace:** Name, logo, default timezone, default content workflow stages (configurable `content_workflow_stages`), soft-delete retention policy.
2. **Team & Members:** Member list, invite by email, assign role, deactivate/remove member, pending invites.
3. **Roles & Permissions (RBAC Matrix):**
   - Roles: `Owner`, `Admin`, `Editor`, `Viewer`.
   - Enforce **Least Privilege** at the database level using **Supabase Row Level Security (RLS)**—never rely on hiding React buttons alone.
   - Clear visual table mapping atomic capabilities (`content:write`, `content:delete`, `integrations:manage`, `members:invite`, `analytics:read`, `settings:manage`) to each role.
4. **Preferences:** Theme/density preference (`Compact` vs. `Comfortable`), default landing page, notification toggles.
5. **Audit Log:** Immutable trail of critical admin actions (role changes, member removal, integration disconnects, bulk deletions).

### Destructive Action Guardrails
- Soft-delete / archive by default for business records (`30-day` recovery).
- Require typing the resource name before permanent deletion of workspaces, channels, or integrations.

### Release Phase
- **Foundation / R1** (workspace, members, RLS roles), **R2+** (configurable stages, audit logs, preferences).

---

## 10. Cross-Cutting UX & Technical Checklist

Before shipping any module in Work, verify these rules:

- [ ] **Consistent layout shell:** Narrow icon rail on desktop, clean slide-over drawer on mobile, sticky top bar.
- [ ] **Reusable primitives:** Build every screen using `Section`, `StatCard`, `ChartPanel`, standardized `DataTable`, `FilterBar`, `StatusBadge`, and `DetailDrawer`.
- [ ] **Four UI states everywhere:** Loading skeleton, Empty state (with action CTA), Error state (with retry), Populated state.
- [ ] **Keyboard & density:** `tabular-nums` for numbers, tight 4px/8px spacing grid, `Cmd+K` global navigation (Phase 2).
- [ ] **Service boundary discipline:** `Page → Component → Hook → Service → Supabase`. Validate inputs with `Zod` at form and service boundaries.
- [ ] **Workspace scoping:** Every table and query strictly scoped by `workspace_id` with PostgreSQL RLS policies.

---

## 11. Recommended Build Order (Current Repo)

| Order | Module | Current State | Immediate Next Action |
| :---: | :--- | :--- | :--- |
| 1 | **Shell & Overview** | **Done** (sample-data fallback) | Connect `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) to go live. |
| 2 | **Content Studio** | Basic `articles-page.tsx` | Redesign with same dark visual system: Pipeline (Kanban), Library (Table), Calendar, Content Detail Drawer + Editor & Repurposing. |
| 3 | **Tasks & Projects** | Basic `tasks-page.tsx` | Upgrade to `My Tasks` / `Team Tasks` / `Projects` with cross-module linking. |
| 4 | **Knowledge Hub** | Basic `knowledge-page.tsx` | Add SOP categories, verification dates, and linked records. |
| 5 | **Integrations + Analytics** | Basic stubs | Add YouTube Data/Analytics, GA4, and GSC OAuth sync + Sync Logs table. |
| 6 | **CRM & Outreach** | Basic `leads-page.tsx` | Upgrade to Prospecting vs. Active Deal stages + fast Outreach Activity logger + Follow-ups queue. |
| 7 | **Settings & RBAC** | Basic `settings-page.tsx` | Add Members table, RBAC matrix display, and configurable pipeline stages. |

---

## Research References
- Modern dark SaaS UI architecture: Linear, Vercel, PostHog luminance elevation, hairline border, and `tabular-nums` patterns.
- Content studio & repurposing workflows: Notion, Airtable, and Linear hybrid 1-to-many pillar-to-derivative architecture.
- Agency CRM & revenue operations: Attio, HubSpot, and Pipedrive pipeline architecture, stage criteria, and KPI frameworks.
- Cross-channel executive analytics: GA4 (`engagement_rate`, `key_events`), Google Search Console, and YouTube Analytics reporting patterns.
- Internal Business OS UX: Enterprise density, keyboard-first navigation, optimistic updates, sync payload debugging, and least-privilege RBAC.
