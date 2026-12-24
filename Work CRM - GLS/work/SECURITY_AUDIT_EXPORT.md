# SECURITY_AUDIT_EXPORT.md

**Repository:** `work` (`e:\Agency Folder\Growth Lift Studio\Social Media Brand\New folder\Work CRM - GLS\work`)  
**Audit Date:** 2026-12-24  
**Scope:** Full static codebase inspection (no secret values included).

---

## 1. Tech Stack & Architecture Overview

### Frontend Stack
- **Framework:** React `^19.3.1` + TypeScript `~7.0.2` (`package.json`)
- **Build Tool:** Vite `^8.4.3` with `@vitejs/plugin-react` `^6.3.1` and `@tailwindcss/vite` `^4.3.5` (`vite.config.ts`)
- **Styling:** Tailwind CSS v4 (`@import 'tailwindcss';` in `src/index.css`) + `@tailwindcss/typography` `^0.5.20`
- **Routing:** `react-router-dom` `^7.18.8` (`createBrowserRouter` in `src/app/router.tsx`)
- **Server State:** `@tanstack/react-query` `^5.108.9` (`src/lib/query-client.ts`, `staleTime: 5 min`, `retry: 2`, `refetchOnWindowFocus: false`)
- **Client State:** Local React `useState` + `useEffect` dual-mode hooks (`localStorage` when signed out; Supabase PostgreSQL when signed in)
- **Forms & Validation:** `react-hook-form` `^7.94.0`, `@hookform/resolvers` `^7.0.24`, `zod` `^4.6.7` *(present in legacy schemas; newer dual-mode studio hooks rely on TypeScript + manual checks rather than Zod)*
- **Charts & UI:** `recharts` `^3.11.3`, `lucide-react` `^1.94.0`, `date-fns` `^4.4.0`, `framer-motion` `^15.0.3`, `clsx` `^2.1.1`, `tailwind-merge` `^3.7.3`
- **Linter / E2E:** `oxlint` `^1.97.0`, `playwright` `^1.66.1` (devDependency)

### Backend & External Services
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (`@supabase/supabase-js` `^2.120.1`)
- **Client Config:** `src/services/supabase/config.ts` and `src/services/supabase/client.ts`
- **Edge Functions / Backend API Server:** **None present.** Neither `supabase/functions/` nor `src/supabase/functions/` contains any files.
- **Direct Client-Side External APIs:**
  - Google Calendar API v3 (`src/services/google/calendar-sync.ts`)
  - Google Tasks API v1 (`src/services/google/calendar-sync.ts`)
  - YouTube Data API v3 (`src/services/google/analytics-sync.ts`)
  - Google Analytics Data API v1beta (`src/services/google/analytics-sync.ts`)
  - Google Search Console API v3 (`src/services/google/analytics-sync.ts`)

### Entry Points & Top-Level Folder Structure
- **HTML Entry:** `index.html` → `src/main.tsx` → `src/App.tsx` → `src/app/providers.tsx` → `src/app/router.tsx`
- **Key Directories:**
  - `src/app/` — `auth.tsx`, `providers.tsx`, `router.tsx`
  - `src/components/` — `auth/SignInModal.tsx`, `layout/app-layout.tsx`, `ui/{stat-card,chart-panel,section,button,input}.tsx`
  - `src/data/` — `overview-sample-data.ts`, `content-studio-sample-data.ts`, `tasks-sample-data.ts`, `knowledge-sample-data.ts`, `crm-sample-data.ts`, `analytics-sample-data.ts`, `sample-data.ts`
  - `src/lib/` — `query-client.ts`, `utils.ts`
  - `src/modules/` — `overview/`, `content/`, `crm/`, `tasks/`, `knowledge/`, `analytics/`, `integrations/`, `settings/`
    - *Note:* Leftover nested duplicate directory exists at `src/modules/overview/src/modules/content/...` (unused by router).
  - `src/services/supabase/` — `client.ts`, `config.ts`, `workspace.ts`
  - `src/services/google/` — `calendar-sync.ts`, `analytics-sync.ts`
  - `src/supabase/migrations/` — legacy/unused migrations (`20240101000001_initial_schema.sql`, `20240101000002_seed_data.sql`)
  - `supabase/migrations/` — active migration (`20261223000001_work_schema.sql`)

---

## 2. Authentication, Sessions & Access Control

### Sign-Up, Sign-In & Session Lifecycle (`src/app/auth.tsx`)
- `AuthProvider` calls `supabase.auth.getSession()` on mount and subscribes via `supabase.auth.onAuthStateChange(...)`.
- Exposes `login(email, password)` (`supabase.auth.signInWithPassword`), `signup(email, password)` (`supabase.auth.signUp`), and `signout()` (`supabase.auth.signOut`).
- **Google OAuth** (`src/services/google/calendar-sync.ts`): `startGoogleOAuth()` calls `supabase.auth.signInWithOAuth({ provider: 'google', options: { scopes: GOOGLE_SCOPES, redirectTo: `${window.location.origin}/integrations`, queryParams: { access_type: 'offline', prompt: 'consent' } } })`.
- Session refresh is delegated to Supabase JS client defaults (persisted in browser storage by `@supabase/supabase-js`).
- `getGoogleProviderToken()` reads `data.session?.provider_token ?? null`. Note: Supabase Auth only exposes `provider_token` on the initial OAuth session; **refresh tokens are not stored or rotated server-side**, so Google API calls stop working once the short-lived Google access token expires until the user reconnects.

### Role, Permission & Workspace Enforcement
- **Frontend:**
  - `src/modules/settings/pages/settings-hub-page.tsx` renders an **informational** RBAC matrix (`Owner`, `Admin`, `Editor`, `Viewer`) and manages invited members **only in `localStorage`** (`work_gls_settings_v1`). It does **not** write to `public.workspace_members` or send real invite emails.
  - **No frontend route guards exist.** All routes render whether `user` is signed in or `null`. When `user` is `null`, modules fall back to `localStorage` demo data (or sample data on `/` and `/analytics`).
  - `src/components/auth/SignInModal.tsx` is accessible from the sidebar pill; no sign-up UI is exposed in the modal (only `login` and `signout`).
- **Backend (Active Migration `supabase/migrations/20261223000001_work_schema.sql`):**
  - Workspace membership is enforced by `public.is_workspace_member(ws_id uuid)` checking `workspace_members.user_id = auth.uid()` and `status = 'active'`.
  - **FINDING (High):** Policies do **not** differentiate roles (`owner`, `admin`, `editor`, `viewer`). Every active workspace member receives `FOR ALL` (SELECT/INSERT/UPDATE/DELETE) on all 19 business tables via the single `ws_member_all` policy. A `viewer` role can currently write/delete records if authenticated.
  - **FINDING (Medium):** `public.workspace_members` has only a `SELECT` policy (`workspace_members_read`) and no `INSERT`/`UPDATE`/`DELETE` policies; membership management currently requires direct SQL / service-role access.
  - **FINDING (Low):** `src/services/supabase/workspace.ts` caches `cachedUserId` and `cachedWorkspaceId` at module scope; `clearWorkspaceCache()` is exported but never called inside `signout()` in `src/app/auth.tsx`.

### Route Accessibility Matrix (`src/app/router.tsx`)
| Route | Component | Frontend Auth Guard | Unauthenticated Behavior |
| :--- | :--- | :--- | :--- |
| `/` and `/overview` | `OverviewPage` | None | Shows sample data (`overviewSampleDataByRange`) |
| `/content` | `ContentStudioPage` | None | Shows/edits `localStorage` demo data (`work_gls_content_studio_v1`) |
| `/crm` | `CrmStudioPage` | None | Shows/edits `localStorage` demo data (`work_gls_crm_v1`) |
| `/tasks` | `TasksStudioPage` | None | Shows/edits `localStorage` demo data (`work_gls_tasks_v1`) |
| `/knowledge` | `KnowledgeHubPage` | None | Shows/edits `localStorage` demo data (`work_gls_knowledge_v1`) |
| `/integrations` | `IntegrationsHubPage` | None | Shows provider cards + static `INITIAL_LOGS` |
| `/analytics` | `AnalyticsCenterPage` | None | Shows sample data + `localStorage` manual metrics |
| `/settings` | `SettingsHubPage` | None | Shows/edits local-only settings & RBAC display table |

*(Unused legacy stubs remain in `src/modules/` — `articles-page.tsx`, `leads-page.tsx`, `tasks-page.tsx`, `knowledge-page.tsx`, `integrations-page.tsx`, `settings-page.tsx`, `analytics-page.tsx` — not mounted in `router.tsx`.)*

---

## 3. Database Schema & Row-Level Security (RLS)

Two separate migration sets exist in the repo. **Only `supabase/migrations/20261223000001_work_schema.sql` is the active deployed schema.**

### Active Migration: `supabase/migrations/20261223000001_work_schema.sql`
All tables have `ENABLE ROW LEVEL SECURITY`. Every table uses UUID primary keys (`gen_random_uuid()` except `profiles.id` referencing `auth.users(id)`).

| Table | Key Relationships / Notes | RLS Policy | Ops | Check |
| :--- | :--- | :--- | :--- | :--- |
| `public.profiles` | PK/FK `id → auth.users(id)` | `profiles_self` | ALL | `id = auth.uid()` |
| `public.workspaces` | `slug` unique; `owner_id → auth.users(id)` | `workspaces_member_select` / `workspaces_owner_manage` | SELECT / ALL | `owner_id = auth.uid() OR is_workspace_member(id)` / `owner_id = auth.uid()` |
| `public.workspace_members` | FK `workspace_id`, `user_id`; `role` check enum (`owner`,`admin`,`editor`,`viewer`); unique `(workspace_id, user_id)` | `workspace_members_read` | SELECT only | `user_id = auth.uid() OR is_workspace_member(workspace_id)` |
| `public.channels` | FK `workspace_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.content_items` | FK `workspace_id`, self-FK `parent_content_id`, FK `primary_channel_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.content_status_history` | FK `workspace_id`, `content_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.content_versions` | FK `workspace_id`, `content_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.content_publications` | FK `workspace_id`, `content_id`, `channel_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.content_metrics` | FK `workspace_id`, `publication_id`; unique `(publication_id, metric_date, source)` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.projects` | FK `workspace_id`, `owner_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.tasks` | FK `workspace_id`, `project_id`; unique `(workspace_id, source, external_event_id)` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.task_links` | FK `workspace_id`, `task_id`; polymorphic `(entity_type, entity_id)` (no FK) | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.notes` | FK `workspace_id`, `visibility` (`Workspace`,`Admins`,`Private`) | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` *(NOTE: `visibility` column is **not** enforced in RLS!)* |
| `public.note_links` | FK `workspace_id`, `note_id`; polymorphic `(entity_type, entity_id)` (no FK) | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.comments` | FK `workspace_id`; polymorphic `(entity_type, entity_id)` (no FK) | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.leads` | FK `workspace_id`, `assigned_to` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.outreach_activities` | FK `workspace_id`, `lead_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.appointments` | FK `workspace_id`, `lead_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.clients` | FK `workspace_id`, `lead_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.integrations` | FK `workspace_id`; unique `(workspace_id, provider, external_account_id)` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.sync_logs` | FK `workspace_id`, `integration_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |
| `public.metric_snapshots` | FK `workspace_id`, `integration_id` | `ws_member_all` | ALL | `is_workspace_member(workspace_id)` |

### `SECURITY DEFINER` & `service_role` Audit
- **`public.is_workspace_member(ws_id uuid)`** (`supabase/migrations/20261223000001_work_schema.sql`): Marked `SECURITY DEFINER` and `STABLE`. **Note:** Does not explicitly set `SET search_path = public` (recommended hardening to prevent search-path hijacking).
- **`service_role` key:** Zero occurrences found anywhere in `src/` or `supabase/`.

### Legacy Migration Flags: `src/supabase/migrations/20240101000001_initial_schema.sql` (Inactive/Unused)
- **CRITICAL (if ever executed):** Contains permissive **`USING (true)`** `SELECT` policies on:
  - `public.companies`
  - `public.content_articles`
  - `public.analytics_events`
  - `public.knowledge_articles`
  - `public.integrations`
- **Broken/invalid SQL:** Uses `create extension if not exists "uuid-oss";` (typo for `uuid-ossp`), references `handle_updated_at()` before defining it, defines `id uuid references auth.users on delete cascade primary key` on business tables (`companies`, `projects`, `leads`, `deals`, `tasks`, etc.), and lacks `INSERT`/`UPDATE`/`DELETE` policies on almost every table. Recommend archiving or deleting `src/supabase/migrations/` to prevent accidental execution.

---

## 4. API Endpoints, Server Actions & External Integrations

- **Internal API routes / Edge Functions / Webhooks:** **None.** All reads/writes occur directly from the browser via `@supabase/supabase-js` or direct `fetch()` calls to Google APIs.
- **Rate Limiting:** None in application code (relies on Supabase and Google API provider quotas).
- **Input Validation:**
  - Legacy unused services (`article-service.ts`, `task-service.ts`, `analytics-service.ts`) call Zod `safeParse(...)`.
  - Active hooks (`use-content-studio.ts`, `use-tasks-store.ts`, `use-knowledge-store.ts`, `use-crm-store.ts`) use basic manual checks (`!title.trim()`) and TypeScript types—**no Zod validation at mutation boundaries**.

### Direct Browser External API Calls
| File & Function | Method & Target URL | Auth Mechanism | Validation / Error Handling |
| :--- | :--- | :--- | :--- |
| `src/services/google/calendar-sync.ts` → `listGoogleCalendars()` | `GET https://www.googleapis.com/calendar/v3/users/me/calendarList` | `Authorization: Bearer <session.provider_token>` | Returns `[]` on non-OK response |
| `src/services/google/calendar-sync.ts` → `syncGoogleCalendarToTasks()` | `GET https://www.googleapis.com/calendar/v3/calendars/{calendarId}/events` | `Authorization: Bearer <session.provider_token>` | `encodeURIComponent(calendarId)`, filters cancelled events, upserts to `tasks` |
| `src/services/google/calendar-sync.ts` → `syncGoogleTasksToSupabase()` | `GET https://tasks.googleapis.com/tasks/v1/users/@me/lists` and `.../tasks` | `Authorization: Bearer <session.provider_token>` | Throws on non-OK list response; skips failing lists silently |
| `src/services/google/analytics-sync.ts` → `syncYouTubeStats()` | `GET https://www.googleapis.com/youtube/v3/channels`, `playlistItems`, `videos` | `Authorization: Bearer <session.provider_token>` | Throws on channel error; writes `metric_snapshots` + `sync_logs` |
| `src/services/google/analytics-sync.ts` → `syncGa4Stats()` | `POST https://analyticsdata.googleapis.com/v1beta/properties/{cleanId}:runReport` | `Authorization: Bearer <session.provider_token>` | Strips `properties/` prefix, `encodeURIComponent(cleanId)`, writes `metric_snapshots` |
| `src/services/google/analytics-sync.ts` → `syncSearchConsoleSites()` | `GET https://www.googleapis.com/webmasters/v3/sites` | `Authorization: Bearer <session.provider_token>` | Throws on non-OK; logs site list to `sync_logs` |

### OAuth Scopes Requested (`src/services/google/calendar-sync.ts`)
- `https://www.googleapis.com/auth/calendar.readonly`
- `https://www.googleapis.com/auth/calendar.events` *(write scope requested even though current code only reads events)*
- `https://www.googleapis.com/auth/tasks.readonly`
- `https://www.googleapis.com/auth/youtube.readonly`
- `https://www.googleapis.com/auth/yt-analytics.readonly`
- `https://www.googleapis.com/auth/analytics.readonly`
- `https://www.googleapis.com/auth/webmasters.readonly`

### Credential Storage
- **Supabase:** Public URL & anon/publishable key bundled via `VITE_` env vars (intended for client use with RLS).
- **Google OAuth Client ID & Secret:** Stored inside Supabase Dashboard Auth Providers (server-side). **Not present in repo or frontend code.**
- **Google Access Token:** Ephemerally held in browser Supabase Auth session (`session.provider_token`).
- **Meta Graph API / GoHighLevel:** UI cards only (`integrations-hub-page.tsx`); no credentials or API calls exist yet.
- **Storage Buckets:** None currently implemented or referenced in active code.

---

## 5. Environment Variables, Secrets & Client-Side Exposure

### Environment Variable Names Referenced
| Variable Name | File(s) | Client-Bundled? | Assessment |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | `src/services/supabase/config.ts`, `.env.example`, `.env` | Yes (`VITE_`) | Expected public Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | `src/services/supabase/config.ts`, `.env.example`, `.env` | Yes (`VITE_`) | Expected public anon/publishable key; relies strictly on RLS |

*(No `NEXT_PUBLIC_`, `SUPABASE_SERVICE_ROLE_KEY`, or private API secret variables are referenced in `src/`.)*

### `.gitignore` & Secret Scan
- `.gitignore` contains `.env` (line 26) and `*.local` (line 13).
- `git ls-files "*env*"` returned **empty** — `.env` is **not** tracked in git.
- Secret regex scan across `src/`, `supabase/`, and `public/` for JWTs (`eyJ...`), `sb_secret_`, `GOCSPX-`, `AIza...`, and `sk-...` returned **0 matches**.
- Note: `.env.example` contains a truncated placeholder string (`eyJhbGciOiJIUzI1NiIsInR5cCI6IkpVCJ9`, not a real key).

---

## 6. Data Handling, File Uploads & XSS/Injection Surfaces

### Dangerous Execution / HTML Injection Checks
- `dangerouslySetInnerHTML`: **0 occurrences**
- `innerHTML` / `outerHTML` / `document.write`: **0 occurrences**
- `eval()` / `new Function`: **0 occurrences**
- Raw SQL in frontend: **0 occurrences** (all queries use Supabase PostgREST query builder)
- **External URL Links (Low Risk):** User-entered URLs in `content-detail-drawer.tsx` (`pub.url`), `content-channels-tab.tsx` (`ch.url`), `content-research-tab.tsx` (`note.sourceUrl`), and `crm-studio-page.tsx` (`apt.meetingUrl`) are rendered directly as `<a href={...} target="_blank" rel="noreferrer">` without validating `http:`/`https:` protocol (allowing `javascript:` URI if a user deliberately enters one). Note: `rel="noreferrer"` is present on external links.
- **CSV Export (`analytics-center-page.tsx` → `downloadCsv`):** Escapes double quotes (`replace(/"/g, '""')`), but does **not** neutralize spreadsheet formula injection prefixes (`=`, `+`, `-`, `@`) on untrusted strings like video titles.

### File Uploads
- **None implemented.** No `<input type="file">`, multipart upload handlers, or Supabase Storage calls exist in the active codebase.

### Browser `localStorage` Caching Inventory
| Key | File | Contents Stored |
| :--- | :--- | :--- |
| `work_gls_content_studio_v1` | `src/modules/content/hooks/use-content-studio.ts` | Demo/signed-out Content Studio channels, items, drafts, publications, comments, research notes |
| `work_gls_tasks_v1` | `src/modules/tasks/hooks/use-tasks-store.ts` | Demo/signed-out projects, tasks, and comments |
| `work_gls_knowledge_v1` | `src/modules/knowledge/hooks/use-knowledge-store.ts` | Demo/signed-out SOPs, brand voice notes, research notes |
| `work_gls_crm_v1` | `src/modules/crm/hooks/use-crm-store.ts` | Demo/signed-out CRM leads, outreach activities, appointments |
| `work_gls_settings_v1` | `src/modules/settings/pages/settings-hub-page.tsx` | Local team member list (emails & roles) |
| `work_gls_manual_metrics_v1` | `src/modules/analytics/pages/analytics-center-page.tsx` | Manually logged content views/clicks |
| `work_gls_gcal_id` | `src/modules/integrations/pages/integrations-hub-page.tsx` | Selected Google Calendar ID |
| `work_gls_ga4_id` | `src/modules/integrations/pages/integrations-hub-page.tsx` | Configured GA4 Property ID |

- Note: When **signed in** to Supabase, `use-tasks-store.ts`, `use-knowledge-store.ts`, `use-content-studio.ts`, and `use-crm-store.ts` skip writing live business records back to `localStorage`. However, any previously stored demo data remains in `localStorage` until cleared, and **Supabase Auth session tokens** (including `provider_token`) are persisted by `@supabase/supabase-js` in browser storage.

---

## 7. Dependencies & Known Weak Points

### Key Dependencies (`package.json`)
- Runtime: `react@19.3.1`, `react-dom@19.3.1`, `react-router-dom@7.18.8`, `@supabase/supabase-js@2.120.1`, `@tanstack/react-query@5.108.9`, `recharts@3.11.3`, `lucide-react@1.94.0`, `date-fns@4.4.0`, `framer-motion@15.0.3`, `react-hook-form@7.94.0`, `zod@4.6.7`, `@hookform/resolvers@7.0.24`, `clsx@2.1.1`, `tailwind-merge@3.7.3`
- Dev: `vite@8.4.4`, `typescript@7.0.2`, `@vitejs/plugin-react@6.3.1`, `@tailwindcss/vite@4.3.5`, `@tailwindcss/typography@0.5.20`, `oxlint@1.98.0`, `playwright@1.66.1`
- Note: `lucide-react` v1.94+ removed brand icons (e.g., `Youtube`); `playwright` is installed as a devDependency. No deprecated packages were flagged during installation.

### `TODO` / `FIXME` / Temporary Bypasses & Prioritized Findings
- Explicit `TODO` / `FIXME` / `HACK` comments: **0 matches** in `src/` and `supabase/`.
- **Summary of Real Security & Hardening Gaps (Prioritized):**
  1. **High — Role-based RLS not differentiated:** `ws_member_all` grants full `FOR ALL` rights to every active workspace member, including `viewer` roles, and does not enforce `notes.visibility` (`Workspace` / `Admins` / `Private`).
  2. **High — No server-side OAuth refresh token handling:** Google API calls rely on ephemeral `session.provider_token` in the browser. Move scheduled/recurring syncs and token refresh into Supabase Edge Functions with encrypted server-side storage.
  3. **Medium — Missing `SET search_path = public` on `SECURITY DEFINER` function:** `public.is_workspace_member(ws_id)` should pin `search_path`.
  4. **Medium — Unauthenticated fallback & missing route guards:** All routes render without login (showing demo/sample data). Acceptable for prototype, should gate before inviting external or team users.
  5. **Medium — Missing URL scheme validation & CSV formula sanitization:** Validate external URLs begin with `https://` or `http://` before rendering `<a href>`; prefix CSV cells starting with `=`, `+`, `-`, `@` with `'`.
  6. **Medium — Hardcoded actor labels & unpersisted comments:** Live `content-studio` and `crm` hooks still store comments only in client memory (`addComment` in `use-content-studio.ts` and `use-tasks-store.ts` do not yet insert into `public.comments`); `workspace_id` cache is not cleared on `signout()`.
  7. **Low — Overly broad Google scope:** `calendar.events` (write) is requested while only read calls are implemented; remove or implement write-back.
  8. **Low — Legacy unused files:** `src/supabase/migrations/` contains permissive `USING (true)` policies and broken SQL; `src/modules/overview/src/modules/content/` is an unused duplicate folder. Archive or remove both to avoid confusion.
  9. **Low — Client-side Zod validation not wired on active dual-mode hooks:** Add Zod schemas before sending mutations to Supabase.
