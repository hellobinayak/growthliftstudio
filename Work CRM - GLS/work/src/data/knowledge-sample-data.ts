import { subDays } from 'date-fns'
import type { KnowledgeNote, KnowledgeStoreState } from '@/modules/knowledge/types/knowledge-hub'

const iso = (daysAgo: number) => subDays(new Date(), daysAgo).toISOString()

function note(
  partial: Omit<
    KnowledgeNote,
    | 'folder'
    | 'sopOwner'
    | 'reviewDate'
    | 'isPinned'
    | 'isFavorite'
    | 'isDaily'
    | 'dailyDate'
    | 'archivedAt'
    | 'deletedAt'
  > &
    Partial<KnowledgeNote>,
): KnowledgeNote {
  return {
    folder: 'Inbox',
    sopOwner: null,
    reviewDate: null,
    isPinned: false,
    isFavorite: false,
    isDaily: false,
    dailyDate: null,
    archivedAt: null,
    deletedAt: null,
    ...partial,
  }
}

export function createInitialKnowledgeState(): KnowledgeStoreState {
  return {
    notes: [
      note({
        id: 'kn-1',
        title: 'YouTube Video Publishing SOP',
        category: 'SOP',
        folder: 'SOPs',
        visibility: 'Workspace',
        tags: ['YouTube', 'Publishing', 'Checklist'],
        linkedLabel: 'GrowthLift Studio (Channel)',
        author: 'Binayak',
        sopOwner: 'Binayak',
        isPinned: true,
        isFavorite: true,
        lastVerifiedAt: iso(4),
        createdAt: iso(42),
        updatedAt: iso(4),
        body: `## Pre-Publish Checklist
1. Export final master in 4K 24fps (H.264 / high bitrate).
2. Upload SRT captions and proofread technical terms.
3. Add 2 thumbnail variants for A/B test.
4. Set chapters with keyword-rich timestamps.
5. Link end screen to relevant Case Study playlist.

## Post-Publish (First 24h)
- Record final URL inside Content Studio -> Publishing tab.
- Spawn 2-3 Shorts derivatives inside Repurposing.
- Pin a question comment to spark early replies.`,
      }),
      note({
        id: 'kn-2',
        title: 'GrowthLift Studio Brand Voice Guide',
        category: 'Brand Voice',
        folder: 'Content',
        visibility: 'Workspace',
        tags: ['Copywriting', 'Tone', 'Guidelines'],
        linkedLabel: null,
        author: 'Alex',
        lastVerifiedAt: iso(12),
        createdAt: iso(60),
        updatedAt: iso(12),
        body: `## How We Sound
- Direct, analytical, and grounded in real campaign numbers.
- Zero hype words ("game-changer", "unlock", "skyrocket", "secret hack").
- Lead with the concrete outcome or wasted spend problem in the first sentence.

## Audience Context
Home improvement owners (kitchen, bath, roofing, exterior) who value straight answers and measurable booked estimates over marketing jargon.`,
      }),
      note({
        id: 'kn-3',
        title: 'Cold Call Permission-Based Opener',
        category: 'SOP',
        folder: 'Sales',
        visibility: 'Workspace',
        tags: ['Outreach', 'Cold Call', 'Script'],
        linkedLabel: 'Cold Call Opener That Doesn’t Sound Scripted',
        author: 'Sam',
        sopOwner: 'Binayak',
        lastVerifiedAt: iso(6),
        createdAt: iso(25),
        updatedAt: iso(6),
        body: `## 20-Second Opener
"Hi [Name], this is [Rep] calling from GrowthLift Studio. I know I'm catching you out of the blue — do you have 27 seconds for me to tell you why I'm calling, and you can tell me if it's worth continuing?"

## If Yes
"We work specifically with [niche] contractors in [city] fixing wasted Google Ads spend and turning missed clicks into booked estimates. Are you currently running any paid search or mostly referrals?"`,
      }),
      note({
        id: 'kn-4',
        title: 'Competitor Landing Page Teardown Notes',
        category: 'Research',
        folder: 'Research',
        visibility: 'Workspace',
        tags: ['CRO', 'Google Ads', 'Home Improvement'],
        linkedLabel: 'Before/After Landing Page Teardown',
        author: 'Maya',
        lastVerifiedAt: null,
        createdAt: iso(9),
        updatedAt: iso(2),
        body: `## Patterns Across Top-Converting Pages (>7% CVR)
- Phone number + estimate CTA both visible above the fold on mobile.
- Real crew & truck photo (not generic stock remodel images).
- Local zip code / neighborhood proof right below the headline.
- 3-field estimate form (Name, Phone, Project Type) — no long essays.`,
      }),
      note({
        id: 'kn-5',
        title: 'Weekly Ops Review — Dec 2026',
        category: 'Meeting Note',
        folder: 'Meetings',
        visibility: 'Workspace',
        tags: ['Weekly Review', 'Priorities'],
        linkedLabel: 'Work OS Internal Rollout',
        author: 'Binayak',
        lastVerifiedAt: iso(1),
        createdAt: iso(1),
        updatedAt: iso(1),
        body: `## Decisions Made
- Content Studio is our #1 focus for Q1 rollout.
- Switch all team SOPs and scripts into Knowledge Hub instead of scattered docs.
- Connect Supabase staging credentials next week so live data flows into Overview.

## Action Items
- [ ] Finalize thumbnail test for Google Ads tutorial.
- [ ] Finish SEO guide outline from video transcript.
- [ ] Audit older SOP verification dates.`,
      }),
    ],
  }
}
