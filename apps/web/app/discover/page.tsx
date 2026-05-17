"use client";

import { useState, useEffect, useCallback } from "react";
import { ANGLES, ANGLE_LABELS, ANGLE_ICONS, type AIAngle } from "@/lib/ai-keywords";
import { useSaveIdea } from "@/lib/use-save-idea";
import { SCRIPT_PROMPT_STORAGE_KEY } from "@/lib/script-prompt";
import type { DiscoverVideo } from "@/lib/services/youtube";

type CommentInfo = { text: string; likes: number };

// ---------------------------------------------------------------------------
// Feed cache (localStorage) — saves YouTube API quota on page loads & filter changes
// ---------------------------------------------------------------------------

const FEED_CACHE_PREFIX = "ai-signal:discover-feed:v2";
const FEED_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

type FeedCacheEntry = {
  videos: DiscoverVideo[];
  hasMore: boolean;
  cachedAt: number;
};

function feedCacheKey(angle: string, win: string, lim: number): string {
  return `${FEED_CACHE_PREFIX}:${angle}:${win}:${lim}`;
}

function readFeedCache(angle: string, win: string, lim: number): FeedCacheEntry | null {
  try {
    const key = feedCacheKey(angle, win, lim);
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FeedCacheEntry;
    if (Date.now() - parsed.cachedAt > FEED_CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeFeedCache(angle: string, win: string, lim: number, videos: DiscoverVideo[], hasMore: boolean): void {
  try {
    const entry: FeedCacheEntry = { videos, hasMore, cachedAt: Date.now() };
    localStorage.setItem(feedCacheKey(angle, win, lim), JSON.stringify(entry));
  } catch {
    // localStorage full or unavailable — silently ignore
  }
}

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

type DateInfo = { date: string; windows: string[]; videoCount: number };

function todayUtcStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDateLabel(dateStr: string): string {
  const today = todayUtcStr();
  if (dateStr === today) return "Today";
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().slice(0, 10);
  const d = new Date(dateStr + "T00:00:00Z");
  const monthDay = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  if (dateStr === yStr) return `Yesterday · ${monthDay}`;
  const sameYear = dateStr.slice(0, 4) === today.slice(0, 4);
  return sameYear ? monthDay : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

type AngleFilter  = "all" | AIAngle;
type WindowFilter = "7d" | "30d";
type MinOutlier   = 0 | 2 | 3 | 5;
type FormatFilter = "all" | "short" | "longform";
type SortDir      = "asc" | "desc";
type ScriptState  = "idle" | "loading" | "done" | "error";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

// ---------------------------------------------------------------------------
// UI atoms
// ---------------------------------------------------------------------------

function Pill<T extends string | number>({
  value, active, onClick, children,
}: {
  value: T; active: boolean; onClick: (v: T) => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(value)}
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-all ${
        active
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:text-foreground hover:bg-accent"
      }`}
    >
      {children}
    </button>
  );
}

function AngleBadge({ angle }: { angle: string }) {
  const cfg: Record<string, { bg: string; text: string }> = {
    news:      { bg: "bg-blue-500/10 ring-1 ring-inset ring-blue-500/20",       text: "text-blue-300" },
    money:     { bg: "bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/20", text: "text-emerald-300" },
    tutorials: { bg: "bg-amber-500/10 ring-1 ring-inset ring-amber-500/20",     text: "text-amber-300" },
    culture:   { bg: "bg-violet-500/10 ring-1 ring-inset ring-violet-500/20",   text: "text-violet-300" },
  };
  const { bg, text } = cfg[angle] ?? { bg: "bg-muted ring-1 ring-inset ring-border", text: "text-muted-foreground" };
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.05em] font-semibold ${bg} ${text}`}>
      {ANGLE_ICONS[angle as AIAngle]} {ANGLE_LABELS[angle as AIAngle] ?? angle}
    </span>
  );
}

function OutlierChip({ score, label }: { score: number; label: string }) {
  const upper = label.toUpperCase();
  const tier =
    upper.includes("MASSIVE") ? "massive" :
    upper.includes("STRONG")  ? "strong"  :
    upper.includes("OUTLIER") ? "outlier" : "normal";

  const tierStyle = {
    massive: { text: "text-emerald-300", badge: "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25" },
    strong:  { text: "text-blue-300",    badge: "bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-500/25" },
    outlier: { text: "text-amber-300",   badge: "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/25" },
    normal:  { text: "text-muted-foreground", badge: "bg-muted text-muted-foreground" },
  }[tier];

  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <span className={`font-mono text-[13px] font-semibold tabular-nums tracking-tight ${tierStyle.text}`}>
        {(Math.round(score * 10) / 10).toFixed(1)}x
      </span>
      {tier !== "normal" && (
        <span className={`rounded px-1 py-px font-mono text-[9px] font-semibold uppercase tracking-[0.08em] ${tierStyle.badge}`}>
          {tier}
        </span>
      )}
    </div>
  );
}

function SubsCell({ subs, channel }: { subs: number; channel: string }) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[13px] font-semibold text-foreground tabular-nums tracking-tight">{formatCompact(subs)}</p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">{channel}</p>
    </div>
  );
}

function ViewsCell({ views }: { views: number }) {
  return (
    <p className="font-mono text-[13px] font-semibold text-foreground tabular-nums tracking-tight text-right">{formatCompact(views)}</p>
  );
}

function SaveButton({ state, onClick }: { state: string; onClick: () => void }) {
  if (state === "saved")
    return (
      <button type="button" disabled className="w-8 h-8 rounded-md flex items-center justify-center bg-emerald-500/20 text-emerald-300 ring-1 ring-inset ring-emerald-500/30 cursor-default">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586 4.707 9.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z" />
        </svg>
      </button>
    );
  if (state === "saving")
    return (
      <button type="button" disabled className="w-8 h-8 rounded-md flex items-center justify-center bg-muted text-muted-foreground cursor-wait">
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      </button>
    );
  if (state === "error")
    return (
      <button type="button" onClick={onClick} className="w-8 h-8 rounded-md flex items-center justify-center bg-red-500/10 text-red-300 ring-1 ring-inset ring-red-500/30 hover:bg-red-500/20 transition-colors">
        ↺
      </button>
    );
  return (
    <button type="button" onClick={onClick} title="Save to My Ideas"
      className="w-8 h-8 rounded-md flex items-center justify-center bg-muted text-muted-foreground ring-1 ring-inset ring-border hover:bg-cyan-500/15 hover:text-cyan-300 hover:ring-cyan-500/30 transition-all">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="w-24 h-14 rounded-lg bg-muted animate-pulse shrink-0" />
      <div className="flex-1 space-y-2.5">
        <div className="h-3.5 bg-muted rounded-md animate-pulse w-2/3" />
        <div className="h-3 bg-muted rounded-md animate-pulse w-1/4" />
      </div>
      <div className="w-12 h-4 bg-muted rounded animate-pulse hidden sm:block" />
      <div className="w-12 h-4 bg-muted rounded animate-pulse hidden sm:block" />
      <div className="w-8 h-8 rounded-lg bg-muted animate-pulse shrink-0" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Title highlight
// ---------------------------------------------------------------------------

function getSegments(text: string, tokens: string[]): Array<{ text: string; match: boolean }> {
  if (tokens.length === 0) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const ranges: [number, number][] = [];
  for (const token of tokens) {
    let pos = 0;
    while (true) {
      const idx = lower.indexOf(token, pos);
      if (idx === -1) break;
      ranges.push([idx, idx + token.length]);
      pos = idx + 1;
    }
  }
  if (ranges.length === 0) return [{ text, match: false }];
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [ranges[0]];
  for (let i = 1; i < ranges.length; i++) {
    const last = merged[merged.length - 1];
    if (ranges[i][0] <= last[1]) last[1] = Math.max(last[1], ranges[i][1]);
    else merged.push(ranges[i]);
  }
  const out: Array<{ text: string; match: boolean }> = [];
  let cur = 0;
  for (const [s, e] of merged) {
    if (cur < s) out.push({ text: text.slice(cur, s), match: false });
    out.push({ text: text.slice(s, e), match: true });
    cur = e;
  }
  if (cur < text.length) out.push({ text: text.slice(cur), match: false });
  return out;
}

function HighlightText({ text, tokens }: { text: string; tokens: string[] }) {
  const segments = getSegments(text, tokens);
  return (
    <>
      {segments.map((seg, i) =>
        seg.match ? (
          <mark key={i} className="bg-amber-300/25 text-amber-100 rounded-sm px-0.5 not-italic font-semibold">
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Script generation UI
// ---------------------------------------------------------------------------

function ScriptButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Generate script from this video"
      className="w-8 h-8 rounded-md flex items-center justify-center bg-muted text-muted-foreground ring-1 ring-inset ring-border hover:bg-violet-500/15 hover:text-violet-300 hover:ring-violet-500/30 transition-all"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.347.347a3.5 3.5 0 01-4.95 0l-.347-.347z" />
      </svg>
    </button>
  );
}

function ScriptLine({ line }: { line: string }) {
  const trimmed = line.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("## ")) {
    return <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mt-6 first:mt-0">{trimmed.slice(3)}</h3>;
  }

  const sectionMatch = trimmed.match(/^\*\*(.+?)\*\*\s*\*\((.+?)\)\*/);
  if (sectionMatch) {
    return (
      <div className="mt-5 flex items-baseline gap-2">
        <span className="font-mono text-violet-300 font-bold text-[11px] uppercase tracking-[0.12em]">{sectionMatch[1]}</span>
        <span className="text-muted-foreground text-[11px]">{sectionMatch[2]}</span>
      </div>
    );
  }

  if (trimmed.startsWith("🎬")) {
    return (
      <p className="text-muted-foreground text-xs italic mt-1 pl-3 border-l-2 border-border">
        {trimmed}
      </p>
    );
  }

  return <p className="text-foreground/90 text-sm leading-relaxed mt-1">{trimmed}</p>;
}

// Parses "- Some opinion text. [refs: 3, 7, 12]" → { text, refs: [3,7,12] }
function parseBullet(line: string): { text: string; refs: number[] } {
  const refsMatch = line.match(/\[refs:\s*([^\]]+)\]\s*$/i);
  let refs: number[] = [];
  let text = line;
  if (refsMatch) {
    refs = refsMatch[1]
      .split(/[,\s]+/)
      .map(s => parseInt(s, 10))
      .filter(n => !isNaN(n) && n > 0);
    text = line.replace(/\[refs:[^\]]*\]\s*$/i, "").trim();
  }
  text = text.replace(/^[-•]\s+/, "").trim();
  return { text, refs };
}

function CitedBullet({ line, comments }: { line: string; comments: CommentInfo[] }) {
  const [expanded, setExpanded] = useState(false);
  const { text, refs } = parseBullet(line);
  const sources = refs.map(n => comments[n - 1]).filter((c): c is CommentInfo => Boolean(c));

  return (
    <div className="mt-2.5">
      <div className="flex gap-2.5">
        <span className="text-violet-300/70 shrink-0 mt-1">•</span>
        <div className="flex-1 min-w-0">
          <p className="text-foreground/85 text-sm leading-relaxed">{text}</p>
          {sources.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(e => !e)}
              className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-violet-300/90 hover:text-violet-200 transition-colors uppercase tracking-[0.1em]"
            >
              {sources.length} source{sources.length !== 1 ? "s" : ""}
              <span className="text-[9px]">{expanded ? "▴" : "▾"}</span>
            </button>
          )}
          {expanded && sources.length > 0 && (
            <div className="mt-2 space-y-2.5 pl-3 border-l-2 border-violet-500/30">
              {sources.map((c, i) => (
                <div key={i} className="text-xs">
                  <p className="text-foreground/75 leading-relaxed">&ldquo;{c.text}&rdquo;</p>
                  <p className="text-muted-foreground mt-0.5 text-[10px]">{c.likes} like{c.likes !== 1 ? "s" : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function GenerationProgress() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setElapsed((Date.now() - start) / 1000), 100);
    return () => clearInterval(t);
  }, []);

  // Approximate stage timing — transcript ~2s, comments ~1.5s, Gemini ~5-8s
  const stages = [
    { label: "Reading the video transcript",     startAt: 0,   typicalEnd: 2   },
    { label: "Reading what people are saying",   startAt: 2,   typicalEnd: 3.5 },
    { label: "Translating into Vignesh's voice", startAt: 3.5, typicalEnd: 7   },
    { label: "Writing the 60-second script",     startAt: 7,   typicalEnd: 999 },
  ];

  const activeIdx = stages.findIndex(s => elapsed >= s.startAt && elapsed < s.typicalEnd);
  const currentIdx = activeIdx === -1 ? stages.length - 1 : activeIdx;

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2 mb-5">
        <svg className="w-4 h-4 animate-spin text-violet-300" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
        </svg>
        <span className="text-sm font-semibold text-foreground">Generating your script</span>
        <span className="text-[11px] text-muted-foreground ml-auto tabular-nums">{elapsed.toFixed(1)}s</span>
      </div>

      <div className="space-y-2.5">
        {stages.map((stage, i) => {
          const isDone   = i < currentIdx;
          const isActive = i === currentIdx;

          return (
            <div key={i} className="flex items-center gap-3">
              <div className="w-5 h-5 flex items-center justify-center shrink-0">
                {isDone ? (
                  <svg className="w-4 h-4 text-emerald-300" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586 4.707 9.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z" />
                  </svg>
                ) : isActive ? (
                  <span className="w-2 h-2 rounded-full bg-violet-300 animate-pulse" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-border" />
                )}
              </div>
              <span className={`text-sm ${
                isActive ? "text-foreground font-medium" :
                isDone   ? "text-muted-foreground line-through decoration-border" :
                           "text-muted-foreground"
              }`}>
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-muted-foreground mt-6">
        Usually takes 5-10 seconds. Sit tight.
      </p>
    </div>
  );
}

function ScriptPanel({
  video,
  state,
  script,
  transcriptAvailable,
  commentCount,
  comments,
  error,
  onClose,
  onRegenerate,
}: {
  video: DiscoverVideo;
  state: ScriptState;
  script: string;
  transcriptAvailable: boolean;
  commentCount: number;
  comments: CommentInfo[];
  error: string | null;
  onClose: () => void;
  onRegenerate: () => void;
}) {
  function copyToClipboard() {
    navigator.clipboard.writeText(script).catch(() => {});
  }

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative ml-auto w-full max-w-[600px] bg-background border-l border-border flex flex-col h-full shadow-2xl">

        {/* Header */}
        <div className="flex items-start gap-3 p-5 border-b border-border shrink-0">
          {video.thumbnail && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={video.thumbnail} alt="" className="w-20 h-12 rounded-lg object-cover shrink-0 bg-muted" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug">{video.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{video.channel}</p>
            {state === "done" && (
              <div className="flex items-center gap-2 mt-1.5 font-mono text-[10px] uppercase tracking-wide">
                <span className={transcriptAvailable ? "text-emerald-300/90" : "text-amber-300/80"}>
                  {transcriptAvailable ? "✓ Transcript" : "⚠ No transcript"}
                </span>
                <span className="text-muted-foreground/60">·</span>
                <span className={commentCount > 0 ? "text-emerald-300/90" : "text-muted-foreground"}>
                  {commentCount > 0 ? `✓ ${commentCount} comments` : "⚠ No comments"}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors text-lg leading-none"
          >
            ×
          </button>
        </div>

        {/* Label */}
        <div className="px-5 pt-4 pb-2 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">AI Script Generator</span>
            <span className="text-[10px] text-muted-foreground/60">·</span>
            <span className="font-mono text-[10px] text-muted-foreground tracking-wide">Shorts · 60s</span>
          </div>
          {state === "done" && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyToClipboard}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-cyan-300 transition-colors font-semibold"
              >
                Copy
              </button>
              <span className="text-muted-foreground/60">·</span>
              <button
                type="button"
                onClick={onRegenerate}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-violet-300 transition-colors font-semibold"
              >
                Regenerate
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto px-5 pb-8">
          {state === "loading" && <GenerationProgress />}

          {state === "error" && (
            <div className="mt-4 rounded-md bg-red-500/10 border border-red-500/30 px-4 py-3">
              <p className="text-sm text-red-300">{error}</p>
              <button
                type="button"
                onClick={onRegenerate}
                className="mt-2 text-xs text-red-300/80 hover:text-red-200 transition-colors"
              >
                Try again →
              </button>
            </div>
          )}

          {state === "done" && script && (
            <div className="mt-2">
              {script.split("\n").map((line, i) => {
                const trimmed = line.trim();
                if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
                  return <CitedBullet key={i} line={trimmed} comments={comments} />;
                }
                return <ScriptLine key={i} line={line} />;
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function DiscoverPage() {
  const [angle,      setAngle]      = useState<AngleFilter>("all");
  const [window,     setWindow]     = useState<WindowFilter>("7d");
  const [minOutlier, setMinOutlier] = useState<MinOutlier>(0);
  const [format,     setFormat]     = useState<FormatFilter>("all");
  const [sortDir,    setSortDir]    = useState<SortDir>("desc");
  const [search,     setSearch]     = useState("");

  const [videos,      setVideos]      = useState<DiscoverVideo[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [limit,       setLimit]       = useState(50);
  const [hasMore,     setHasMore]     = useState(false);
  const [cachedAt,    setCachedAt]    = useState<number | null>(null);
  const [refreshing,  setRefreshing]  = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_nowTick,    setNowTick]     = useState(0); // forces "X mins ago" to refresh

  // Timeline / snapshot history
  const [selectedDate,   setSelectedDate]   = useState<string | null>(null); // null = today, live
  const [availableDates, setAvailableDates] = useState<DateInfo[]>([]);
  const isSnapshotMode = selectedDate !== null;

  const [scriptVideo,            setScriptVideo]            = useState<DiscoverVideo | null>(null);
  const [scriptState,            setScriptState]            = useState<ScriptState>("idle");
  const [scriptContent,          setScriptContent]          = useState("");
  const [scriptError,            setScriptError]            = useState<string | null>(null);
  const [scriptTranscriptAvail,  setScriptTranscriptAvail]  = useState(false);
  const [scriptCommentCount,     setScriptCommentCount]     = useState(0);
  const [scriptComments,         setScriptComments]         = useState<CommentInfo[]>([]);

  const { getState, save } = useSaveIdea();

  const fetchFeed = useCallback(async (a: AngleFilter, w: WindowFilter, lim: number) => {
    setError(null);
    try {
      const res = await fetch("/api/discover/feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ angle: a, window: w, limit: lim }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const vids = data.videos ?? [];
      const more = vids.length >= lim;
      setVideos(vids);
      setHasMore(more);
      setCachedAt(Date.now());
      writeFeedCache(a, w, lim, vids, more);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  }, []);

  // Live mode: fetch from YouTube via /api/discover/feed
  useEffect(() => {
    if (isSnapshotMode) return;
    setLimit(50);

    // Try cache first — saves ~820 YouTube API quota units per hit
    const cached = readFeedCache(angle, window, 50);
    if (cached) {
      setVideos(cached.videos);
      // Recompute hasMore from length — don't trust a potentially stale cached flag
      setHasMore(cached.videos.length >= 50);
      setCachedAt(cached.cachedAt);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchFeed(angle, window, 50).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angle, window, isSnapshotMode]);

  // Snapshot mode: fetch from Supabase via /api/timeline
  useEffect(() => {
    if (!selectedDate) return;
    setLoading(true);
    setError(null);
    setCachedAt(null);
    setHasMore(false);
    fetch(`/api/timeline?date=${selectedDate}&window=${window}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error);
        setVideos(d.videos ?? []);
      })
      .catch(err => setError(err instanceof Error ? err.message : "Unknown error"))
      .finally(() => setLoading(false));
  }, [selectedDate, window]);

  // Load available snapshot dates once on mount
  useEffect(() => {
    fetch("/api/timeline/dates")
      .then(r => r.json())
      .then(d => setAvailableDates(d.dates ?? []))
      .catch(() => {});
  }, []);

  async function handleLoadMore() {
    const newLimit = limit + 50;
    setLimit(newLimit);

    // Cache hit for bigger limit? Use it.
    const cached = readFeedCache(angle, window, newLimit);
    if (cached) {
      setVideos(cached.videos);
      setHasMore(cached.videos.length >= newLimit);
      setCachedAt(cached.cachedAt);
      return;
    }

    setLoadingMore(true);
    await fetchFeed(angle, window, newLimit);
    setLoadingMore(false);
  }

  async function handleRefresh() {
    setRefreshing(true);
    await fetchFeed(angle, window, limit);
    setRefreshing(false);
  }

  // Tick "Xm ago" text every minute so it stays accurate without a full refetch
  useEffect(() => {
    if (cachedAt === null) return;
    const t = setInterval(() => setNowTick(n => n + 1), 60_000);
    return () => clearInterval(t);
  }, [cachedAt]);

  async function generateScript(video: DiscoverVideo) {
    setScriptState("loading");
    setScriptContent("");
    setScriptError(null);
    setScriptTranscriptAvail(false);
    setScriptCommentCount(0);
    setScriptComments([]);

    // Read user-customized prompt from localStorage (event handlers always run client-side)
    const customPrompt = localStorage.getItem(SCRIPT_PROMPT_STORAGE_KEY);

    try {
      const res = await fetch("/api/script/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId: video.videoId,
          title: video.title,
          channel: video.channel,
          angle: video.angle,
          systemPrompt: customPrompt || undefined,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setScriptContent(data.script ?? "");
      setScriptTranscriptAvail(data.transcriptAvailable ?? false);
      setScriptCommentCount(data.commentCount ?? 0);
      setScriptComments(data.comments ?? []);
      setScriptState("done");
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : "Failed to generate script");
      setScriptState("error");
    }
  }

  function openScript(video: DiscoverVideo) {
    setScriptVideo(video);
    generateScript(video);
  }

  const searchTokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const processed = [...videos]
    // In snapshot mode the server returns the 'all' angle; filter client-side here
    .filter(v => !isSnapshotMode || angle === "all" || v.angle === angle)
    .filter(v => minOutlier === 0 || v.outlierScoreNum >= minOutlier)
    .filter(v => format === "all" || v.format === format)
    .filter(v => {
      if (searchTokens.length === 0) return true;
      const title = v.title.toLowerCase();
      return searchTokens.every(token => title.includes(token));
    })
    .sort((a, b) =>
      sortDir === "desc" ? b.outlierScoreNum - a.outlierScoreNum : a.outlierScoreNum - b.outlierScoreNum
    );

  return (
    <div className="flex flex-col h-full">

      {/* Header */}
      <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">01 · Feed</span>
            <span className="h-px flex-1 bg-border max-w-[80px]" />
          </div>
          <h1 className="font-display text-[28px] font-medium text-foreground tracking-tight leading-none">Discover</h1>
          <p className="text-[13px] text-muted-foreground mt-2">
            {isSnapshotMode
              ? `Trending on ${formatDateLabel(selectedDate!).replace(/^Yesterday · /, "")} — viewing snapshot`
              : "What's blowing up in AI on YouTube right now"}
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {/* Date picker */}
          <div className="relative inline-flex items-center">
            <svg className="absolute left-2.5 w-[14px] h-[14px] text-muted-foreground pointer-events-none" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <select
              value={selectedDate ?? ""}
              onChange={e => setSelectedDate(e.target.value || null)}
              className="appearance-none rounded-md border border-border bg-card pl-8 pr-7 py-1.5 text-[12px] font-medium text-foreground hover:bg-accent transition-colors focus:outline-none focus:ring-2 focus:ring-foreground/10 cursor-pointer"
            >
              <option value="">Today (live)</option>
              {availableDates.filter(d => d.date !== todayUtcStr()).map(d => (
                <option key={d.date} value={d.date}>{formatDateLabel(d.date)}</option>
              ))}
            </select>
            <svg className="absolute right-2 w-3 h-3 text-muted-foreground pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {!isSnapshotMode && (cachedAt !== null || refreshing) && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              title={cachedAt ? `Cached ${new Date(cachedAt).toLocaleTimeString()} · click to refetch from YouTube (~820 API quota units)` : "Refresh feed"}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium border border-border bg-card hover:bg-accent text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span className="tabular-nums">
                {refreshing ? "Refreshing…" : cachedAt ? `Cached ${relativeTime(cachedAt)}` : "Refresh"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Filter strip — sticky */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border px-6 py-2.5 flex flex-wrap gap-x-4 gap-y-2 items-center">

        <div className="flex items-center gap-0.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground mr-2">Angle</span>
          <Pill value={"all" as AngleFilter} active={angle === "all"} onClick={a => { setAngle(a); setMinOutlier(0); }}>All</Pill>
          {ANGLES.map(a => (
            <Pill key={a} value={a} active={angle === a} onClick={v => { setAngle(v); setMinOutlier(0); }}>
              {ANGLE_ICONS[a]} {ANGLE_LABELS[a]}
            </Pill>
          ))}
        </div>

        <div className="w-px h-3.5 bg-border hidden sm:block" />

        <div className="flex items-center gap-0.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground mr-2">Format</span>
          <Pill value={"all" as FormatFilter}      active={format === "all"}      onClick={setFormat}>All</Pill>
          <Pill value={"short" as FormatFilter}    active={format === "short"}    onClick={setFormat}>Shorts</Pill>
          <Pill value={"longform" as FormatFilter} active={format === "longform"} onClick={setFormat}>Long-form</Pill>
        </div>

        <div className="w-px h-3.5 bg-border hidden sm:block" />

        <div className="flex items-center gap-0.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground mr-2">Window</span>
          <Pill value={"7d" as WindowFilter}  active={window === "7d"}  onClick={setWindow}>7 days</Pill>
          <Pill value={"30d" as WindowFilter} active={window === "30d"} onClick={setWindow}>30 days</Pill>
        </div>

        <div className="w-px h-3.5 bg-border hidden sm:block" />

        <div className="flex items-center gap-0.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground mr-2">Min Outlier</span>
          <Pill value={0 as MinOutlier} active={minOutlier === 0} onClick={setMinOutlier}>All</Pill>
          <Pill value={2 as MinOutlier} active={minOutlier === 2} onClick={setMinOutlier}>2x+</Pill>
          <Pill value={3 as MinOutlier} active={minOutlier === 3} onClick={setMinOutlier}>3x+</Pill>
          <Pill value={5 as MinOutlier} active={minOutlier === 5} onClick={setMinOutlier}>5x+</Pill>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-6 py-3 border-b border-border">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-muted-foreground pointer-events-none" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            type="text"
            placeholder="Filter by title — e.g. AGI, GPT-5, prompt engineering"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-card border border-border rounded-md pl-9 pr-9 py-1.5 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground/10 focus:border-foreground/40 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors text-base leading-none"
            >
              ×
            </button>
          )}
        </div>
        {search && searchTokens.length > 0 && (
          <p className="text-[12px] text-muted-foreground mt-2 pl-1">
            {processed.length} result{processed.length !== 1 ? "s" : ""} for{" "}
            {searchTokens.map((t, i) => (
              <span key={i} className="text-foreground font-medium">&ldquo;{t}&rdquo;{i < searchTokens.length - 1 ? " + " : ""}</span>
            ))}
          </p>
        )}
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-auto">

        {loading && (
          <div className="divide-y divide-border mt-2">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        )}

        {!loading && error && (
          <div className="m-6 rounded-md bg-red-500/10 border border-red-500/30 px-4 py-3 text-[13px] text-red-300">
            <strong className="font-semibold">Error:</strong> {error}
          </div>
        )}

        {!loading && !error && processed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center px-6">
            <p className="text-foreground text-[14px] font-medium">
              {isSnapshotMode && videos.length === 0 ? "No snapshot for this date" : "No videos match"}
            </p>
            <p className="text-muted-foreground text-[13px] mt-1">
              {isSnapshotMode && videos.length === 0
                ? "Try a different date or switch to live."
                : "Try widening the filters or switching to 30 days."}
            </p>
          </div>
        )}

        {!loading && processed.length > 0 && (
          <>
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-[96px_1fr_110px_90px_100px_120px_88px] gap-4 items-center px-5 pt-3 pb-2 border-b border-border/60">
              <span />
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Video</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Subscribers</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground text-right">Views</span>
              <button
                type="button"
                onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}
                className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-foreground hover:text-foreground/70 transition-colors"
              >
                Outlier <span className="text-muted-foreground">{sortDir === "desc" ? "↓" : "↑"}</span>
              </button>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Angle</span>
              <span />
            </div>

            {/* Rows */}
            <div className="divide-y divide-border/60 pb-6">
              {processed.map(video => {
                const state = getState(video.videoId);
                return (
                  <div
                    key={video.videoId}
                    className="group grid grid-cols-[96px_1fr_88px] sm:grid-cols-[96px_1fr_110px_90px_100px_120px_88px] gap-4 items-center px-5 py-3 hover:bg-accent/40 transition-colors"
                  >
                    {/* Thumbnail */}
                    <a href={video.url} target="_blank" rel="noopener noreferrer" className="shrink-0 block">
                      {video.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={video.thumbnail}
                          alt=""
                          className="w-24 h-14 object-cover rounded-md bg-muted group-hover:brightness-105 transition-all"
                        />
                      ) : (
                        <div className="w-24 h-14 rounded-md bg-muted flex items-center justify-center text-muted-foreground">▶</div>
                      )}
                    </a>

                    {/* Title + mobile meta */}
                    <div className="min-w-0">
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13.5px] font-medium text-foreground hover:underline underline-offset-2 decoration-foreground/30 transition-colors line-clamp-2 leading-[1.4] tracking-[-0.005em]"
                      >
                        <HighlightText text={video.title} tokens={searchTokens} />
                      </a>
                      {/* Mobile: compact meta row */}
                      <div className="sm:hidden flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="font-mono text-xs font-semibold text-foreground tabular-nums">{formatCompact(video.subscriberCount)} subs</span>
                        <span className="text-muted-foreground">·</span>
                        <span className="font-mono text-xs font-semibold text-foreground tabular-nums">{formatCompact(video.viewCount)} views</span>
                        <OutlierChip score={video.outlierScoreNum} label={video.outlierScore} />
                        <AngleBadge angle={video.angle} />
                      </div>
                    </div>

                    {/* Subscribers — desktop */}
                    <div className="hidden sm:block">
                      <SubsCell subs={video.subscriberCount} channel={video.channel} />
                    </div>

                    {/* Views — desktop */}
                    <div className="hidden sm:block">
                      <ViewsCell views={video.viewCount} />
                    </div>

                    {/* Outlier — desktop */}
                    <div className="hidden sm:block">
                      <OutlierChip score={video.outlierScoreNum} label={video.outlierScore} />
                    </div>

                    {/* Angle — desktop */}
                    <div className="hidden sm:flex items-center">
                      <AngleBadge angle={video.angle} />
                    </div>

                    {/* Actions: Save + Script */}
                    <div className="flex items-center gap-1">
                      <SaveButton
                        state={state}
                        onClick={() => save({
                          videoId: video.videoId,
                          title: video.title,
                          channel: video.channel,
                          url: video.url,
                          viewCount: video.viewCount,
                          subscriberCount: video.subscriberCount,
                          outlierScoreNum: video.outlierScoreNum,
                          angle: video.angle,
                        })}
                      />
                      <ScriptButton onClick={() => openScript(video)} />
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div className="px-5 py-6 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="rounded-md border border-border bg-card text-[13px] text-foreground hover:bg-accent transition-all px-4 py-1.5 font-medium disabled:opacity-40"
                >
                  {loadingMore ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Script generation panel */}
      {scriptVideo && (
        <ScriptPanel
          video={scriptVideo}
          state={scriptState}
          script={scriptContent}
          transcriptAvailable={scriptTranscriptAvail}
          commentCount={scriptCommentCount}
          comments={scriptComments}
          error={scriptError}
          onClose={() => setScriptVideo(null)}
          onRegenerate={() => generateScript(scriptVideo)}
        />
      )}
    </div>
  );
}
