"use client";

import { useState, useEffect, useCallback } from "react";
import { ANGLES, ANGLE_LABELS, ANGLE_ICONS, type AIAngle } from "@/lib/ai-keywords";
import { useSaveIdea } from "@/lib/use-save-idea";
import type { DiscoverVideo } from "@/lib/services/youtube";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type AngleFilter  = "all" | AIAngle;
type WindowFilter = "7d" | "30d";
type MinOutlier   = 0 | 2 | 3 | 5;
type FormatFilter = "all" | "short" | "longform";
type SortDir      = "asc" | "desc";

// ---------------------------------------------------------------------------
// Small UI helpers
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
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors border ${
        active
          ? "bg-cyan-600 text-white border-cyan-600"
          : "bg-white/[0.04] text-gray-400 border-white/[0.08] hover:text-white hover:bg-white/[0.08]"
      }`}
    >
      {children}
    </button>
  );
}

function AngleBadge({ angle }: { angle: string }) {
  const colors: Record<string, string> = {
    news:      "bg-blue-500/20 text-blue-300",
    money:     "bg-emerald-500/20 text-emerald-300",
    tutorials: "bg-amber-500/20 text-amber-300",
    culture:   "bg-purple-500/20 text-purple-300",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${colors[angle] ?? "bg-gray-500/20 text-gray-300"}`}>
      {ANGLE_ICONS[angle as AIAngle] ?? ""} {ANGLE_LABELS[angle as AIAngle] ?? angle}
    </span>
  );
}

function OutlierBadge({ score }: { score: string }) {
  const upper = score.toUpperCase();
  if (upper.includes("MASSIVE"))
    return <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-300">MASSIVE</span>;
  if (upper.includes("STRONG"))
    return <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-blue-500/20 text-blue-300">STRONG</span>;
  if (upper.includes("OUTLIER"))
    return <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-amber-500/20 text-amber-300">OUTLIER</span>;
  return null;
}

function SaveButton({ state, onClick }: { state: string; onClick: () => void }) {
  const base = "w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0";
  if (state === "saved")
    return (
      <button type="button" disabled className={`${base} bg-emerald-500 text-white cursor-default`}>
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586 4.707 9.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z" />
        </svg>
      </button>
    );
  if (state === "saving")
    return (
      <button type="button" disabled className={`${base} bg-white/[0.06] text-gray-400 cursor-wait`}>
        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      </button>
    );
  if (state === "error")
    return (
      <button type="button" onClick={onClick} className={`${base} bg-red-500/10 text-red-400 hover:bg-red-500/20`}>
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
    );
  return (
    <button type="button" onClick={onClick} title="Save idea" className={`${base} bg-white/[0.06] text-gray-400 hover:bg-cyan-500/20 hover:text-cyan-400`}>
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="w-20 h-12 rounded-md bg-white/[0.06] animate-pulse shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-white/[0.06] rounded animate-pulse w-3/4" />
        <div className="h-3 bg-white/[0.06] rounded animate-pulse w-1/3" />
      </div>
      <div className="w-16 h-3 bg-white/[0.06] rounded animate-pulse hidden sm:block" />
      <div className="w-8 h-8 rounded-lg bg-white/[0.06] animate-pulse shrink-0" />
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

  function handleAngle(a: AngleFilter) { setAngle(a); setMinOutlier(0); }

  function toggleSort() {
    setSortDir(d => d === "desc" ? "asc" : "desc");
  }

  // Client-side filters + sort — no re-fetch
  const processed = [...videos]
    .filter(v => minOutlier === 0 || v.outlierScoreNum >= minOutlier)
    .filter(v => format === "all" || v.format === format)
    .sort((a, b) => sortDir === "desc"
      ? b.outlierScoreNum - a.outlierScoreNum
      : a.outlierScoreNum - b.outlierScoreNum
    );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b border-white/[0.06]">
        <h1 className="text-xl font-semibold text-white">Discover</h1>
        <p className="text-sm text-gray-400 mt-0.5">What&apos;s blowing up in AI on YouTube right now</p>
      </div>

      {/* Filter strip */}
      <div className="px-6 py-3 border-b border-white/[0.06] flex flex-wrap gap-x-6 gap-y-2 items-center bg-gray-950 sticky top-0 z-10">
        {/* Angle */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold shrink-0">Angle</span>
          <Pill value={"all" as AngleFilter} active={angle === "all"} onClick={handleAngle}>All</Pill>
          {ANGLES.map(a => (
            <Pill key={a} value={a} active={angle === a} onClick={handleAngle}>
              {ANGLE_ICONS[a]} {ANGLE_LABELS[a]}
            </Pill>
          ))}
        </div>

        {/* Format */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold shrink-0">Format</span>
          <Pill value={"all" as FormatFilter}     active={format === "all"}     onClick={setFormat}>All</Pill>
          <Pill value={"short" as FormatFilter}   active={format === "short"}   onClick={setFormat}>Shorts</Pill>
          <Pill value={"longform" as FormatFilter} active={format === "longform"} onClick={setFormat}>Long-form</Pill>
        </div>

        {/* Time window */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold shrink-0">Window</span>
          <Pill value={"7d" as WindowFilter}  active={window === "7d"}  onClick={setWindow}>7 days</Pill>
          <Pill value={"30d" as WindowFilter} active={window === "30d"} onClick={setWindow}>30 days</Pill>
        </div>

        {/* Min outlier */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold shrink-0">Min Outlier</span>
          <Pill value={0 as MinOutlier} active={minOutlier === 0} onClick={setMinOutlier}>All</Pill>
          <Pill value={2 as MinOutlier} active={minOutlier === 2} onClick={setMinOutlier}>2x+</Pill>
          <Pill value={3 as MinOutlier} active={minOutlier === 3} onClick={setMinOutlier}>3x+</Pill>
          <Pill value={5 as MinOutlier} active={minOutlier === 5} onClick={setMinOutlier}>5x+</Pill>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {loading && (
          <div className="divide-y divide-white/[0.04]">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        )}

        {!loading && error && (
          <div className="m-6 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !error && processed.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center px-6">
            <p className="text-gray-500 text-sm">No videos match these filters.</p>
            <p className="text-gray-600 text-xs mt-1">Try widening the filters or switching to 30 days.</p>
          </div>
        )}

        {!loading && processed.length > 0 && (
          <>
            {/* Result count */}
            <div className="px-4 py-2 border-b border-white/[0.04] flex items-center justify-between">
              <span className="text-[11px] text-gray-600">{processed.length} videos</span>
            </div>

            {/* Column headers — desktop */}
            <div className="hidden sm:grid grid-cols-[80px_1fr_130px_80px_110px_auto_44px] gap-3 items-center px-4 py-2 border-b border-white/[0.04]">
              <span />
              <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Video</span>
              <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Channel</span>
              <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide text-right">Views</span>
              {/* Sortable Outlier header */}
              <button
                type="button"
                onClick={toggleSort}
                className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Outlier
                <span className="text-[10px]">{sortDir === "desc" ? "↓" : "↑"}</span>
              </button>
              <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wide">Angle</span>
              <span />
            </div>

            <div className="divide-y divide-white/[0.04]">
              {processed.map(video => {
                const state = getState(video.videoId);
                return (
                  <div
                    key={video.videoId}
                    className="grid grid-cols-[80px_1fr_44px] sm:grid-cols-[80px_1fr_130px_80px_110px_auto_44px] gap-3 items-center px-4 py-3 hover:bg-white/[0.02] transition-colors"
                  >
                    {/* Thumbnail */}
                    <a href={video.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      {video.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={video.thumbnail} alt="" className="w-20 h-12 object-cover rounded-md bg-white/[0.06]" />
                      ) : (
                        <div className="w-20 h-12 rounded-md bg-white/[0.06] flex items-center justify-center text-gray-600 text-xs">▶</div>
                      )}
                    </a>

                    {/* Title + mobile meta */}
                    <div className="min-w-0">
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-white hover:text-cyan-400 transition-colors line-clamp-2 leading-snug"
                      >
                        {video.title}
                      </a>
                      <div className="sm:hidden flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[11px] text-gray-500">{video.channel}</span>
                        <span className="text-[11px] text-gray-600">·</span>
                        <span className="text-[11px] text-gray-500">{video.views}</span>
                        <OutlierBadge score={video.outlierScore} />
                        <AngleBadge angle={video.angle} />
                      </div>
                    </div>

                    {/* Channel — desktop */}
                    <div className="hidden sm:block min-w-0">
                      <p className="text-xs font-medium text-gray-300 truncate">{video.channel}</p>
                      <p className="text-[11px] text-gray-600">{video.channelSubscribers} subs</p>
                    </div>

                    {/* Views — desktop */}
                    <p className="hidden sm:block text-xs font-medium text-gray-300 text-right tabular-nums">{video.views}</p>

                    {/* Outlier score — desktop (sortable column) */}
                    <div className="hidden sm:flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-gray-200 tabular-nums">
                        {Math.round(video.outlierScoreNum * 10) / 10}x
                      </span>
                      <OutlierBadge score={video.outlierScore} />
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
              <div className="px-4 py-4">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] text-sm text-gray-400 transition-colors py-3 font-medium disabled:opacity-50"
                >
                  {loadingMore ? "Loading more..." : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
