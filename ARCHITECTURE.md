# Architecture — Content Intelligence Platform

## System Overview

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│              Next.js + shadcn/ui                 │
│    Dashboard │ Research │ Strategy │ Scripts      │
└──────────────────────┬──────────────────────────┘
                       │ HTTP/REST
┌──────────────────────┴──────────────────────────┐
│                   Backend API                    │
│                 Hono + TypeScript                 │
├──────────┬───────────┬───────────┬──────────────┤
│ YouTube  │ Instagram │  Ad Spy   │  Strategy    │
│ Service  │  Service  │  Service  │  Service     │
└────┬─────┴─────┬─────┴─────┬─────┴──────┬──────┘
     │           │           │            │
┌────┴────┐ ┌───┴────┐ ┌───┴─────┐ ┌────┴─────┐
│YouTube  │ │Instagram│ │Meta Ad  │ │ Claude   │
│Data API │ │  TBD    │ │Library  │ │   API    │
│  v3     │ │         │ │  API    │ │          │
└─────────┘ └────────┘ └─────────┘ └──────────┘
                    │
              ┌─────┴─────┐
              │  SQLite    │
              │ (Drizzle)  │
              └────────────┘
```

## API Routes

### YouTube Research
- `POST /api/youtube/analyze` — Full keyword analysis
- `POST /api/youtube/outliers` — Find breakout videos
- `POST /api/youtube/trending` — Recent trending content
- `POST /api/youtube/journey` — Audience journey mapping
- `POST /api/youtube/visual-words` — Emotional word analysis

### Ad Intelligence
- `POST /api/ads/search` — Search competitor ads
- `GET /api/ads/competitors` — List monitored competitors
- `POST /api/ads/competitors` — Add competitor to monitor
- `GET /api/ads/trends` — Ad creative trends

### Instagram UGC
- `POST /api/instagram/search` — Search UGC content
- `GET /api/instagram/accounts` — Tracked accounts
- `POST /api/instagram/accounts` — Add account to track
- `GET /api/instagram/trending` — Top performing UGC

### Strategy
- `POST /api/strategy/validate-topic` — Validate a content idea
- `GET /api/strategy/weekly-plan` — Generate weekly content plan
- `GET /api/strategy/insights` — Cross-platform insights

### Results & Storage
- `GET /api/results` — List all saved research
- `GET /api/results/:id` — Get specific result
- `DELETE /api/results/:id` — Delete result

## Database Schema (Drizzle)

### research_results
- id, type (youtube/instagram/ad), keyword, command, data (JSON), created_at

### competitors
- id, name, platform, account_id, meta_page_id, tracked_since

### content_ideas
- id, title, source, validation_score, status, notes, created_at

### weekly_plans
- id, week_start, plan_data (JSON), created_at

## Key Algorithms

### Outlier Score
```
outlierScore = videoViews / channelSubscribers
- 10x+ = MASSIVE (★★★)
- 5-10x = STRONG (★★)
- 2-5x = OUTLIER (★)
- <2x = Normal
```

### Download Potential Score (New)
```
downloadPotential = f(outlierScore, audienceStageMatch, formatFit, competitorAdPresence)
- Weighs whether similar content has been used in competitor ads (high signal)
- Weighs audience journey stage (Stage 1-2 = awareness, Stage 3-4 = conversion)
- Higher score = more likely to drive app downloads, not just views
```
