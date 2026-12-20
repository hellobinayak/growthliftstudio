# Growth Lift Studio — Website Review Brief

> **Purpose:** Complete, verbatim content and structural brief of the **Growth Lift Studio** marketing website (`https://growthliftstudio.in`) for an external UX, copywriting, brand story, and conversion review.
> **Scope:** Main Growth Lift Studio React website (`src/`, `public/`, `index.html`, `package.json`, `vercel.json`). Excludes separate standalone files/folders in the repository (e.g., `workout-tracker/`, `CryptoGrowthTracker.html`, `craft-space-website/`, comparison HTML files).
> **Generated:** December 19, 2026

---

## 1. Project Overview & Tech Stack

**Brand / Positioning:** Growth Lift Studio — performance-based lead generation agency specializing in Facebook Ads and Google Ads for US home improvement contractors (bathroom remodeling, kitchen remodeling, window replacement, roofing, HVAC/plumbing, landscaping). Founded by Binayak Dey.

| Category | Technology / Setup |
| --- | --- |
| **Framework** | React `19.0.0` + TypeScript `~5.8.2` + Vite `6.2.0` (`@vitejs/plugin-react` `5.0.4`) |
| **Routing** | `react-router-dom` `7.14.2` (`BrowserRouter`, client-side routing with `ScrollToTop`) |
| **Styling** | Tailwind CSS v4 (`tailwindcss` `4.1.14`, `@tailwindcss/vite` `4.1.14`), `clsx` `2.1.1`, `tailwind-merge` `3.5.0` |
| **Animations** | `motion` `12.23.24` (`motion/react` — `motion`, `AnimatePresence`, `useScroll`, `useTransform`, `useReducedMotion`) |
| **Icons** | `lucide-react` `0.546.0` + inline SVG brand marks (Simple Icons for Meta, Google, Stripe, Twilio; GoHighLevel as wordmark; custom X icon on BlogPost) |
| **Forms / Lead Capture** | `@formspree/react` `3.0.0` (Form ID: `mrerjnge`) for the 8-step qualification modal; embedded Google Calendar Appointment Schedule `<iframe>` on `/contact` |
| **Other Dependencies** | `date-fns` `4.1.0` (installed; check usage) |
| **Prerendering / Build** | Custom `postbuild` script `scripts/prerender.mjs` using `puppeteer-core` `25.8.0` + `@sparticuz/chromium` `149.0.0` to snapshot every URL in `public/sitemap.xml` into static HTML (`dist/<route>/index.html`). Hydrated via `hydrateRoot` in `src/main.tsx`. Build target set to `es2019` (legacy comment references `react-snap`). |
| **Hosting & Security** | Vercel (`vercel.json`): SPA rewrite `/(.*) → /index.html`, 308 redirect from `www.growthliftstudio.in` → `growthliftstudio.in`, 308 redirect `/blog/ppc-ads-kitchen-remodeling-contractors` → `/blog/google-ads-kitchen-remodeling-contractors`, strict HSTS, CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`. |
| **Analytics & Indexing** | Google Analytics 4 (`G-8VF39LJDPJ`), `public/sitemap.xml`, `public/robots.txt`, `public/llms.txt`, IndexNow key files (`public/.well-known/indexnow-key.txt`, `public/69ebe086e4144eefbecbad0357a8a388.txt`, `scripts/indexnow-ping.mjs`). |

---

## 2. Site Map & Navigation

### All Routes (`src/App.tsx`)

| Route | Component | In Sitemap? | Prerendered? |
| --- | --- | --- | --- |
| `/` | `Home` | Yes (priority `1.0`) | Yes |
| `/services` | `Services` | Yes (priority `0.9`) | Yes |
| `/results` | `CaseStudies` | Yes (priority `0.9`) | Yes |
| `/about` | `AboutUs` | Yes (priority `0.7`) | Yes |
| `/testimonials` | `Testimonials` | Yes (priority `0.8`) | Yes |
| `/faq` | `FAQ` | Yes (priority `0.8`) | Yes |
| `/contact` | `Contact` | Yes (priority `0.8`) | Yes |
| `/blog` | `Blog` | Yes (priority `0.6`) | Yes |
| `/blog/:slug` | `BlogPost` | Yes (8 slugs, priority `0.7`) | Yes (all 8) |
| `/privacy-policy` | `PrivacyPolicy` | Yes (priority `0.3`) | Yes |
| `/terms-conditions` | `TermsConditions` | Yes (priority `0.3`) | Yes |
| `*` (fallback) | `NotFound` | No (`noindex,follow`) | No |

### Blog Post Slugs (8 Total)
1. `/blog/why-remodeling-ad-leads-dont-become-appointments`
2. `/blog/kitchen-remodeling-ppc-google-ads`
3. `/blog/angi-leads-vs-facebook-ads-contractors`
4. `/blog/facebook-ads-bathroom-remodeling-contractors`
5. `/blog/google-ads-kitchen-remodeling-contractors`
6. `/blog/google-ads-bathroom-remodeling-contractors`
7. `/blog/google-ads-window-replacement-contractors`
8. `/blog/google-ads-home-improvement-contractors`

### Redirects (`vercel.json`)
- `/blog/ppc-ads-kitchen-remodeling-contractors` → `/blog/google-ads-kitchen-remodeling-contractors` (308)
- `https://www.growthliftstudio.in/:path*` → `https://growthliftstudio.in/:path*` (308)

### Global Navbar (`src/components/Layout.tsx`)
Fixed top header (`h-20`, `bg-white/80 backdrop-blur-xl`, border-bottom `zinc-100`).
- **Left (Brand Link → `/`):** Logo icon (`/GLS-icon-navy.svg.png`, alt `"Growth Lift Studio Logo"`) + wordmark `"Growth Lift Studio"` (`Studio` hidden on very small mobile).
- **Center/Right Desktop Links (`lg:flex`, uppercase bold):**
  1. `Home` → `/`
  2. `Services` → `/services`
  3. `Case Studies` → `/results`
  4. `About Us` → `/about`
  5. `Testimonials` → `/testimonials`
  6. `FAQ` → `/faq`
  7. `Blog` → `/blog`
- **Primary Navbar CTA Button:** `Book a Call` (opens global `SurveyModal`)
- **Mobile Menu (`lg:hidden`):** Full-screen white overlay with the same 7 links stacked (`text-3xl font-black uppercase`), divider, `Book a Call` button (opens `SurveyModal`), and 3 social icons:
  - Instagram (`https://www.instagram.com/growthliftstudio/`)
  - Facebook (`https://www.facebook.com/profile.php?id=61552669001037`)
  - LinkedIn (`https://www.linkedin.com/in/binayakdey/`)
  *(Note: YouTube icon is present in footer and About/Contact, omitted in mobile menu overlay.)*

### Global Footer (`src/components/Layout.tsx`)
Full-width dark navy (`#0D1B2A`) footer with ambient radial cyan glow at top-right.
- **Brand Column (2 cols on desktop):**
  - Logo + `"Growth Lift Studio"`
  - Tagline: `Building predictable, high-velocity revenue pipelines for home service businesses across the US.`
  - Social icons (4): Instagram, Facebook, LinkedIn, YouTube (`https://www.youtube.com/@Growthliftstudio`)
- **Column 1 — `Expertise`:**
  - `Services` → `/services`
  - `Case Studies` → `/results`
  - `Testimonials` → `/testimonials`
  - `Our Process` → `/#process` (anchor link)
- **Column 2 — `Resources`:**
  - `About Us` → `/about`
  - `FAQ` → `/faq`
  - `Blog` → `/blog`
  - `Contact` → `/contact`
- **Column 3 — `Legal`:**
  - `Privacy Policy` → `/privacy-policy`
  - `Terms & Conditions` → `/terms-conditions`
- **Bottom Bar:**
  - Left: `Growth Lift Studio © 2026`
  - Right: Pulsing cyan dot + `System Operational v4.2`

---

## 3. Page-by-Page Breakdown

### Global Interactive Element: `SurveyModal` ("Book a Call" Qualification Modal)
Triggered from **every** `Book a Call` / `Book Your Free Audit Call` / `Book a Free Call` / `Book Your Free Consultation →` button across the site (`src/context/SurveyContext.tsx`, `src/components/SurveyModal.tsx`).
- **Visual Layout:** Dark-themed modal (`#111f30` card, `#0d1b2a` header, `#1e3a50` borders, max-width `560px`) over a blurred `#0D1B2A/80` backdrop. Header shows `GrowthLift Studio` and close `X` button. Top progress bar showing `Step X of 8` (or `Submitted`).
- **Backend / Flow:** Submits via `@formspree/react` (form ID `mrerjnge`) with subject `Survey Submission: {businessName}`. On success, shows a 3-second countdown and automatically closes modal + navigates to `/contact` (Google Calendar booking embed).
- **Exact Copy by Step:**
  - **Step 1:**
    - Question: `What type of home service business do you run?`
    - Helper: `Select the one that best describes your primary work.`
    - Options (2-column grid with emojis): `🛁 Bathroom Remodeling`, `🍳 Kitchen Remodeling`, `🪟 Window / Door Replacement`, `🏠 Roofing`, `🔧 HVAC / Plumbing`, `🏗️ Other Home Service`
  - **Step 2:**
    - Question: `How many jobs are you booking per month right now?`
    - Helper: `Be honest — this helps us understand your current pipeline.`
    - Options (1-column stack):
      - `📉 0–2 jobs/month` — `just getting started or very inconsistent`
      - `📊 3–6 jobs/month` — `some traction but gaps in the calendar`
      - `📈 7–12 jobs/month` — `decent volume, want to scale`
      - `🚀 12+ jobs/month` — `scaling and need better quality leads`
  - **Step 3:**
    - Question: `What's your biggest challenge right now?`
    - Helper: `Pick the one that feels most true today.`
    - Options:
      - `🎯 Not enough leads coming in`
      - `📞 Leads come in but don't convert`
      - `🔄 Inconsistent — feast or famine`
      - `⏱️ No time to manage marketing`
  - **Step 4:**
    - Question: `Have you run paid ads before?`
    - Helper: `Facebook Ads, Google Ads, or any other paid platform.`
    - Options:
      - `✅ Yes — and it worked`
      - `💸 Yes — but wasted money`
      - `🆕 No — never tried paid ads`
      - `▶️ Currently running ads`
  - **Step 5:**
    - Question: `What's your monthly marketing budget?`
    - Helper: `This helps us know if we're a fit before wasting either of our time.`
    - Options (all use `💰` icon): `Under $500/mo`, `$500–$1,500/mo`, `$1,500–$3,000/mo`, `$3,000+/mo — ready to scale aggressively`
  - **Step 6:**
    - Question: `Who are we speaking with?`
    - Helper: `Enter your name and business name to continue.`
    - Fields: `Full Name` (placeholder: `e.g. Mike Thompson`), `Business Name` (placeholder: `e.g. Thompson Remodeling`)
  - **Step 7:**
    - Question: `Where should we send your audit?`
    - Helper: `Enter your contact details so we can reach out with the results.`
    - Fields: `Work Email` (placeholder: `you@biz.com`), `Phone Number` (placeholder: `+1 (555) 000-0000`)
  - **Step 8 (Review):**
    - Title: `Review your information`
    - Helper: `Please confirm everything is correct before submitting.`
    - Displays summary rows: `Name`, `Business`, `Email`, `Phone`, `Industry`, `Goal`, `Status`, `Ads`, `Budget`.
    - Error state text: `Submission failed. Please check your information and try again.`
  - **Navigation Buttons:** `Back` | `Continue` (Step 7: `See Summary`, Step 8: `Confirm & Submit`, Submitting: `Sending...`)
  - **Success Screen:**
    - Heading: `Submission Successful!`
    - Body: `Your audit data has been received. Let's find you a time to review the results.`
    - Countdown: `Redirecting in {redirectCount}s` (3s timer → `/contact`)
    - Button: `Go to Booking Calendar`

---

### Page 1: Home (`/`) — `src/pages/Home.tsx`

Global parallax dot-grid background with floating cyan dots, light beam, and subtle cursor-following cyan glow.

#### Section 1: Hero
- **Purpose:** Primary value proposition, trade targeting, proof strip, and main CTAs.
- **Visual Layout:** Centered single-column hero with animated background dots and subtle diagonal beam SVG.
- **Exact Copy:**
  - Animated Pill Badge (`ProximityBadge`, `aria-label="Built for home improvement pros"`): `Built for` + cycling typewriter words: `Remodelers`, `Landscapers`, `HVAC Pros`, `Plumbers`, `Roofers`, `Window & Door Pros`.
  - **H1:** `Your calendar shouldn’t have empty slots.` *(with `have empty slots.` in animated cyan-navy shimmer text)*
  - Subheadline: `We build systems that bring in booked, confirmed jobs—not inquiries you have to chase.`
  - Proof Stat Strip (tinted cyan card with bright cyan left accent bar; 3-up horizontal on `sm+`, stacked rows on mobile):
    - `370+` — `Jobs booked in 2025`
    - `First 5` — `Appointments free`
    - `Pay on close` — `Only when you win`
  - Primary CTA Button: `Book a Call` → opens `SurveyModal`
  - Secondary CTA Button: `See case studies` → `/results`

#### Section 2: Platforms Marquee ("Trusted By" Bar)
- **Purpose:** Technical credibility showing core ad and CRM stack.
- **Visual Layout:** White band with subtle top cyan glow, centered eyebrow pill with emerald dot, rounded card containing an infinite horizontal marquee (pauses on hover, grayscale at rest, full color on hover, edge fades).
- **Exact Copy:**
  - Eyebrow pill: `The platforms we build on`
  - Logos/Wordmarks: `Meta`, `Google`, `Stripe`, `Twilio`, `GoHighLevel`

#### Section 3: Value Proposition ("The Outcome")
- **Purpose:** Differentiate from "lead" agencies by emphasizing confirmed appointments.
- **Visual Layout:** Left-aligned header followed by a 3-column Bento grid (1 large 2x2 dark navy feature card + 2 smaller white stacked cards on the right).
- **Exact Copy:**
  - **H2 (eyebrow):** `The Outcome`
  - Large display text: `Stop chasing inquiries. Start booking jobs.`
  - Body: `Most agencies measure success in 'leads'. We measure it in confirmed appointments that fit your crew's schedule.`
  - **Bento Card 1 (Dark Navy Feature Card):**
    - **H3:** `High-Intent Only`
    - Body: `We filter for buying intent, so your crew spends time on homeowners ready to book—not price-shoppers.`
    - Big Stat: `370+` — `confirmed jobs booked for our clients in 2025`
  - **Bento Card 2 (White):**
    - **H3:** `Predictable Flow`
    - Body: `A pipeline that doesn't go silent between seasons.`
  - **Bento Card 3 (White):**
    - **H3:** `Turnkey Build`
    - Body: `We run the tech and targeting. You run the crew.`

#### Section 4: Process (`#process`)
- **Purpose:** Show the 4-step end-to-end delivery workflow.
- **Visual Layout:** Light gray (`zinc-50`) band with centered heading, horizontal desktop connector rail with numbered cyan circle nodes (`01`–`04`), and 4 equal cards below with oversized ghost numerals and hover shimmer sweep.
- **Exact Copy:**
  - **H2 (eyebrow):** `Process`
  - Display headline: `Simple system. Clear outcome.`
  - Step `01` — **H3:** `Audit`
    - `We study your service area, your competition, and exactly where your current pipeline is losing jobs. No guesswork — just a clear picture of what needs to be built.`
  - Step `02` — **H3:** `Build`
    - `Your ad campaigns, booking system, and follow-up sequences are built and launched — fully done for you. You don't touch a single setting.`
  - Step `03` — **H3:** `Optimize`
    - `Every week, we refine targeting, copy, and conversion points based on real data from your market. The system gets sharper the longer it runs.`
  - Step `04` — **H3:** `Book`
    - `Qualified homeowners land directly on your calendar. You show up, run the estimate, and close the job. That's your only job.`

#### Section 5: Services Preview ("What We Handle")
- **Purpose:** Preview the 4 service pillars and link to `/services`.
- **Visual Layout:** Full-width dark navy (`#0D1B2A`) band with split header (title/desc left, `View All Services` outline button right), followed by 4 light cyan-tinted `InteractiveCard` tiles (whole card clickable to `/services`).
- **Exact Copy:**
  - **H2 (eyebrow):** `What We Handle`
  - Display headline: `Systems built for owner-operators.`
  - Subcopy: `Four connected stages—one system that turns ad spend into booked jobs.`
  - CTA Button: `View All Services` → `/services`
  - Card `01` — **H3:** `Advertising` — `Local targeting that puts you in front of homeowners actively looking.` — Footer link: `See how it works`
  - Card `02` — **H3:** `Booking Systems` — `Turning that interest into scheduled, confirmed appointments.` — Footer link: `See how it works`
  - Card `03` — **H3:** `Follow-Up` — `Automated sequences so no lead ever slips through the cracks.` — Footer link: `See how it works`
  - Card `04` — **H3:** `Pipeline Management` — `Full visibility—know every job and every stage that's coming.` — Footer link: `See how it works`

#### Section 6: Case Studies Preview
- **Purpose:** Social proof via concrete before/after metrics across 3 niches.
- **Visual Layout:** Light gray (`zinc-50`) band, centered header, 3-column grid of white cards with large center metric, before/fix rows, and centered outline button below.
- **Exact Copy:**
  - **H2 (eyebrow):** `Case Studies`
  - Display headline: `Proof the system performs.`
  - **Card 1:** `Verified Result` | `Kitchen & Bathroom Remodeling` / `Columbus, OH` | Metric: `8` `confirmed jobs` `in 30 days` | `Before:` `1–2 jobs/month, gaps every week` | `Fix:` `Structured campaigns + booking system`
  - **Card 2:** `Verified Result` | `Residential Roofing` / `Charlotte, NC` | Metric: `5` `booked installs` `in 3 weeks` | `Before:` `High inquiries, low conversion` | `Fix:` `Targeted ads + follow-up system`
  - **Card 3:** `Verified Result` | `HVAC & Plumbing` / `Phoenix, AZ` | Metric: `10+` `monthly bookings` `every month` | `Before:` `2–3 unpredictable jobs/month` | `Fix:` `Full pipeline system built from scratch`
  - CTA Button: `View Full Studies` → `/results`

#### Section 7: Testimonials Slider
- **Purpose:** Rotating client quotes for trust.
- **Visual Layout:** White band, centered header, interactive carousel (`src/components/TestimonialSlider.tsx`) with prev/next circular buttons, pagination pill indicators, and gradient quote card.
- **Exact Copy:**
  - **H2 (eyebrow):** `Testimonials`
  - Display headline: `A predictable pipeline means predictable growth.`
  - **Slider Quotes (all tagged `Verified Client`):**
    1. **James R.** (`Kitchen & Bathroom Remodeler, Columbus, OH`): `"We were getting inquiries before, but nothing consistent. Now we have booked jobs every week — 8 in the first 30 days. It's so much easier to plan crews and order materials when you actually know what's coming."`
    2. **Derek M.** (`Residential Roofing, Charlotte, NC`): `"The biggest difference is the quality of conversations. Before, half our calls were price-shoppers who ghosted after the quote. Now most people we talk to are ready to move. We booked 5 installs in the first 3 weeks."`
    3. **Tony V.** (`HVAC & Plumbing, Phoenix, AZ`): `"We used to rely on referrals and some seasons were completely dry. Now we have a steady flow coming in, which makes everything more predictable — payroll, scheduling, everything."`
    4. **Steve H.** (`Window & Door Replacement, Tampa, FL`): `"I was skeptical because we'd tried Facebook Ads on our own and burned money. This was completely different — they handled everything and we started seeing booked calls within the first two weeks."`
    5. **Carlos B.** (`Residential Plumbing, Houston, TX`): `"We went from 2–3 jobs a month with zero predictability to 10+ consistent bookings. The audit call alone showed us exactly where we were losing leads. That was worth it before we even started."`

#### Section 8: Featured Closing CTA
- **Purpose:** Final conversion push on Home.
- **Visual Layout:** Centered single-column white section.
- **Exact Copy:**
  - **H2:** `Your next booked jobs are already in your market.` *(with `already in your market.` in italic shimmer text)*
  - CTA Button: `Book a Call` → opens `SurveyModal`

---

### Page 2: Services (`/services`) — `src/pages/Services.tsx`

#### Section 1: Header
- **Visual Layout:** Light gray (`zinc-50`) band, left-aligned hero text block.
- **Exact Copy:**
  - **H2 (eyebrow):** `Our Services`
  - **H1:** `What we handle—so your calendar stays consistent.` *(cyan underline highlight on last 3 words)*
  - Subheadline: `Most contractors don't have time to manage marketing systems.`
  - Body: `That's where we come in. We build and manage the pipeline that brings in qualified opportunities and booked jobs—so you can stay focused on the work.`

#### Section 2: Services Grid
- **Visual Layout:** 2x2 grid of generous padded white `InteractiveCard` tiles with icon box, title, italic intro, and cyan-bulleted list.
- **Exact Copy:**
  1. **H3:** `Advertising`
     - Intro: `We run targeted campaigns across platforms where homeowners are actively looking.`
     - Bullets: `Local targeting based on your service area` | `Campaigns structured for qualified inquiries` | `Continuous adjustments based on performance`
  2. **H3:** `Booking Systems`
     - Intro: `Interest doesn't matter unless it turns into a scheduled job. We implement systems that:`
     - Bullets: `Guide prospects toward booking` | `Reduce back-and-forth` | `Keep your calendar organized`
  3. **H3:** `Follow-Up`
     - Intro: `Most opportunities are lost after the first contact. We build structured follow-up so:`
     - Bullets: `No opportunity is missed` | `Prospects stay engaged` | `More conversations turn into confirmed jobs`
  4. **H3:** `Pipeline Management`
     - Intro: `You should know what's coming in. We provide visibility into:`
     - Bullets: `Incoming opportunities` | `Booking rates` | `Overall pipeline health`

#### Section 3: Closing CTA
- **Visual Layout:** Full-width dark navy (`#0D1B2A`) centered band.
- **Exact Copy:**
  - **H2:** `Everything is built around one outcome— a steady flow of work on your calendar.`
  - CTA Button: `Book a Call` → opens `SurveyModal`

---

### Page 3: Case Studies (`/results`) — `src/pages/CaseStudies.tsx`

#### Section 1: Header
- **Visual Layout:** Light gray (`zinc-50`) band, left-aligned hero block.
- **Exact Copy:**
  - **H2 (eyebrow):** `Case Studies`
  - **H1:** `Real businesses. Real booking outcomes.`
  - Body: `These are examples of what happens when the pipeline is structured correctly.`

#### Section 2: Case Studies Grid
- **Visual Layout:** 3-column grid of rounded white cards (`rounded-[2.5rem]`) with icon, title, metadata line (location, ad spend, timeline), `Situation` badge + text, `What Changed` badge + text, and `Outcome` checklist.
- **Exact Copy:**
  1. **H3:** `Case Study 1 — Kitchen & Bathroom Remodeling`
     - Meta: `Columbus, OH · Ad Spend: ~$1,200/mo · Timeline: 30 days`
     - `Situation`: `1–2 jobs booked per month. Calendar had gaps every other week. Owner was relying on word-of-mouth and occasional referrals.`
     - `What Changed`: `Structured ad campaigns targeting high-intent homeowners + automated booking system to convert inquiries into confirmed appointments.`
     - `Outcome`: `8 confirmed jobs in 30 days` | `Steady weekly bookings from week 2 onward`
  2. **H3:** `Case Study 2 — Residential Roofing`
     - Meta: `Charlotte, NC · Ad Spend: ~$900/mo · Timeline: 3 weeks`
     - `Situation`: `High volume of inquiries coming in, but less than 20% converted. Team was spending hours on calls that went nowhere.`
     - `What Changed`: `Tightened audience targeting to filter out price-shoppers + follow-up sequence to re-engage warm leads automatically.`
     - `Outcome`: `5 booked installs in 3 weeks` | `Unqualified calls dropped significantly — more time on actual jobs`
  3. **H3:** `Case Study 3 — HVAC & Plumbing`
     - Meta: `Phoenix, AZ · Ad Spend: ~$800/mo · Timeline: 45 days`
     - `Situation`: `2–3 jobs per month with no predictability. Some months full, others completely dry. No system in place to maintain consistent flow.`
     - `What Changed`: `Full pipeline built from scratch — ads, booking system, and follow-up working together so no lead falls through.`
     - `Outcome`: `10+ monthly bookings consistently` | `Owner can now plan crew schedules and cash flow 3–4 weeks ahead`

#### Section 3: Closing CTA
- **Visual Layout:** Full-width dark navy (`#0D1B2A`) centered band.
- **Exact Copy:**
  - **H2:** `The difference isn't more effort. It's a better system.`
  - CTA Button: `Book a Call` → opens `SurveyModal`

---

### Page 4: About Us (`/about`) — `src/pages/AboutUs.tsx`

#### Section 1: Header + Founder Profile Card
- **Visual Layout:** 2-column split (`lg:grid-cols-2`) on light gray (`zinc-50`) band. Left: brand story headline & founder note. Right: portrait card of Binayak Dey (loaded from **Google Drive thumbnail URL**) with experience badge and 4 social links.
- **Exact Copy:**
  - **H2 (eyebrow):** `About Us`
  - **H1:** `Built around how home service businesses actually operate.`
  - Bold paragraph: `Binayak Dey founded Growth Lift Studio to solve one problem — home service businesses doing great work but losing revenue to an inconsistent pipeline.`
  - Body: `Every system we build is focused on one outcome: confirmed jobs on your calendar, consistently.`
  - Attribution: `— Binayak D., Founder`
  - **Founder Card:**
    - Eyebrow: `FOUNDER`
    - **H3:** `Binayak Dey`
    - Bio: `Focusing on one outcome: confirmed jobs on your calendar, consistently.`
    - Badge: `Experience` / `6 Years in Market`
    - Social Links: LinkedIn, Instagram, Facebook, YouTube

#### Section 2: Philosophy Grid
- **Visual Layout:** 4-column grid of white cards (`rounded-3xl`) with scaled cyan icon, title, italic intro, and bulleted list.
- **Exact Copy:**
  1. **H3:** `Understanding` — `We work with home service businesses across the U.S.—remodeling, roofing, HVAC, plumbing, landscaping.` — Bullets: `Different trades. Same challenge.` | `Keeping a steady flow of booked work without adding more to your plate.`
  2. **H3:** `Role` — `You don't need another system to manage. You need something that runs in the background.` — Bullets: `Campaign setup` | `Pipeline structure` | `Ongoing optimization`
  3. **H3:** `Approach` — `We keep things simple. Clear setup. Measurable outcomes. No unnecessary complexity.` — Bullets: `Everything is built around one outcome—jobs booked on your calendar.`
  4. **H3:** `Difference` — `We don't try to fit your business into a generic process. We build around your area and capacity.` — Bullets: `Your service area` | `Your job types` | `Your capacity`

#### Section 3: FAQ Accordion (`#faq`)
- **Visual Layout:** Light gray (`zinc-50`) band, centered heading, single-column accordion stack (exact same 8 Q&As as `/faq` page — see Page 6 below for full verbatim text).
- **Exact Copy:**
  - **H2 (eyebrow):** `Frequently Asked Questions`
  - Display headline: `You've got questions. Here are the honest answers.`
  - *(8 expandable Q&As — identical verbatim to `/faq`.)*

#### Section 4: Closing CTA
- **Visual Layout:** Full-width dark navy centered band.
- **Exact Copy:**
  - **H2:** `If it works, you'll see it in your calendar.`
  - CTA Button: `Book a Call` → opens `SurveyModal`

---

### Page 5: Testimonials (`/testimonials`) — `src/pages/Testimonials.tsx`

#### Section 1: Header & Video Testimonial Player
- **Visual Layout:** 2-column split on `zinc-50` band. Left: headline & intro. Right: vertical `9:16` embedded **Google Drive video iframe** (`Full Walkthrough` pill overlay) + client info card directly below.
- **Exact Copy:**
  - **H2 (eyebrow):** `Testimonials`
  - **H1:** `What it looks like when the pipeline is working.`
  - Bold line: `Most decisions come down to one question— does this actually work?`
  - Body: `These are experiences from home service businesses using the system in real markets.`
  - **Video Overlay Pill:** `Full Walkthrough`
  - **Client Info Card:**
    - Eyebrow: `Success Story`
    - **H3:** `DAMAINE HARRISON`
    - Company: `Rose-Starr Construction Enhancement LLC`
    - Location: `Brooklyn, New York`

#### Section 2: Testimonials Slider
- **Visual Layout:** `zinc-50` band featuring the same `TestimonialSlider` component as Home (5 quotes: James R., Derek M., Tony V., Steve H., Carlos B.).
- **Exact Copy:**
  - **H3 (eyebrow):** `Success Stories`
  - Display headline: `Verified outcomes from real business owners.`

#### Section 3: Consistency Section
- **Visual Layout:** 2-column split on white background. Left: stacked display headline. Right: 3 stacked white horizontal cards with icons.
- **Exact Copy:**
  - **H2 (eyebrow):** `Consistency`
  - Display headline: `Different businesses. Different markets. Same outcome.`
  - Card 1: `More predictable workflow`
  - Card 2: `Better quality conversations`
  - Card 3: `Clearer visibility into the pipeline`

#### Section 4: Closing CTA
- **Visual Layout:** Dark navy centered band.
- **Exact Copy:**
  - **H2:** `If the system works, it shows in the calendar.`
  - CTA Button: `Book a Call` → opens `SurveyModal`

---

### Page 6: FAQ (`/faq`) — `src/pages/FAQ.tsx`

#### Section 1: Header
- **Visual Layout:** Centered single-column header on `zinc-50`.
- **Exact Copy:**
  - **H2 (eyebrow):** `FAQ`
  - **H1:** `Honest answers to honest questions.`
  - Body: `Everything you need to know about our pipeline systems and how we help contractors scale.`

#### Section 2: Accordion List (8 Q&As — identical verbatim on `/about#faq`)
1. **Q:** `I've tried Facebook Ads before and wasted money. Why would this be different?`
   **A:** `Most ad campaigns fail because they're built to generate leads — not booked jobs. Anyone can get a form filled out. The difference is in what happens after the click: how the lead is qualified, how fast they're followed up with, and whether there's a booking system in place to convert that interest into a confirmed appointment. We build the entire pipeline — not just the ad. If your last agency handed you leads and walked away, that's exactly what we don't do.`
2. **Q:** `What if it doesn't work for my market?`
   **A:** `Before we touch a single ad, we run a Pipeline Audit on your market — your service area, your competition, your current conversion gaps. We only move forward if we believe the system will work in your specific area. We're not interested in taking on clients we can't get results for. If your market isn't a fit, we'll tell you on the call.`
3. **Q:** `How long before I start seeing booked jobs?`
   **A:** `Most clients see their first booked appointments within the first 2–3 weeks of the system going live. The first 30 days are focused on building and launching. By day 30–45, the pipeline is running and optimizing based on real data from your market.`
4. **Q:** `What's the contract commitment?`
   **A:** `We work on a month-to-month basis after an initial 90-day build period. The first 90 days are needed to properly build, launch, and optimize your pipeline — results don't happen overnight and anyone who tells you otherwise is selling you something. After that, you stay because it's working — not because you're locked in.`
5. **Q:** `Do I need a big budget to get started?`
   **A:** `You don't need a massive budget — but you do need enough to run meaningful campaigns in your market. Ad spend that's too thin produces data too slowly to optimize. We'll give you a clear recommended starting budget based on your service area and niche on the audit call. We'd rather set realistic expectations upfront than overpromise.`
6. **Q:** `Will I have to manage any of this myself?`
   **A:** `No. That's the point. You run the crew — we handle the pipeline. Campaign setup, targeting, copy, follow-up sequences, booking system — all of it is done for you. You'll get visibility into what's happening without having to manage it yourself.`
7. **Q:** `How is Growth Lift Studio different from other agencies?`
   **A:** `Most agencies measure success in leads. We measure it in confirmed jobs on your calendar. We work exclusively with home service businesses in the US, which means we understand your seasonality, your margins, your crew scheduling, and what a quality job actually looks like for your niche. We're not a generalist agency running ads for dentists and e-commerce on the side.`
8. **Q:** `What happens on the free Pipeline Audit call?`
   **A:** `It's a 30-minute working session — not a sales pitch. We look at your current pipeline, your market, and where leads are being lost. You'll leave with a clear picture of what's broken and what it would take to fix it, whether you work with us or not. If there's a fit, we'll walk you through exactly what we'd build for your business.`

#### Section 3: Closing CTA
- **Visual Layout:** Dark navy centered band.
- **Exact Copy:**
  - **H2:** `Still have questions? Let's talk on a call.`
  - CTA Button: `Book Your Free Audit Call` → opens `SurveyModal`

---

### Page 7: Contact (`/contact`) — `src/pages/Contact.tsx`

#### Section 1: Header
- **Visual Layout:** Centered single-column header on `zinc-50`.
- **Exact Copy:**
  - **H1:** `Let's build your pipeline.`
  - Body: `Ready to stop chasing leads and start booking jobs? Select a time for your Pipeline Audit below.`

#### Section 2: Booking Calendar + Direct Connect
- **Visual Layout:** 2-column grid (`lg:grid-cols-2`). Left: sticky card containing embedded **Google Calendar Appointment Schedule** `<iframe>` (`height: 500px–700px`). Right: `Direct Connect` contact cards, social icon row, and short testimonial callout.
- **Interactive Elements:**
  - Google Calendar Appointment Schedule embed (`https://calendar.google.com/calendar/appointments/schedules/AcZssZ3WQLsy4iqUWW3mXx-POE-rP0_oq5fbsQd3BghhvJYwVYXvfPILrApICS1xwGIx5Ws_M_D5T8i8?gv=true`)
  - Email `mailto:` link: `binayak@growthliftstudio.in`
  - Phone `tel:` link: `+1 (888) 422-7901` *(See Section 6 — differs from Privacy Policy / Terms)*
  - 4 Social links: Instagram, Facebook, LinkedIn, YouTube
- **Exact Copy:**
  - **H3:** `Direct Connect`
  - Body: `Most owners prefer to book a time that works for them. However, if you're in a rush or want to talk immediately, reach out through these channels.`
  - Card 1: `Email` — `binayak@growthliftstudio.in`
  - Card 2: `Phone` — `+1 (888) 422-7901`
  - Social label: `Follow our builds`
  - Trust quote card: `"Growth Lift completely stabilized our workflow. The Audit was the first step to seeing where we were leaking revenue."`

---

### Page 8: Blog Index (`/blog`) — `src/pages/Blog.tsx`

#### Section 1: Header
- **Visual Layout:** Centered single-column header on `zinc-50`.
- **Exact Copy:**
  - Eyebrow: `The Growth Archive`
  - **H1:** `Paid Ads. Real Results. No Fluff.`
  - Subheadline: `Strategies, systems, and breakdowns for home improvement contractors who want a predictable pipeline.`

#### Section 2: Featured Latest Post + Article Grid
- **Visual Layout:** First item in `blogPosts` renders as a full-width 2-column horizontal featured card (`Latest` cyan badge + category badge + cover image + title + excerpt + date + read time + arrow). Remaining 7 posts render in a responsive 3-column card grid (`md:grid-cols-2 lg:grid-cols-3`). Empty state fallback: `No posts yet. Check back soon.`
- **Exact Listing Copy (in display order from `src/data/blogPosts.ts`):**
  1. **[Featured / Latest]** `Why Remodeling Ad Leads Don't Become Appointments` — `Lead Conversion` | `November 17, 2026` | `4 min read`
     - Excerpt: `Say you spend $3,000 on ads in a month and 45 homeowners fill out your form. Three end up on your calendar. Here is how to fix the five steps after the form fill.`
  2. `Kitchen Remodeling PPC: How to Build a Google Ads Campaign That Generates Qualified Leads` — `Google Ads` | `September 21, 2026` | `4 min read`
     - Excerpt: `Kitchen remodeling is one of the most expensive niches to advertise in on Google. This guide walks through how to structure a kitchen remodeling PPC campaign that spends less on unqualified clicks.`
  3. `Angi Leads vs. Facebook Ads: Why Contractors Are Switching in 2026` — `Facebook Ads` | `August 24, 2026` | `6 min read`
     - Excerpt: `If you are a home improvement contractor, you know the pain of shared lead platforms. Here is why the most profitable contractors are pivoting to 100% exclusive Facebook Ads.`
  4. `Facebook Ads for Bathroom Remodeling Contractors: The Complete Guide` — `Facebook Ads` | `May 4, 2026` | `8 min read`
     - Excerpt: `Most bathroom remodeling contractors who try Facebook Ads quit within 60 days — not because ads don't work, but because nobody told them what actually does.`
  5. `Google Ads (PPC) for Kitchen Remodeling Contractors: The Complete 2026 Guide` — `Google Ads` | `May 24, 2026` | `7 min read`
     - Excerpt: `Google Ads is the single fastest way for kitchen remodeling contractors to get in front of homeowners who are actively looking to start a renovation. Here is the exact blueprint to capture these high-ticket leads.`
  6. `Google Ads for Bathroom Remodeling Contractors: The Complete Guide (2026)` — `Google Ads` | `June 17, 2026` | `10 min read`
     - Excerpt: `Bathroom remodeling has tighter margins than kitchen work — which means your Google Ads campaign has zero room for wasted spend. Here's how to build one that actually books jobs.`
  7. `Google Ads for Window Replacement Contractors: How to Get High-Intent Leads` — `Google Ads` | `June 24, 2026` | `9 min read`
     - Excerpt: `Window replacement is one of the most seasonal, highest-intent searches in home improvement. Here's how to build a Google Ads campaign that books installs instead of burning budget.`
  8. `Google Ads for Home Improvement Contractors (2026 Guide)` — `Google Ads` | `July 8, 2026` | `11 min read`
     - Excerpt: `Whether you remodel kitchens, replace windows, or gut bathrooms, the Google Ads playbook that books high-ticket jobs is the same. Here's the complete 2026 system — and where your specific niche fits in.`

*(Note: Array order in `blogPosts.ts` is not strictly chronological after the top 3 posts — May 4 appears before May 24, June 17, June 24, July 8.)*

---

### Page 9: Blog Post Detail (`/blog/:slug`) — `src/pages/BlogPost.tsx`

Shared template for all 8 long-form SEO articles (4–11 min read each, sourced from `src/data/blogPosts.ts`).
- **Layout (top to bottom):**
  1. **Hero (`zinc-50`):** Breadcrumb (`Home → Blog → {Title}`), category pill, date, read time, **H1** article title, left-bordered cyan excerpt quote, share buttons (`X`, `LinkedIn`, `Facebook`, `Copy link`).
  2. **3-Column Article Body:**
     - Left sticky sidebar (`lg:block`): `In This Article` Table of Contents with active scroll-spy highlight via `IntersectionObserver`.
     - Center column (`max-w-3xl`): Mobile/tablet TOC fallback, rendered markdown-like content (H2/H3, paragraphs with inline links, bold callouts, bullet lists, `IMAGE::` figures, `VIDEO::` YouTube `youtube-nocookie.com` embeds), inline **Mid-Post CTA** inserted before the 4th H2 (or end if ≤3 H2s), optional FAQ section (`Frequently Asked Questions` with carded Q&As), bottom share bar (`Share this article`), **Author Block** (Binayak Dey avatar via Google Drive thumbnail, title, bio, LinkedIn/YouTube), mobile/tablet `Keep Reading` grid.
     - Right sticky sidebar (`xl:block`): `Related Articles` (3 linked posts per `relatedPostsMap`).
  3. **Bottom Dark CTA Band (`#0D1B2A`):**
     - **H2:** `Want this system built for you?`
     - Body: `First 5 qualified appointments free. You pay 1.5% only when you close a job.`
     - Button: `Book a Free Call` → opens `SurveyModal`
  4. **Back Link Strip:** `← Back to Blog` → `/blog`
- **Inline Mid-Post CTA Exact Copy:**
  - Eyebrow: `Free Strategy Call`
  - **H3:** `Running ads without a system is just burning money.`
  - Body: `We build Google Ads campaigns exclusively for home improvement contractors. Book a free call — no pitch, just clarity.`
  - Button: `Book Your Free Consultation →` → opens `SurveyModal`
- **Author Block Exact Copy:**
  - Name: `Binayak Dey`
  - Role: `Performance Marketing Strategist | Founder, Growth Lift Studio`
  - Bio: `Binayak helps US home improvement contractors build predictable lead pipelines using Google Ads and Facebook Ads. He's worked with bathroom remodelers, kitchen contractors, and window replacement companies across the US.`

**Article Structure Summary (8 Posts — H2/H3 Headings & FAQ Counts):**
- **Post 1 (`why-remodeling-ad-leads-dont-become-appointments`):** 7 H2s (`Google and Meta leads need different follow-up`, `1. Slow response`, `2. A free estimate offer`, `3. No qualification`, `4. Phone tag`, `5. No-shows after booking`, `Measure cost per appointment`) | 0 FAQs | 0 inline images/videos
- **Post 2 (`kitchen-remodeling-ppc-google-ads`):** 8 H2s (`Start With Search Intent, Not Keyword Volume`, `Negative Keywords Decide Your Profit Margin`, `Structure Campaigns by Service, Not by Account`, `Write Ad Copy Around the Objection, Not the Feature`, `The Landing Page Is Where Most Budget Gets Wasted`, `Set Up Call Tracking Before You Spend a Dollar`, `How to Apply This`, `Conclusion`) | 0 FAQs | 0 inline images/videos
- **Post 3 (`angi-leads-vs-facebook-ads-contractors`):** 4 H2s, 6 H3s | 0 FAQs | 0 inline images/videos
- **Post 4 (`facebook-ads-bathroom-remodeling-contractors`):** 8 H2s, 5 H3s | 0 FAQs | 2 inline images, 1 YouTube embed
- **Post 5 (`google-ads-kitchen-remodeling-contractors`):** 6 H2s, 4 H3s | 5 FAQs | 8 inline images, 1 YouTube embed
- **Post 6 (`google-ads-bathroom-remodeling-contractors`):** 8 H2s, 3 H3s | 3 FAQs | 8 inline images, 1 YouTube embed
- **Post 7 (`google-ads-window-replacement-contractors`):** 10 H2s, 3 H3s | 3 FAQs | 5 inline images, 1 YouTube embed
- **Post 8 (`google-ads-home-improvement-contractors`):** 8 H2s, 9 H3s | 4 FAQs | 5 inline images, 1 YouTube embed

---

### Page 10: Privacy Policy (`/privacy-policy`) — `src/pages/PrivacyPolicy.tsx`

- **H1:** `Privacy Policy` | Subtitle: `Last Updated: April 2026` | Badge: `Written in plain English, not legal jargon.`
- **Sections Rendered:**
  - `01 Who We Are` — Growth Lift Studio operates `growthliftstudio.in` and associated forms for US home service businesses.
  - `02 What Information We Collect` — Direct info (full name, business name, email, phone, qualification answers) + automatic info (IP address, browser type/version, pages visited & time spent, referring URL, device type).
  - `03 How We Use Your Information` — 5 bullet cards (confirm/prepare for Pipeline Audit, understand situation, send relevant info, improve site/booking, respond to messages). Closing note: `We do not use your information for anything you wouldn't expect based on why you gave it to us.`
  - `04 Who We Share Your Information With` — Navy callout box: `We do not sell your data. Ever.` + explanation of calendar/CRM/analytics tools and legal disclosure.
  - `05 Cookies` — Essential cookies, Analytics cookies, Marketing cookies.
  - `06 Facebook & Google Advertising` — Tracking pixels disclosure + external links to Meta Privacy Policy and Google Privacy Policy.
  - `07 How Long We Keep Your Data` — Inquiry/booking data up to 24 months; analytics default; deletion requests processed within 30 days.
  - `08 Your Rights` — 5 cards (access, correct, request deletion, opt out of marketing, portable copy).
  - `Contact Us` — Email: `binayak@growthliftstudio.in` | Phone: `+1 (706) - 372-6405` | Website: `growthliftstudio.in` *(note: phone differs from `/contact`)*

---

### Page 11: Terms & Conditions (`/terms-conditions`) — `src/pages/TermsConditions.tsx`

- **H1:** `Terms & Conditions` | Subtitle: `Last Updated: April 2026` | Badge: `Our commitment to transparency and clear expectations.`
- **Sections Rendered:**
  - `01 Overview` — Governs use of `growthliftstudio.in` and services.
  - `02 About Our Services` — 5 bullets (paid ads management, booking system setup, lead qualification/follow-up, pipeline audits, ongoing optimization) + separate Service Agreement note.
  - `03 The Pipeline Audit Call` — 3 expectations (show up or 24h reschedule notice, provide accurate info, working consultation not guaranteed proposal).
  - `05 Payment Terms` — Navy callout: `Ad spend is separate from agency fees.` Paid directly to Facebook/Google; service fees invoiced monthly in advance, due within 7 days.
  - `06 Results Disclaimer` — Red alert box: `No contractual guarantees of specific results.` Past results not guaranteed.
  - `08 Intellectual Property` — Site content owned by GLS; client work product transfers on full payment.
  - `10 Limitation of Liability` — Capped at total amount paid in preceding 30 days.
  - `14 Governing Law` — Laws of India; alignment with standard US business practices.
  - `Contact Us` — Email: `binayak@growthliftstudio.in` | Phone: `+1 (706) - 372-6405` | Website: `growthliftstudio.in` *(note: missing section numbers `04`, `07`, `09`, `11`, `12`, `13`)*

---

### Page 12: 404 Not Found (`*`) — `src/pages/NotFound.tsx`

- **Visual Layout:** Full-screen centered layout with subtle radial cyan glow, oversized translucent `404` background numeral with centered search icon, title, short copy, and 4 quick-navigation link cards.
- **Exact Copy:**
  - **H1:** `Page Not Found`
  - Body: `The page you're looking for doesn't exist or has been moved. Let's get you back on track.`
  - Link Cards: `Home` (`/`) | `Services` (`/services`) | `Results` (`/results`) | `Contact` (`/contact`)

---

## 4. Design System & Visual Identity

### Color Palette (`src/index.css` `@theme` + component usage)
| Token / Usage | Hex / Value | Role |
| --- | --- | --- |
| `--color-brand-navy` | `#0D1B2A` | Primary brand dark color: headings, dark sections, footer, primary buttons |
| `--color-brand-cloud` | `#F4F6F8` | Card/surface off-white tint (`glass-card` utility) |
| `--color-brand-cyan` | `#00C2E0` | Primary accent: highlights, icons, borders, active indicators, buttons on navy |
| `--color-brand-cyan-ink` | `#0A7A8E` | Accessible cyan for text on light backgrounds (~4.8:1 contrast on white, WCAG AA) |
| Survey Modal Dark Card | `#111f30` | Modal body surface |
| Survey Modal Borders | `#1e3a50` | Modal dividers/borders |
| Survey Modal Muted Text | `#5a7a95` / `#c8dae8` | Modal labels & option text |
| Blog Mid-Post CTA Surface | `#0A0A0A` | Near-black accent card inside blog posts |
| Neutrals | `#FFFFFF`, `zinc-50` (`#FAFAFA`), `zinc-100`, `zinc-200`, `zinc-400`, `zinc-500`, `zinc-600` | Alternating band backgrounds, borders, body copy |

### Typography (Google Fonts loaded non-blocking via `media="print" onload`)
- **Display / Headings (`--font-sans`):** `Plus Jakarta Sans` (weights `600`, `700`, `800`) — tight tracking (`tracking-tight` / `tracking-tighter`), heavy weights (`font-black` / `font-extrabold`), tight line-height (`0.95` on hero H1).
- **Body (`--font-body`):** `Inter` (weights `400`, `500`, `600`) — comfortable leading (`leading-relaxed`).
- **Mono (`--font-mono`):** `JetBrains Mono` (weights `400`, `500`) — declared in theme.

### Spacing, Radius, Elevation & Motion
- **Section Rhythm:** Alternating white, `zinc-50`, and `#0D1B2A` navy bands. Standard vertical padding `py-20 md:py-32 px-6`; header bands `py-16 md:py-24 px-6`. Max container widths: `max-w-7xl` (layouts/grids), `max-w-4xl`/`5xl` (centered heroes/FAQs), `max-w-3xl` (blog article body).
- **Border Radius:** Generously rounded — `rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-[2.5rem]` for feature cards/testimonials/case studies, `rounded-full` for pills/badges.
- **Custom Elevation Utilities:**
  - `elev-soft`: diffused navy drop shadow for light surfaces.
  - `elev-cyan`: cyan-tinted glow shadow for focal cards and hover states.
- **Visual Effects & Tone:** Clean, modern, high-contrast B2B SaaS-inspired aesthetic tailored to US home improvement owner-operators. Features animated shimmer gradient text (`shimmer-text`), dot-grid hero background, floating particles, light-beam SVG, marquee platform strip, and card hover lift + sheen sweeps. Respects `prefers-reduced-motion` in `ProximityBadge` and marquee CSS.

---

## 5. SEO & Metadata

### Global Base (`index.html`)
- **Default Title:** `Qualified Booked Appointments | Growth Lift Studio`
- **Default Description:** `Performance-based lead generation for home improvement contractors. Facebook Ads + Google Ads. First 5 appointments free. You only pay when you close jobs.`
- **Open Graph:** `og:type="website"`, `og:url="https://growthliftstudio.in/"`, `og:site_name="Growth Lift Studio"`, `og:image="https://growthliftstudio.in/og-image.png"`
- **Twitter Card:** `summary_large_image` (static title/description/image in `index.html`)
- **Global JSON-LD (`@graph`):** `WebSite`, `ProfessionalService` (`#organization`, founder, `areaServed: United States`, `sameAs` 4 socials, `hasOfferCatalog` 5 services, `knowsAbout`), `Person` (`Binayak Dey`), and 2 `Service` entities (Facebook Ads & Google Ads with `$1,500 setup fee + 1.5% of closed job value`).
- **AI Discovery:** `public/llms.txt` present and detailed; `public/robots.txt` explicitly allows `GPTBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`, `anthropic-ai`, `ChatGPT-User`.

### Per-Page `<SEO>` Tags & Heading Hierarchy
| Route | `<title>` | Meta Description | Dynamic JSON-LD | H1 |
| --- | --- | --- | --- | --- |
| `/` | `Growth Lift Studio \| Lead Generation for Home Improvement Contractors` | `We build high-velocity booked appointment pipelines for B2B home improvement contractors. Pay only when you close jobs. First 5 appointments free.` | Global `@graph` only | `Your calendar shouldn’t have empty slots.` |
| `/services` | `Our Trade Pipeline Services \| Growth Lift Studio` | `We handle the B2B marketing and booked appointment pipeline for home improvement contractors: Facebook Ads, Google Ads, booking systems, and lead follow-up.` | `BreadcrumbList` | `What we handle—so your calendar stays consistent.` |
| `/results` | `Proven Remodeling & Roofing Results \| Growth Lift Studio` | `See real performance-based advertising case studies and outcomes for remodeling, roofing, and local home service businesses.` | `BreadcrumbList` | `Real businesses. Real booking outcomes.` |
| `/about` | `About Growth Lift Studio \| B2B Contractor Lead Gen` | `Learn about Growth Lift Studio and founder Binayak Dey. We build B2B-optimized booked appointment pipelines exclusively for home service contractors in the US.` | `BreadcrumbList` + `AboutPage` | `Built around how home service businesses actually operate.` |
| `/testimonials` | `Client Reviews & Verified Results \| Growth Lift Studio` | `See what remodeling and roofing business owners say about the Growth Lift Studio booked appointment systems and campaigns.` | `BreadcrumbList` | `What it looks like when the pipeline is working.` |
| `/faq` | `Frequently Asked Questions \| Growth Lift Studio` | `Find answers to all your questions about B2B lead generation, pricing models, and booked appointment systems with Growth Lift Studio.` | `BreadcrumbList` + `FAQPage` | `Honest answers to honest questions.` |
| `/contact` | `Book a Trade Pipeline Audit \| Growth Lift Studio` | `Ready to stop chasing leads and stabilize your B2B trade pipeline? Book a free 30-min strategy session to identify revenue gaps.` | `BreadcrumbList` + `ContactPage` | `Let's build your pipeline.` |
| `/blog` | `The Growth Archive & B2B Strategy Blog \| Growth Lift Studio` | `Read standard performance ads strategy breakdowns, niche industry case studies, and insights on growing home improvement contractor bookings.` | `BreadcrumbList` | `Paid Ads. Real Results. No Fluff.` |
| `/blog/:slug` | `{post.title} \| Growth Lift Studio` | `{post.metaDescription}` | `BreadcrumbList` + `BlogPosting` (+ `FAQPage` on 4 posts) | `{post.title}` |
| `/privacy-policy` | `Privacy Policy \| Growth Lift Studio` | `How Growth Lift Studio collects, uses, and protects your personal information. Written in plain English.` | Global only | `Privacy Policy` |
| `/terms-conditions` | `Terms & Conditions \| Growth Lift Studio` | `Terms and conditions for Growth Lift Studio services. Performance-based lead generation for home improvement contractors.` | Global only | `Terms & Conditions` |
| `*` (404) | `Page Not Found \| Growth Lift Studio` | `The page you're looking for doesn't exist or has been moved.` | `noindex,follow` | `Page Not Found` |

---

## 6. Known Gaps or Placeholders

### Copy, Brand & Conversion Inconsistencies
1. **Conflicting Phone Numbers:**
   - `/contact` displays **`+1 (888) 422-7901`**.
   - `/privacy-policy` and `/terms-conditions` both display **`+1 (706) - 372-6405`**.
2. **Pricing Transparency Mismatch (Pages vs. Schema/Blog/Survey):**
   - `index.html` JSON-LD, `public/llms.txt`, and `/blog/:slug` bottom CTA state **`$1,500 setup fee + 1.5% of closed job value`** with **no monthly retainer**.
   - The main marketing pages (`/`, `/services`, `/faq`, `/about`) mention `"First 5 appointments free"` and `"Pay on close"` on the Home hero, but **never state the `$1,500` setup fee or `1.5%` fee** directly.
   - `/terms-conditions` Section 05 says `"Service fees are typically invoiced monthly in advance and due within 7 days"` — contradicting the `"no monthly retainer / pay only on close"` messaging elsewhere.
   - `/faq` Q4 mentions `"initial 90-day build period"` before month-to-month, which isn't clearly reconciled with the pay-on-close / setup fee offer.
3. **Niche Exclusivity Messaging Conflict:**
   - `index.html`, `public/llms.txt`, and several blog posts claim exclusivity in **bathroom remodeling, kitchen remodeling, and window replacement**.
   - Home hero badge, Case Studies, Testimonials, About, and SurveyModal actively include **Roofing, HVAC/Plumbing, and Landscaping** (and `"Other Home Service"`).
4. **Incomplete Numbering in Legal Pages:**
   - `/terms-conditions` jumps across section numbers: `01, 02, 03, 05, 06, 08, 10, 14` (missing `04, 07, 09, 11, 12, 13`).
   - `/privacy-policy` runs `01`–`08` then jumps to unnumbered `Contact Us` (code comment reads `{/* 13. Contact Us (Moved for flow) */}`).
5. **Blog Meta/Copy Quirks:**
   - Blog index `/blog` subtitle reads `"Read standard performance ads strategy breakdowns..."` — phrasing `"standard"` feels awkward for marketing copy.
   - `blogPosts.ts` array ordering is not strictly reverse-chronological after the first 3 posts (`May 4` appears before `May 24`, `June 17`, `June 24`, `July 8`).
   - `relatedPostsMap` in `src/pages/BlogPost.tsx` references `google-ads-outdoor-kitchen-construction` (which does **not** exist in `blogPosts.ts` or `sitemap.xml` — silently filtered out, resulting in fewer related posts on `google-ads-kitchen-remodeling-contractors`).
   - `relatedPostsMap` is also missing entries for the 3 newest posts (`why-remodeling-ad-leads-dont-become-appointments`, `kitchen-remodeling-ppc-google-ads`, `angi-leads-vs-facebook-ads-contractors`), so they display **no related posts sidebar**.
6. **Duplicated Testimonial & FAQ Content:**
   - Exact same 8 FAQs appear verbatim on both `/about#faq` and `/faq` (potential internal duplication).
   - Same 5 testimonials appear in `TestimonialSlider` on both `/` and `/testimonials`; the same 3 case studies appear on `/` and `/results` (good for preview, though `/results` has very limited additional depth beyond ad spend + timeline).
7. **Hero Footer Badge:**
   - Footer displays `"System Operational v4.2"` — cool aesthetic touch, though possibly confusing/generic for home improvement contractors.

### Technical, Asset & SEO Gaps
8. **External Google Drive Media Dependencies (3 live embeds):**
   - `src/pages/AboutUs.tsx`: Founder portrait loaded from `https://drive.google.com/thumbnail?id=1KQKxktp9pL1edTFCo9EG1qwzUjJrNFgi&sz=w1000` (local copy exists in `public/images/author-binayak.png`? Not used there!).
   - `src/pages/BlogPost.tsx`: Author avatar loaded from `https://drive.google.com/thumbnail?id=1dK3OKxXZ2AT7cj_e8jFWNAZXji0B2tmX&sz=w200`.
   - `src/pages/Testimonials.tsx`: Vertical video testimonial loaded via `https://drive.google.com/file/d/18Cfd8VKLoY4-OZu3kPXW2gpD0LpagfL-/preview` (Google Drive iframes can rate-limit, show Drive branding, or fail to load smoothly compared to YouTube/Vimeo/Mux/local video).
9. **SEO Component (`src/components/SEO.tsx`) Minor Issues:**
   - `noindex` is missing from the `useEffect` dependency array (`[title, description, pathname, schema]`).
   - `twitter:title`, `twitter:description`, and `og:image` are **not** dynamically updated per route (every page inherits Home's Twitter card meta and `og-image.png`).
10. **Heading Hierarchy Quirks:**
    - Several pages (`/services`, `/results`, `/about`, `/testimonials`, `/faq`) render an uppercase **eyebrow label as `<h2>` *above* the `<h1>`** (visually fine, semantically inverted — better as `<p>` or `<span>` with a `<h1>` first, reserving `<h2>` for major content sections).
    - `/home` uses `<p>` for major section headlines like `"Stop chasing inquiries. Start booking jobs."` while making the tiny eyebrow `"The Outcome"` the `<h2>`.
11. **Missing YouTube Icon in Mobile Menu:**
    - Desktop footer, `/about`, and `/contact` show 4 socials (Instagram, Facebook, LinkedIn, YouTube), while the mobile nav overlay only shows 3 (omits YouTube).
12. **Stale `package.json` Config:**
    - `package.json` still contains a legacy `reactSnap` config block with only 10/14 routes, even though prerendering has migrated to `scripts/prerender.mjs` (which dynamically reads `public/sitemap.xml`).
13. **Unused Image Assets:**
    - Out of **39 files** in `public/images/`, **26 unique local assets** are referenced in `src/` (zero broken local image references; ~13 older/alternate v1 image files are unused on disk).
14. **No Placeholder / Dummy Text:**
    - Confirmed zero `Lorem ipsum`, `TODO`, `FIXME`, or broken local image paths in `src/`. Only realistic input placeholders exist in `SurveyModal` (`e.g. Mike Thompson`, `e.g. Thompson Remodeling`, `you@biz.com`, `+1 (555) 000-0000`).
