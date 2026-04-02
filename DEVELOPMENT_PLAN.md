# Development Plan — Content Intelligence Platform

## Handoff Notes for Sonnet
This document is the implementation guide. Read PLAN.md first for full context.
Build phase by phase. Each phase should be fully working before starting the next.
Stack: Next.js 16 (App Router), TypeScript, shadcn/ui, Tailwind v4, Supabase JS client.
All code lives in apps/web/. API routes in apps/web/app/api/. Pages in apps/web/app/.

---

## Phase 1 — Foundation & Setup Flow
*Goal: User can complete one-time setup and the app remembers it*

### New Supabase Tables Needed
Run in Supabase SQL editor:

```sql
create table if not exists audience_profile (
  id bigint generated always as identity primary key,
  who_are_they text,
  their_pain text,
  keywords text[], -- e.g. ['phone addiction', 'dopamine detox', 'screen time']
  desired_action text,
  page_hypothesis text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists watch_list (
  id bigint generated always as identity primary key,
  platform text not null, -- 'youtube' | 'instagram'
  creator_name text not null,
  channel_id text, -- YouTube channel ID
  instagram_handle text,
  subscriber_count bigint,
  added_at timestamptz not null default now()
);

create table if not exists competitors (
  id bigint generated always as identity primary key,
  name text not null,
  meta_page_id text, -- for Meta Ad Library
  added_at timestamptz not null default now()
);

create table if not exists content_ideas (
  id bigint generated always as identity primary key,
  source_platform text not null, -- 'youtube' | 'instagram' | 'meta_ads'
  source_video_id text,
  source_url text,
  title text not null,
  channel_name text,
  outlier_score numeric,
  my_angle text,
  hook_style text,
  format text, -- 'short' | 'long'
  status text not null default 'saved', -- saved | developed | scripted | recorded | published
  idea_card jsonb, -- full assembled idea card
  created_at timestamptz not null default now()
);

create table if not exists scripts (
  id bigint generated always as identity primary key,
  idea_id bigint references content_ideas(id),
  content text not null,
  hook text,
  body text,
  cta text,
  created_at timestamptz not null default now()
);

create table if not exists vault_hooks (
  id bigint generated always as identity primary key,
  name text not null,
  template text not null, -- Mad-lib style template
  original_hook text,
  source_url text,
  created_at timestamptz not null default now()
);

create table if not exists vault_styles (
  id bigint generated always as identity primary key,
  name text not null,
  description text,
  style_prompt text not null, -- instructions for Claude
  source_transcript text,
  created_at timestamptz not null default now()
);
```

### Pages to Build

**`app/setup/page.tsx`** — Multi-step setup wizard (4 steps)
- Step 1: Audience profile form (who, pain, keywords, desired action)
- Step 2: YouTube keyword research — searches YouTube API with their keywords, shows outlier video cards (10k–100k creators, last 6 months, 2x+ outlier score). User browses to understand the niche.
- Step 3: Page hypothesis — text area with prompt "Based on what you just saw, what is the big idea for your page?" No AI suggestions — user writes it themselves.
- Step 4: Watch list builder — search YouTube creators by name/keyword, shows their subscriber count, user adds them. Min 5 required to proceed.
- Save all to Supabase on completion
- On completion, redirect to /this-week

**`app/setup/instagram/page.tsx`** — Instagram watch list (separate step)
- App searches Instagram by audience keywords (using Apify or similar)
- Shows suggested creators with follower counts
- User taps to add to watch list
- Can skip and do later

**Middleware / redirect logic**
- If audience_profile table is empty → redirect to /setup
- Otherwise → proceed normally

### API Routes to Build
- `POST /api/setup/audience` — save audience profile
- `POST /api/setup/watch-list` — add creator to watch list
- `DELETE /api/setup/watch-list/[id]` — remove creator
- `GET /api/setup/watch-list` — list watch list
- `POST /api/setup/competitors` — add competitor

### Components to Build
- `<SetupWizard>` — multi-step container with progress indicator
- `<CreatorCard>` — shows creator name, subscriber count, add button
- `<VideoCard>` — shows video title, channel, outlier score badge, days ago, save button
- `<OutlierBadge>` — color-coded: MASSIVE=green, STRONG=blue, OUTLIER=amber, NORMAL=gray

---

## Phase 2 — Discover Feed
*Goal: User sees this week's top ideas from all three sources*

### Pages to Build

**`app/discover/page.tsx`** — Main discover feed
- Three tabs: YouTube | Meta Ads | Instagram
- Each tab shows swipeable/scrollable cards
- Filter bar at top: timeline (30d/2m/6m/1y), min outlier score slider
- ❤️ Save button on each card → saves to content_ideas table with status='saved'
- Cards are mobile-optimized (large tap targets, readable text)

**`app/this-week/page.tsx`** — Auto-curated briefing
- Shows top 5 YouTube outliers from watch list (this week)
- Shows any new competitor ads from Meta Ad Library
- Quick-save buttons
- Link to full Discover page

### API Routes to Build
- `GET /api/discover/youtube` — fetch outlier videos from watch list creators, apply filters
- `GET /api/discover/meta-ads` — fetch competitor ads from Meta Ad Library
- `GET /api/discover/instagram` — fetch top Reels from Instagram watch list
- `POST /api/ideas` — save an idea
- `GET /api/ideas` — list all ideas with status filter

### YouTube Discover Logic
For each creator in watch list:
1. Fetch their recent videos (filtered by timeline)
2. Get channel subscriber count
3. Calculate outlier score (views / subscribers)
4. Filter: only 2x+ scores
5. Sort by outlier score descending
6. Return top results

### Meta Ad Library Logic
For each competitor in competitors table:
1. Search Meta Ad Library API by page name/ID
2. Filter: active ads only
3. Show ad creative, copy, run duration
4. Longer running = higher confidence signal

---

## Phase 3 — Develop Flow
*Goal: User turns a saved idea into a complete idea card*

### Pages to Build

**`app/ideas/page.tsx`** — Ideas pipeline (kanban)
- Columns: Saved | Developed | Scripted | Recorded | Published
- Each card: title, source platform icon, outlier score, days since saved
- Click card → open develop flow

**`app/ideas/[id]/develop/page.tsx`** — 4-step develop wizard

Step 1: Why It Worked
- Show original video details
- Plain-English outlier explanation: "This video got Nx their normal views. The hook was: [hook text]. The breakout was likely driven by: [topic analysis]."

Step 2: Your Angle
- 3 text areas with prompts:
  - "What did the original miss that you know from building your app?"
  - "What would your audience want to know that wasn't covered?"
  - "What's your unique take as a founder?"

Step 3: Format + Hook
- App searches Instagram + Meta Ads for same topic
- Shows 3–5 format/hook examples as cards
- User picks one (or writes their own)
- Format choice: Short (<60s) or Long (8–12 min)

Step 4: Idea Card Review
- Assembled card: topic + angle + hook + format + connection to page hypothesis
- Edit any field
- Confirm → status updated to 'developed'

### API Routes to Build
- `GET /api/ideas/[id]` — get single idea
- `PATCH /api/ideas/[id]` — update idea (status, angle, hook, etc.)
- `GET /api/develop/context` — fetch Instagram + Meta Ads context for a topic

---

## Phase 4 — Write (Script Studio)
*Goal: User gets a complete script ready to record*

### Pages to Build

**`app/write/page.tsx`** — Script studio entry (shows developed ideas ready to script)

**`app/write/[ideaId]/page.tsx`** — Script editor
- Shows idea card summary at top
- "Generate Script" button → calls Claude API
- Script rendered in sections: Hook | Body | CTA
- Each section editable inline
- "Regenerate section" button per section
- "Copy to clipboard" button (for pasting into phone notes)
- "Save to Vault" — save hook or style to vault
- On save → idea status updated to 'scripted'

### API Routes to Build
- `POST /api/write/generate` — call Claude to generate script
  - Input: idea card + audience profile + page hypothesis + format
  - Output: { hook, body, cta, fullScript }
- `POST /api/vault/hooks` — save hook to vault
- `POST /api/vault/styles` — save style to vault
- `GET /api/vault/hooks` — list hooks
- `GET /api/vault/styles` — list styles

### Claude Prompt Structure
```
You are a content script writer for a digital wellness creator.

AUDIENCE: {audience_profile.who_are_they}
THEIR PAIN: {audience_profile.their_pain}
PAGE HYPOTHESIS: {audience_profile.page_hypothesis}
DESIRED ACTION: {audience_profile.desired_action}

IDEA:
- Topic: {idea.title}
- My Angle: {idea.my_angle}
- Hook Style: {idea.hook_style}
- Format: {idea.format} (short = under 60 seconds, long = 8-12 minutes)

Write a {format} script with:
1. HOOK (first 3 seconds — use the hook style above)
2. BODY (the angle, facts, story — calm, empathetic, direct tone)
3. CTA (soft nudge toward downloading the app — never pushy)

Output as JSON: { hook, body, cta }
```

---

## Phase 5 — Vault
*Goal: Save and reuse proven hooks and styles*

### Pages to Build

**`app/vault/page.tsx`**
- Two tabs: Hooks | Styles
- Hooks tab: grid of hook template cards, each with name + template text + source
- Styles tab: list of style cards with name + description
- Add new hook/style manually
- Delete

---

## Phase 6 — Settings & Polish
*Goal: Everything is editable, app feels complete*

### Pages to Build

**`app/settings/page.tsx`**
- Edit audience profile
- Edit page hypothesis
- Manage YouTube watch list (add/remove)
- Manage Instagram watch list (add/remove)
- Manage competitors (add/remove)

### Polish Tasks
- Empty states on every page (with clear next-action prompts)
- Loading skeletons on all data-fetching pages
- Error handling with friendly messages
- Mobile nav (bottom tab bar on small screens)
- "This Week" page shows real data (not placeholder stats)

---

## Build Order Summary

| Phase | Key Output | Estimated Complexity |
|-------|-----------|---------------------|
| 1 — Setup | User can complete onboarding, data saved to Supabase | Medium |
| 2 — Discover | Weekly feed from YouTube + Meta Ads + Instagram | High (API integrations) |
| 3 — Develop | Idea card wizard, status pipeline | Medium |
| 4 — Write | Claude script generation, editor | Medium |
| 5 — Vault | Hook/style library | Low |
| 6 — Polish | Settings, empty states, mobile nav | Low |

---

## Key Files to Know
- `apps/web/lib/db/index.ts` — Supabase client
- `apps/web/lib/services/youtube.ts` — YouTube API service (already built)
- `apps/web/lib/db/tables.sql` — existing table definitions
- `apps/web/app/layout.tsx` — root layout with sidebar nav
- `.env.local` — YOUTUBE_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY

## Notes for Sonnet
- Always read AGENTS.md before writing Next.js code (breaking changes in this version)
- Use `@supabase/supabase-js` client from `lib/db/index.ts` — never use Drizzle (removed)
- Keep prompts to Claude short — pass idea card as structured JSON, not prose
- Mobile-first always — test every layout at 375px width mentally
- Add new Supabase tables by giving user the SQL to run, don't try to create them programmatically
