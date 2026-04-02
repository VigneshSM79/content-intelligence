# Content Intelligence Platform — Master Plan

## Vision
A content intelligence platform that answers: "What content should I make this week to drive app downloads?"
Built for a digital wellness creator (Vignesh) who has a mobile app helping users reduce phone addiction. Target audience: 18-35 year olds.

## Tech Stack
- **Runtime**: Node.js + TypeScript (full stack)
- **Backend**: Hono (lightweight, fast, TypeScript-first)
- **Frontend**: Next.js 14+ (App Router) + shadcn/ui + Tailwind CSS
- **Database**: SQLite with Drizzle ORM
- **AI Layer**: Claude via skills + sub-agents (Claude Code)
- **Package Manager**: pnpm (monorepo)

## Data Sources
1. **YouTube Data API v3** — Outlier videos, trending topics, keyword analysis, Shorts vs Long-form
2. **Meta Ad Library API** — Competitor ad creative, spend ranges, duration, UGC-to-ad pipeline (FREE, official)
3. **Instagram** — UGC content discovery (approach TBD: Apify / unofficial API / manual curation)

## Core Modules

### 1. YouTube Researcher
- Keyword analysis with outlier scoring (views ÷ subscribers)
- Shorts vs Long-form breakdown
- Trending content detection
- Audience journey mapping (4-stage awareness funnel)
- Visual word analysis (emotionally resonant title words)

### 2. Instagram UGC Researcher
- Find top-performing UGC content in digital wellness / phone addiction niche
- Track competitor accounts and hashtags
- Identify content patterns that drive engagement

### 3. Ad Spy (Meta Ad Library)
- Monitor competitor ads (Opal, One Sec, ScreenZen, etc.)
- Identify UGC content that got converted into paid ads
- Track ad creative, spend, and duration
- Surface winning ad formats and hooks

### 4. Topic Validator
- Take a content idea → check YouTube/Instagram data to validate potential
- Score ideas on: search volume, competition, outlier potential, audience fit
- Quick yes/no with reasoning

### 5. Content Strategist
- Synthesize research from all modules into weekly content plan
- Prioritize topics by download-driving potential (not just views)
- Suggest format (Short, Long-form, UGC, Reel)

### 6. Script Writer & Production Pipeline
- Ideation → Packaging (title + thumbnail) → Script → Retention audit → Performance coaching
- Dan Harmon story wheel structure
- New Opportunity framing (Russell Brunson methodology)

## Sub-Agent Architecture

| Agent | Purpose | Isolation Reason |
|-------|---------|-----------------|
| youtube-researcher | YouTube API calls + analysis | Heavy data processing |
| instagram-researcher | UGC content discovery | Different data source/format |
| ad-spy | Meta Ad Library queries | Separate API, different analysis |
| topic-validator | Validate content ideas with data | Quick loop, keeps main context clean |
| content-strategist | Weekly plan synthesis | Reads from storage, not other agents |
| frontend-builder | UI components and pages | Completely independent work |
| script-writer | Full video scripts | Long output, isolated |
| doc-writer | Create/update .md files and docs | Keeps main context clean |

### Design Principle
Agents write results to shared storage (DB / files). Other agents read from storage. Main conversation stays thin — orchestration only.

## Project Structure (Target)
```
youtube_system/
├── apps/
│   ├── web/                  # Next.js frontend
│   │   ├── app/              # App Router pages
│   │   ├── components/       # UI components (shadcn)
│   │   └── lib/              # Client utilities
│   └── api/                  # Hono backend
│       ├── src/
│       │   ├── routes/       # API route handlers
│       │   ├── services/     # Business logic per module
│       │   ├── db/           # Drizzle schema + migrations
│       │   └── lib/          # Shared utilities
│       └── package.json
├── packages/
│   └── shared/               # Shared types, constants
├── .claude/
│   └── skills/               # Claude skills for production pipeline
├── data/                     # SQLite DB, cached results
├── PLAN.md                   # This file
├── pnpm-workspace.yaml
├── tsconfig.json             # Root TS config
└── package.json              # Root package.json
```

## Phases

### Phase 1 — Foundation
- [ ] Set up TypeScript monorepo (pnpm workspaces)
- [ ] Hono API with health check
- [ ] Next.js frontend with shadcn/ui
- [ ] SQLite + Drizzle ORM schema
- [ ] YouTube Data API integration (port from Python)

### Phase 2 — YouTube Intelligence
- [ ] Outlier scoring algorithm
- [ ] Shorts vs Long-form analysis
- [ ] Trending detection
- [ ] Audience journey mapping
- [ ] Visual word analysis
- [ ] Results storage + dashboard UI

### Phase 3 — Ad Intelligence
- [ ] Meta Ad Library API integration
- [ ] Competitor monitoring setup
- [ ] Ad creative analysis
- [ ] UGC-to-ad detection pipeline

### Phase 4 — Instagram UGC
- [ ] Instagram data source integration
- [ ] UGC content scoring
- [ ] Competitor account tracking
- [ ] Content pattern analysis

### Phase 5 — AI Strategy Layer
- [ ] Topic validator agent
- [ ] Content strategist agent
- [ ] Script writer pipeline (6-step)
- [ ] Weekly content plan generation

### Phase 6 — Polish
- [ ] Full dashboard with cross-platform insights
- [ ] Export/share functionality
- [ ] Performance tracking (did the content actually drive downloads?)

## Open Questions
1. Which competitors to monitor? (Opal, One Sec, ScreenZen — confirm list)
2. Instagram approach — specific accounts vs hashtag search?
3. Meta Ad Library API access — need setup?
4. Deployment — local-only or hosted?
