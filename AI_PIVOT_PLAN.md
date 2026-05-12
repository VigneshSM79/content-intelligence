# AI Pivot Plan — Sonnet Handoff

## How to use this document

This is a complete handoff document for the execution agent (Sonnet). It assumes no prior conversation context. Read it top to bottom before doing anything. Each phase has explicit file paths, line numbers, exit criteria, and decisions either pre-resolved or flagged for the user.

---

## Project context

This repo (`D:\Dev\misc\youtube_system`) is a YouTube content intelligence platform currently built as a general-purpose tool: user enters their niche, audience, and keywords; the app finds outlier YouTube videos and saves them as content ideas.

**The pivot:** convert it from general-purpose to **AI-only**. The product will become a curated feed of "what's blowing up in AI on YouTube right now," covering four content angles:

1. **News & releases** — new models, product launches, research announcements
2. **Money** — AI side hustles, agencies, automation businesses, tool reviews
3. **Tutorials** — building agents, prompt engineering, tool walkthroughs
4. **Culture** — debates, drama, viral AI moments, community discourse

**Why this pivot:** The owner is building this as a portfolio piece. A sharply niched product ("AI content radar") tells a much stronger story than a generic content tool. The general-purpose version has been snapshotted on GitHub as the tag `v1-general-purpose` for permanent recoverability.

**V1 scope is YouTube only.** Do **not** add Hacker News, arXiv, Product Hunt, X/Twitter, RSS, or GitHub trending in this pass — those are V2 candidates and explicitly out of scope.

---

## Pre-resolved decisions

- **Product name:** `AI Signal`
- **Logo letters:** `AS`
- **Working branch:** `ai-pivot` (already created and checked out)
- **Source of truth tag for rollback:** `v1-general-purpose` on `origin`
- **Sources in V1:** YouTube only
- **Content angles to support:** all four (news, money, tutorials, culture)

## Open decisions — ask the user before executing the relevant phase

- **`/this-week` page** — currently a stub. Options: (a) delete it and remove from sidebar, (b) repurpose as a "Weekly AI Digest" that summarizes the past 7 days from Discover. Default if user declines to choose: **delete and remove from sidebar** (cleanest portfolio story). Ask before Phase 4.

---

## Conventions you must follow

- **TypeScript only.** No Python anywhere in this project — ever.
- **Next.js version note:** see `apps/web/AGENTS.md`. This is **not** the Next.js you know from training data — APIs, conventions, and file structure may differ. Before writing any Next.js code, read the relevant guide in `apps/web/node_modules/next/dist/docs/` and heed deprecation notices.
- **No sub-agents.** Do all work directly in the main conversation. Do not spawn Explore, general-purpose, or any other agent for this project — the owner has an explicit "no agents" rule.
- **Pre-commit-style discipline:** commit after each phase completes (not after each file), with a clear message like `phase 1: rebrand to AI Signal`. Stay on the `ai-pivot` branch. Do not push to `origin` until the owner approves.
- **No backwards-compat shims.** When deleting code in Phase 3, delete it cleanly — don't leave `// removed` comments or unused re-exports.
- **Test in browser before declaring a phase done.** `pnpm dev` from `apps/web`, click through the affected pages, confirm no console errors. Type checking is necessary but not sufficient.

---

## Phase 0 — Snapshot ✅ COMPLETE

Already done by the previous agent. State on disk:
- Tag `v1-general-purpose` pushed to `origin`
- `main` is up to date with `origin`
- Working branch `ai-pivot` is checked out
- `AI_PIVOT_PLAN.md` (this file) is the only untracked file

No action needed. Listed here for completeness.

---

## Phase 1 — Branding & identity

**Goal:** every user-facing surface announces `AI Signal`.

### Files to edit

#### `apps/web/app/layout.tsx`
- **lines 16-19** — `Metadata` object:
  ```ts
  title: "AI Signal",
  description: "Daily intelligence on AI content — track what's blowing up across AI news, tools, business, and culture on YouTube.",
  ```
- **lines 47-51** — sidebar logo block: replace `CI` with `AS` in the logo div, and `Content Intel` with `AI Signal` in the brand text. Optionally change `bg-indigo-500` to a slightly different accent (e.g. `bg-cyan-500`) to mark the visual reset — confirm with user.
- **line 74** — footer `v1.0 · Creator Suite` → `v1.0 · AI Signal`.

#### `apps/web/app/setup/page.tsx`
- **lines 1149-1162** — header logo `CI` → `AS`, `Content Intel` → `AI Signal`. Light touch only; this file may be deleted entirely in Phase 3.

#### `apps/web/README.md`
- Rewrite the entire file to pitch `AI Signal`. One-liner suggestion:
  > **AI Signal** — daily intelligence on AI content. Track what's blowing up across AI news, money, tutorials, and culture on YouTube. Save ideas, write scripts.

#### Root `README.md`
- Same rewrite. Keep concise (≤ 30 lines) — the architecture file carries the depth.

#### `ARCHITECTURE.md`
- Rewrite the system overview diagram to drop the Instagram + Ad Spy boxes (they were aspirational and won't be built in V1).
- Update API routes section: add the new Discover route from Phase 2, mark Instagram and Ad routes as "future".
- Update the algorithms section: add the `angle` classification heuristic from Phase 2.

#### `package.json` (root, `apps/web/package.json`, `packages/shared/package.json`)
- `name` fields → `ai-signal`, `@ai-signal/web`, `@ai-signal/shared` (or similar scoped naming).
- Do **not** change `name` if it breaks workspace resolution — verify with `pnpm install` after.

### Exit criteria
- Browser tab title reads `AI Signal`.
- Sidebar logo reads `AS` and `AI Signal`.
- `pnpm dev` runs without console errors.
- No remaining `Content Intel` strings via `Grep` across `apps/web/app/**` (excluding files scheduled for deletion in Phase 3).

### Commit message
`phase 1: rebrand to AI Signal`

---

## Phase 2 — Build `/discover` as the AI-on-YouTube centerpiece

**Goal:** `/discover` becomes the default landing page and the demoable feature. It shows a live feed of high-outlier AI videos across the four angles, with filtering and "Save to My Ideas".

### Step 2.1 — Curated AI keyword library

Create `apps/web/lib/ai-keywords.ts`:

```ts
export type AIAngle = "news" | "money" | "tutorials" | "culture";

export const AI_KEYWORDS_BY_ANGLE: Record<AIAngle, string[]> = {
  news: [
    "GPT-5", "Claude Opus 4", "Gemini 3", "Llama 4",
    "OpenAI announcement", "Anthropic news", "Google DeepMind",
    "AI model release", "AI breakthrough", "new AI model"
  ],
  money: [
    "AI side hustle", "make money with AI", "AI agency",
    "AI automation business", "AI SaaS", "AI faceless YouTube",
    "AI affiliate marketing", "AI dropshipping", "ChatGPT money",
    "AI freelance"
  ],
  tutorials: [
    "build AI agent", "prompt engineering", "Cursor tutorial",
    "Claude Code tutorial", "n8n AI workflow", "LangChain tutorial",
    "RAG tutorial", "AI app tutorial", "Replit agent",
    "AI coding tutorial"
  ],
  culture: [
    "AI safety debate", "AGI timeline", "Sam Altman interview",
    "AI doom", "AI ethics", "open source AI",
    "AI jobs replaced", "AI hype", "AI bubble",
    "AI controversy"
  ],
};

export const ALL_AI_KEYWORDS = Object.values(AI_KEYWORDS_BY_ANGLE).flat();
```

These are seed lists — refine through use, do not over-engineer in V1.

### Step 2.2 — Discover API route

Create `apps/web/app/api/discover/feed/route.ts`:

- `POST` handler that accepts `{ angle?: AIAngle | "all", window?: "7d" | "30d", limit?: number }`.
- For each keyword in the selected angle bucket (or all four buckets if `"all"`), call the same YouTube search logic used by `/api/youtube/analyze`. Reuse helpers — do **not** duplicate the YouTube fetch + outlier-score logic. Refactor the analyze route to export the core search function if needed.
- Aggregate results across keywords, dedupe by `videoId`, sort by `outlierScore` descending.
- Tag each result with the `angle` it came from (the keyword's bucket). If a video matched multiple buckets, prefer the first non-`all` bucket.
- Default `limit`: 50. Default `window`: `7d`. Default `angle`: `"all"`.
- Return shape:
  ```ts
  {
    videos: Array<VideoResult & { angle: AIAngle }>,
    angleCounts: Record<AIAngle, number>
  }
  ```

### Step 2.3 — Discover UI

Rewrite `apps/web/app/discover/page.tsx` (currently a stub):

- Header: `Discover` title, subtitle "What's blowing up in AI on YouTube".
- Filter strip (top, sticky):
  - Angle pills: `All` · `News` · `Money` · `Tutorials` · `Culture`. Pill style copied from `apps/web/app/setup/page.tsx` `PillGroup` component (lines 383-410) — extract that component into `apps/web/components/ui/pill-group.tsx` so it can be shared.
  - Time window: `7d` · `30d`.
  - Min outlier: `All` · `2x+` · `3x+` · `5x+` (reuse from existing setup page).
- Video card grid or list — match the existing styling from `apps/web/app/setup/page.tsx` lines 740-867. Each card shows: thumbnail, title, channel + subs, views, outlier badge, **angle badge** (new), Save button.
- Save button: reuse the save logic from `apps/web/app/setup/page.tsx` lines 595-652. Extract it into a shared hook `apps/web/lib/use-save-idea.ts` to avoid duplication.
- Loading state: skeleton cards. Empty state: "No videos match — try widening the filters."
- Pagination: "Load more" button at the bottom; on click, increment `limit` by 50 and refetch.

### Step 2.4 — Seed AI YouTube channels into the watch list

Create a one-time seed script `apps/web/scripts/seed-ai-channels.ts` that inserts a curated list of AI YouTube channels into the existing `watch_list` table. Locate the Drizzle schema (likely in `packages/shared/src/` or `apps/web/lib/db/`) and use the same insert path the existing `/api/setup/watch-list` route uses.

Seed channel names (Sonnet: verify these still exist on YouTube before inserting):
- Matthew Berman
- AI Explained
- Wes Roth
- Two Minute Papers
- David Ondrej
- Riley Brown
- Mreflow (Matt Wolfe)
- Theo - t3․gg
- Fireship (AI-adjacent)
- Indy Dev Dan

Insert with `platform: "youtube"`, leave `channel_id` and `subscriber_count` null — they'll get populated when the channel is first searched.

Run instructions: add `"seed:ai-channels": "tsx scripts/seed-ai-channels.ts"` to `apps/web/package.json` scripts.

### Step 2.5 — Make Discover the default landing page

Edit `apps/web/app/page.tsx` line 4: change `redirect("/this-week")` to `redirect("/discover")`.

### Exit criteria
- `/discover` shows real videos from the AI feed.
- All four angle filters work and return different subsets.
- Save button writes to `My Ideas` and the saved video appears in `/ideas`.
- Visiting `/` redirects to `/discover`.
- No console errors. Tested in browser end-to-end.

### Commit message
`phase 2: build /discover as AI feed centerpiece`

---

## Phase 3 — Trim `/setup`

**Goal:** delete the niche-discovery flow. The niche is now fixed at "AI," so the audience profile step is dead weight.

### Files to delete
- `apps/web/app/setup/page.tsx` — entire 1187-line wizard. Replace with a single welcome screen, OR delete the route entirely. **Default: delete the route entirely.** The Phase 2.5 redirect already sends users straight to `/discover`.
- `apps/web/app/api/setup/suggest-keywords/route.ts` — Gemini keyword suggestion no longer needed.
- `apps/web/app/setup/instagram/page.tsx` — orphan placeholder, delete.

### Files to keep but modify
- `apps/web/app/api/setup/audience/route.ts` — `/write` still reads this for the page hypothesis. Pre-seed it with a default AI-creator hypothesis on first load instead of asking the user. Suggested default:
  > "Help AI creators ship faster by surfacing what's working on YouTube this week across news, money, tutorials, and culture."
- `apps/web/app/api/setup/watch-list/**` — keep, used by the Phase 2.4 seed script.
- `apps/web/app/api/setup/competitors/route.ts` — verify whether anything still consumes it. If not, delete.

### Sidebar cleanup
- Edit `apps/web/app/layout.tsx` lines 21-28: nav links currently include `/this-week`, `/discover`, `/ideas`, `/write`, `/vault`, `/settings`. After Phase 4 decision below, remove or reorder.

### Exit criteria
- No route under `/setup` resolves.
- `/write` still loads without errors (audience API serves a sensible default).
- `pnpm build` succeeds with no unused-import or dead-code warnings.

### Commit message
`phase 3: delete setup wizard, AI niche is now fixed`

---

## Phase 4 — Sidebar nav cleanup

**Goal:** the sidebar matches the new product shape.

### Decision needed from user before this phase
- Is `/this-week` (currently a stub) being killed or rebuilt as a Weekly AI Digest? **Default to: kill it.**

### Edits
`apps/web/app/layout.tsx` lines 21-28 — new nav order:

```ts
const navLinks = [
  { href: "/discover", label: "Discover", icon: "📡" },
  { href: "/ideas",    label: "My Ideas", icon: "💡" },
  { href: "/write",    label: "Write",    icon: "✍️" },
  { href: "/vault",    label: "Vault",    icon: "🗂️" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];
```

If `/this-week` is being killed: also delete `apps/web/app/this-week/page.tsx`.

### Exit criteria
- Sidebar shows the five nav items above, in order.
- No broken nav links.

### Commit message
`phase 4: sidebar nav cleanup, drop /this-week`

---

## Phase 5 — Light touches on `/write`, `/ideas`, `/vault`

**Goal:** these pages already work on saved videos and don't depend on the niche, but copy and defaults should reflect AI Signal.

### `apps/web/app/write/page.tsx`
- Update any hardcoded copy referencing generic "audience" → AI-framed.
- Default placeholder hypothesis matches the one set in Phase 3 (AI-creator framing).

### `apps/web/app/ideas/page.tsx`
- No structural change needed. Spot-check: does any copy say "your niche" or similar? If yes, AI-frame it.

### `apps/web/app/vault/page.tsx`
- Same spot-check.

### `apps/web/app/settings/page.tsx`
- Remove any UI for changing niche/keywords if it exists (since niche is now fixed).
- Keep watch-list management.

### Exit criteria
- All four pages load and function. Copy is consistent with AI Signal identity.

### Commit message
`phase 5: AI-framed copy across write/ideas/vault/settings`

---

## Phase 6 — Final README + ARCHITECTURE polish

**Goal:** the repo's documentation tells the AI Signal story coherently for portfolio reviewers.

### Root `README.md`
Structure:
- One-liner pitch
- Screenshot or GIF (placeholder OK in this phase; owner will add later)
- Feature list (Discover feed, four-angle classification, save-to-ideas, write studio)
- Tech stack one-liner (Next.js, TypeScript, Drizzle/SQLite, Gemini, YouTube Data API v3)
- Local setup (`pnpm install`, env vars, `pnpm dev`)
- Roadmap section: V2 candidates (HN, arXiv, Product Hunt, X, RSS, GitHub trending)

### `ARCHITECTURE.md`
- Update the system diagram: drop Instagram + Ad Spy, add AI Signal aggregation layer.
- Document the angle classification heuristic from Phase 2.
- Document the seed channel list and how it's loaded.

### Exit criteria
- Both files read coherently. A first-time reader (portfolio reviewer) understands the product in under 60 seconds.

### Commit message
`phase 6: README + ARCHITECTURE polish for AI Signal`

---

## Order of execution

1. **Phase 1** — branding (fast, low-risk, sets the tone)
2. **Phase 3** — trim setup (remove dead surface before building new surface)
3. **Phase 2** — build Discover (the new core)
4. **Phase 4** — sidebar nav
5. **Phase 5** — copy polish across remaining pages
6. **Phase 6** — README + ARCHITECTURE

Rationale for swapping Phase 2 and Phase 3 in execution order: trimming `/setup` first leaves a smaller surface to work against when wiring `/discover`. Less interference, fewer broken-link races during dev.

## Final notes for the executing agent

- After each phase: commit, run `pnpm dev`, click through the affected pages, then check in with the user before starting the next phase. Do not chain phases without a checkpoint.
- If you discover that a phase's plan was wrong (e.g., the Drizzle schema lives somewhere unexpected, or a file's line numbers have shifted), flag it to the user and propose a revised approach rather than improvising silently.
- The `v1-general-purpose` tag on `origin` is the recovery point. If anything goes badly wrong, `git checkout v1-general-purpose` reproduces the pre-pivot state.
