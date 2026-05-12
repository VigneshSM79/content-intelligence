"use client";

import { useState, useEffect, useCallback } from "react";
import { ANGLES, ANGLE_LABELS, ANGLE_ICONS, type AIAngle } from "@/lib/ai-keywords";
import { useSaveIdea } from "@/lib/use-save-idea";
import type { DiscoverVideo } from "@/lib/services/youtube";

type AngleFilter  = "all" | AIAngle;
type WindowFilter = "7d" | "30d";
type MinOutlier   = 0 | 2 | 3 | 5;
type FormatFilter = "all" | "short" | "longform";
type SortDir      = "asc" | "desc";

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
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
        active
          ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40"
          : "text-gray-500 hover:text-gray-300 hover:bg-white/[0.06]"
      }`}
    >
      {children}
    </button>
  );
}

function AngleBadge({ angle }: { angle: string }) {
  const cfg: Record<string, { bg: string; text: string }> = {
    news:      { bg: "bg-blue-500/15",    text: "text-blue-400" },
    money:     { bg: "bg-emerald-500/15", text: "text-emerald-400" },
    tutorials: { bg: "bg-amber-500/15",   text: "text-amber-400" },
    culture:   { bg: "bg-violet-500/15",  text: "text-violet-400" },
  };
  const { bg, text } = cfg[angle] ?? { bg: "bg-white/[0.06]", text: "text-gray-400" };
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${bg} ${text}`}>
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
    massive: { ring: "ring-emerald-500/40", text: "text-emerald-300", badge: "bg-emerald-500/15 text-emerald-400" },
    strong:  { ring: "ring-blue-500/40",    text: "text-blue-300",    badge: "bg-blue-500/15 text-blue-400" },
    outlier: { ring: "ring-amber-500/40",   text: "text-amber-300",   badge: "bg-amber-500/15 text-amber-400" },
    normal:  { ring: "ring-white/[0.08]",   text: "text-gray-400",    badge: "bg-white/[0.06] text-gray-500" },
  }[tier];

  return (
    <div className={`inline-flex flex-col items-start gap-0.5`}>
      <span className={`text-sm font-bold tabular-nums ${tierStyle.text}`}>
        {(Math.round(score * 10) / 10).toFixed(1)}x
      </span>
      {tier !== "normal" && (
        <span className={`rounded-md px-1.5 py-px text-[9px] font-bold uppercase tracking-wider ${tierStyle.badge}`}>
          {tier}
        </span>
      )}
    </div>
  );
}

function SubsCell({ subs, channel }: { subs: number; channel: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm font-bold text-white tabular-nums">{formatCompact(subs)}</p>
      <p className="text-[11px] text-gray-500 truncate mt-0.5">{channel}</p>
    </div>
  );
}

function ViewsCell({ views }: { views: number }) {
  return (
    <p className="text-sm font-bold text-white tabular-nums text-right">{formatCompact(views)}</p>
  );
}

function SaveButton({ state, onClick }: { state: string; onClick: () => void }) {
  if (state === "saved")
    return (
      <button type="button" disabled className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-500/20 text-emerald-400 cursor-default">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586 4.707 9.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z" />
        </svg>
      </button>
    );
  if (state === "saving")
    return (
      <button type="button" disabled className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.04] text-gray-600 cursor-wait">
        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      </button>
    );
  if (state === "error")
    return (
      <button type="button" onClick={onClick} className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
        ↺
      </button>
    );
  return (
    <button type="button" onClick={onClick} title="Save to My Ideas"
      className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.04] text-gray-500 hover:bg-cyan-500/20 hover:text-cyan-400 transition-all">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <div className="w-24 h-14 rounded-lg bg-white/[0.04] animate-pulse shrink-0" />
      <div className="flex-1 space-y-2.5">
        <div className="h-3.5 bg-white/[0.04] rounded-md animate-pulse w-2/3" />
        <div className="h-3 bg-white/[0.04] rounded-md animate-pulse w-1/4" />
      </div>
      <div className="w-12 h-4 bg-white/[0.04] rounded animate-pulse hidden sm:block" />
      <div className="w-12 h-4 bg-white/[0.04] rounded animate-pulse hidden sm:block" />
      <div className="w-8 h-8 rounded-lg bg-white/[0.04] animate-pulse shrink-0" />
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
          <mark key={i} className="bg-cyan-500/25 text-cyan-200 rounded-sm not-italic font-semibold" style={{ backgroundColor: undefined }}>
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
      setVideos(data.videos ?? []);
      setHasMore((data.videos ?? []).length >= lim);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setLimit(50);
    fetchFeed(angle, window, 50).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angle, window]);

  async function handleLoadMore() {
    const newLimit = limit + 50;
    setLimit(newLimit);
    setLoadingMore(true);
    await fetchFeed(angle, window, newLimit);
    setLoadingMore(false);
  }

  const searchTokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const processed = [...videos]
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
      <div className="px-6 pt-6 pb-5">
        <h1 className="text-2xl font-bold text-white tracking-tight">Discover</h1>
        <p className="text-sm text-gray-500 mt-1">What&apos;s blowing up in AI on YouTube right now</p>
      </div>

      {/* Filter strip — sticky */}
      <div className="sticky top-0 z-10 bg-gray-950/95 backdrop-blur border-b border-white/[0.06] px-6 py-3 flex flex-wrap gap-x-5 gap-y-2.5 items-center">

        <div className="flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-gray-600 font-bold mr-1">Angle</span>
          <Pill value={"all" as AngleFilter} active={angle === "all"} onClick={a => { setAngle(a); setMinOutlier(0); }}>All</Pill>
          {ANGLES.map(a => (
            <Pill key={a} value={a} active={angle === a} onClick={v => { setAngle(v); setMinOutlier(0); }}>
              {ANGLE_ICONS[a]} {ANGLE_LABELS[a]}
            </Pill>
          ))}
        </div>

        <div className="w-px h-4 bg-white/[0.08] hidden sm:block" />

        <div className="flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-gray-600 font-bold mr-1">Format</span>
          <Pill value={"all" as FormatFilter}      active={format === "all"}      onClick={setFormat}>All</Pill>
          <Pill value={"short" as FormatFilter}    active={format === "short"}    onClick={setFormat}>Shorts</Pill>
          <Pill value={"longform" as FormatFilter} active={format === "longform"} onClick={setFormat}>Long-form</Pill>
        </div>

        <div className="w-px h-4 bg-white/[0.08] hidden sm:block" />

        <div className="flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-gray-600 font-bold mr-1">Window</span>
          <Pill value={"7d" as WindowFilter}  active={window === "7d"}  onClick={setWindow}>7 days</Pill>
          <Pill value={"30d" as WindowFilter} active={window === "30d"} onClick={setWindow}>30 days</Pill>
        </div>

        <div className="w-px h-4 bg-white/[0.08] hidden sm:block" />

        <div className="flex items-center gap-1">
          <span className="text-[10px] uppercase tracking-widest text-gray-600 font-bold mr-1">Min Outlier</span>
          <Pill value={0 as MinOutlier} active={minOutlier === 0} onClick={setMinOutlier}>All</Pill>
          <Pill value={2 as MinOutlier} active={minOutlier === 2} onClick={setMinOutlier}>2x+</Pill>
          <Pill value={3 as MinOutlier} active={minOutlier === 3} onClick={setMinOutlier}>3x+</Pill>
          <Pill value={5 as MinOutlier} active={minOutlier === 5} onClick={setMinOutlier}>5x+</Pill>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-6 py-3 border-b border-white/[0.04]">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            type="text"
            placeholder="Filter by title — e.g. AGI, GPT-5, prompt engineering"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl pl-9 pr-9 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-300 transition-colors text-lg leading-none"
            >
              ×
            </button>
          )}
        </div>
        {search && searchTokens.length > 0 && (
          <p className="text-[11px] text-gray-600 mt-1.5 pl-1">
            {processed.length} result{processed.length !== 1 ? "s" : ""} for{" "}
            {searchTokens.map((t, i) => (
              <span key={i} className="text-cyan-500 font-medium">&ldquo;{t}&rdquo;{i < searchTokens.length - 1 ? " + " : ""}</span>
            ))}
          </p>
        )}
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-auto">

        {loading && (
          <div className="divide-y divide-white/[0.04] mt-2">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        )}

        {!loading && error && (
          <div className="m-6 rounded-2xl bg-red-500/10 border border-red-500/20 px-5 py-4 text-sm text-red-400">
            <strong className="font-semibold">Error:</strong> {error}
          </div>
        )}

        {!loading && !error && processed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center px-6">
            <p className="text-gray-400 text-base font-medium">No videos match</p>
            <p className="text-gray-600 text-sm mt-1">Try widening the filters or switching to 30 days.</p>
          </div>
        )}

        {!loading && processed.length > 0 && (
          <>
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-[96px_1fr_110px_90px_100px_120px_40px] gap-4 items-center px-5 pt-4 pb-2">
              <span />
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Video</span>
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Subscribers</span>
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest text-right">Views</span>
              <button
                type="button"
                onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-cyan-500 hover:text-cyan-300 transition-colors"
              >
                Outlier {sortDir === "desc" ? "↓" : "↑"}
              </button>
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest">Angle</span>
              <span />
            </div>

            {/* Rows */}
            <div className="divide-y divide-white/[0.04] pb-6">
              {processed.map(video => {
                const state = getState(video.videoId);
                return (
                  <div
                    key={video.videoId}
                    className="group grid grid-cols-[96px_1fr_40px] sm:grid-cols-[96px_1fr_110px_90px_100px_120px_40px] gap-4 items-center px-5 py-4 hover:bg-white/[0.025] transition-colors"
                  >
                    {/* Thumbnail */}
                    <a href={video.url} target="_blank" rel="noopener noreferrer" className="shrink-0 block">
                      {video.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={video.thumbnail}
                          alt=""
                          className="w-24 h-14 object-cover rounded-lg bg-white/[0.06] group-hover:brightness-110 transition-all"
                        />
                      ) : (
                        <div className="w-24 h-14 rounded-lg bg-white/[0.06] flex items-center justify-center text-gray-700">▶</div>
                      )}
                    </a>

                    {/* Title + mobile meta */}
                    <div className="min-w-0">
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] font-semibold text-gray-100 hover:text-white transition-colors line-clamp-2 leading-snug"
                      >
                        <HighlightText text={video.title} tokens={searchTokens} />
                      </a>
                      {/* Mobile: compact meta row */}
                      <div className="sm:hidden flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="text-xs font-bold text-white">{formatCompact(video.subscriberCount)} subs</span>
                        <span className="text-gray-700">·</span>
                        <span className="text-xs font-bold text-white">{formatCompact(video.viewCount)} views</span>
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

                    {/* Save */}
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
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div className="px-5 pb-8">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="w-full rounded-xl border border-white/[0.08] text-sm text-gray-500 hover:text-gray-300 hover:border-white/[0.15] transition-all py-3.5 font-medium disabled:opacity-40"
                >
                  {loadingMore ? "Loading…" : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
