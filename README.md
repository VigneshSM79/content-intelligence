# AI Signal

**Daily intelligence on AI content.** Track what's blowing up across AI news, money-making, tutorials, and culture on YouTube. Save ideas, write scripts.

## What It Does

AI Signal is a content intelligence tool built specifically for creators in the AI space. It surfaces the highest-outlier YouTube videos across four AI content angles — so you always know what's working right now.

**Four content angles:**
- **News & Releases** — model launches, product announcements, research breakthroughs
- **Money** — AI side hustles, agencies, automation businesses, tool reviews
- **Tutorials** — agent building, prompt engineering, tool walkthroughs
- **Culture** — debates, viral moments, community discourse

**Outlier scoring:** every video is scored by comparing its views against the channel's subscriber count. A 10x outlier on a 20k-sub channel is a stronger signal than a million-view video from MrBeast.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS |
| Backend | Next.js API Routes, TypeScript |
| Database | SQLite (Drizzle ORM) |
| AI | Gemini 2.5 Flash Lite |
| Data | YouTube Data API v3 |
| Monorepo | pnpm workspaces |

## Getting Started

```bash
# Install dependencies
pnpm install

# Set environment variables
YOUTUBE_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here

# Run development server
pnpm dev
```

Open `http://localhost:3000` — lands on the Discover feed.

## Project Structure

```
apps/web/          # Next.js frontend + API routes
packages/shared/   # Shared types and utilities (outlier scoring)
```

## Roadmap (V2)

- Hacker News AI front page integration
- arXiv cs.AI / cs.LG paper feed
- Product Hunt AI category
- X/Twitter AI account monitoring
- AI newsletter RSS feeds (Ben's Bites, TLDR AI)
- GitHub trending AI repos
