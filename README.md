# YouTube Outlier Finder

  Discover what's actually working on YouTube in any niche. Enter a topic, get back the videos that are significantly outperforming their channel's average — the ones worth paying attention to.

  ## The Problem

  Most creators guess what to make. The creators who grow fast study outlier videos — content that punches way above its channel's normal viewcount. Finding these manually takes hours.

  ## What It Does

  Enter any topic or niche and the app:
  1. Searches YouTube for relevant videos
  2. Scores each video using an **Outlier Algorithm** — compares view count against the channel's subscriber base to find overperformers
  3. Surfaces the videos with the highest outlier scores — these are the formats and topics the algorithm is actively pushing

  ## Tech Stack

  | Layer | Technology |
  |-------|-----------|
  | Frontend | Next.js, shadcn/ui, TypeScript |
  | Backend | Hono, TypeScript |
  | Database | Supabase |
  | APIs | YouTube Data API v3 |
  | Monorepo | pnpm workspaces |

  ## Getting Started

  ```bash
  # Install dependencies
  pnpm install

  # Set up environment variables
  cp .env.example .env
  # Add your YouTube Data API v3 key

  # Run development server
  pnpm dev

  Project Structure

  apps/web/          # Next.js frontend
  packages/shared/   # Shared types and utilities

  Built By

  https://vigneshsm.com — AI-powered apps developer
