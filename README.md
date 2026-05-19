# YouTube Outlier Finder

Discover what's actually working on YouTube in any niche. Enter a topic, get back the videos that are significantly **outperforming their channel's average** — the ones the algorithm is actively pushing.

## The problem

Most creators guess what to make. The creators who grow fast study **outlier videos** — content that punches way above its channel's normal viewcount. Finding these manually means scrolling through dozens of channels, doing the subscriber-to-views math in your head, and filtering out flukes. It takes hours per topic.

## What it does

Enter a topic or niche and the app:

1. **Searches YouTube** for relevant videos via the YouTube Data API v3.
2. **Scores each video** using an **outlier algorithm** — comparing view count against the channel's subscriber base and recent baseline.
3. **Surfaces the overperformers** so you can study the formats and hooks that are working.
4. **Filters by Shorts vs long-form**, sorts by outlier score, and highlights title-text matches as you search.
5. **Saves ideas** to *My Ideas* — pin the videos you want to study or model.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | Next.js, shadcn/ui, TypeScript |
| Backend | Hono, TypeScript |
| Database | Supabase (Postgres) |
| AI | Google Gemini (2.5 Flash Lite) for content analysis |
| External APIs | YouTube Data API v3 |
| Monorepo | pnpm workspaces |

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the system diagram and service layout.

## Getting started

```bash
# Install
pnpm install

# Configure
cp .env.example .env
# Fill in YouTube Data API v3 key, Supabase URL/anon key, Gemini API key

# Run dev server
pnpm dev
```

## Project structure

```
apps/
  web/                 # Next.js frontend
packages/
  shared/              # Shared types and utilities
ARCHITECTURE.md        # System diagram and component layout
```

## Status

Active development. Phase 2 (the `/discover` AI feed) ships on the `ai-pivot` branch.

## Built by

[vigneshsm.com](https://vigneshsm.com) — AI-powered apps developer.

## License

MIT — see [LICENSE](./LICENSE).
