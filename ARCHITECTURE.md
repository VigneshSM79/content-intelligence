# Architecture — AI Signal

## System Overview

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│              Next.js + Tailwind CSS              │
│    Discover │ My Ideas │ Write │ Vault │ Settings │
└──────────────────────┬──────────────────────────┘
                       │ HTTP/REST
┌──────────────────────┴──────────────────────────┐
│                   Backend API                    │
│              Next.js API Routes                  │
├──────────┬───────────┬──────────────────────────┤
│ Discover │  YouTube  │        Setup             │
│  Service │  Service  │       Service            │
└────┬─────┴─────┬─────┴──────────────────────────┘
     │           │
┌────┴────┐ ┌───┴──────┐ ┌──────────┐
│YouTube  │ │ Gemini   │ │  SQLite  │
│Data API │ │  API     │ │(Drizzle) │
│  v3     │ │          │ │          │
└─────────┘ └──────────┘ └──────────┘
```

## API Routes

### Discover
- `POST /api/discover/feed` — Aggregate AI video feed across angles and time window

### YouTube Research
- `POST /api/youtube/analyze` — Full keyword analysis (shorts + longform)
- `POST /api/youtube/outliers` — Find breakout videos
- `POST /api/youtube/trending` — Recent trending content
- `POST /api/youtube/journey` — Audience journey mapping
- `POST /api/youtube/visual-words` — Emotional word analysis
- `POST /api/youtube/shorts-search` — Dedicated Shorts search

### Ideas
- `GET /api/ideas` — List saved ideas
- `POST /api/ideas` — Save a video as an idea
- `PATCH /api/ideas/:id` — Update idea status/notes
- `DELETE /api/ideas/:id` — Delete idea

### Setup (internal)
- `GET/POST /api/setup/audience` — Read/write creator hypothesis
- `GET/POST /api/setup/watch-list` — Manage watched channels
- `DELETE /api/setup/watch-list/:id` — Remove channel

### Future (V2 candidates)
- `GET /api/discover/hn` — Hacker News AI front page
- `GET /api/discover/arxiv` — arXiv cs.AI papers
- `GET /api/discover/producthunt` — Product Hunt AI launches
- `GET /api/discover/github` — GitHub trending AI repos

## Database Schema (Drizzle / SQLite)

### content_ideas
- id, title, source, source_platform, source_video_id, source_url
- channel_name, outlier_score, format, status, notes, my_angle
- video_views, channel_subscribers, created_at

### watch_list
- id, platform, creator_name, channel_id, subscriber_count, added_at

### audience_profile
- id, who_are_they, their_pain, keywords, desired_action, page_hypothesis, updated_at

## Key Algorithms

### Outlier Score
```
outlierScore = videoViews / channelSubscribers
- 10x+ = MASSIVE (★★★)
- 5-10x = STRONG (★★)
- 2-5x = OUTLIER (★)
- <2x  = Normal
```

### Angle Classification
Videos in the Discover feed are tagged with one of four angles based on the keyword that surfaced them:
- `news` — keywords: GPT-5, Claude Opus 4, model release, AI breakthrough, ...
- `money` — keywords: AI side hustle, AI agency, make money with AI, ...
- `tutorials` — keywords: build AI agent, prompt engineering, Cursor tutorial, ...
- `culture` — keywords: AI safety debate, AGI timeline, AI doom, ...

Keyword-to-angle mapping lives in `apps/web/lib/ai-keywords.ts`.

## AI Channel Seed List

On first run, `apps/web/scripts/seed-ai-channels.ts` inserts a curated set of AI YouTube channels into the `watch_list` table (Matthew Berman, AI Explained, Wes Roth, Two Minute Papers, and others). These seed the Discover feed with known-good AI content sources.
