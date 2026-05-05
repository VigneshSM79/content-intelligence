"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AudienceForm {
  who_are_they: string;
  their_pain: string;
  keywords: string[]; // selected keywords list
  desired_action: string;
}

interface VideoResult {
  title: string;
  channel: string;
  channelSubscribers?: string;
  subscriberCount?: number;
  viewCount?: number;
  views: string;
  outlierScore?: string;
  url: string;
  thumbnail?: string;
}

interface AnalyzeSection {
  top10: VideoResult[]; // may contain up to maxResults videos
}

interface AnalyzeResult {
  shorts?: AnalyzeSection;
  longform?: AnalyzeSection;
  shortsNextPageToken?: string;
  longformNextPageToken?: string;
}

interface WatchChannel {
  channel: string;
  channelSubscribers?: string;
  channel_id?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function OutlierBadge({ score }: { score: string | undefined }) {
  if (!score) return null;
  const upper = score.toUpperCase();
  if (upper.includes("MASSIVE"))
    return (
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 text-emerald-700">
        MASSIVE
      </span>
    );
  if (upper.includes("STRONG"))
    return (
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-blue-100 text-blue-700">
        STRONG
      </span>
    );
  if (upper.includes("OUTLIER"))
    return (
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-700">
        OUTLIER
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-gray-100 text-gray-600">
      NORMAL
    </span>
  );
}

function SkeletonCards() {
  return (
    <div className="space-y-3 mt-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="h-20 rounded-xl bg-gray-100 animate-pulse"
          style={{ opacity: 1 - i * 0.2 }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Progress indicator
// ---------------------------------------------------------------------------

function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-3 mb-8">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 flex-1">
          <div
            className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 transition-colors ${
              i + 1 < step
                ? "bg-blue-600 text-white"
                : i + 1 === step
                ? "bg-blue-600 text-white ring-2 ring-blue-600/30"
                : "bg-gray-200 text-slate-500"
            }`}
          >
            {i + 1 < step ? "✓" : i + 1}
          </div>
          {i < total - 1 && (
            <div
              className={`h-px flex-1 transition-colors ${
                i + 1 < step ? "bg-blue-600" : "bg-gray-200"
              }`}
            />
          )}
        </div>
      ))}
      <span className="text-xs text-slate-500 ml-2 shrink-0">
        Step {step} of {total}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 1: Audience Profile
// ---------------------------------------------------------------------------

function Step1({
  form,
  onChange,
  onNext,
}: {
  form: AudienceForm;
  onChange: (f: AudienceForm) => void;
  onNext: () => void;
}) {
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [suggestedKeywords, setSuggestedKeywords] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");

  const canSuggest =
    form.who_are_they.trim().length > 0 && form.their_pain.trim().length > 0;

  const valid =
    form.who_are_they.trim() &&
    form.their_pain.trim() &&
    form.keywords.length > 0 &&
    form.desired_action.trim();

  async function handleSuggest() {
    setSuggestLoading(true);
    setSuggestError(null);
    try {
      const res = await fetch("/api/setup/suggest-keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          who_are_they: form.who_are_they,
          their_pain: form.their_pain,
        }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSuggestedKeywords(data.keywords ?? []);
    } catch (err) {
      setSuggestError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSuggestLoading(false);
    }
  }

  function toggleKeyword(kw: string) {
    const already = form.keywords.includes(kw);
    onChange({
      ...form,
      keywords: already
        ? form.keywords.filter((k) => k !== kw)
        : [...form.keywords, kw],
    });
  }

  function addCustomKeyword() {
    const trimmed = customInput.trim();
    if (!trimmed || form.keywords.includes(trimmed)) {
      setCustomInput("");
      return;
    }
    onChange({ ...form, keywords: [...form.keywords, trimmed] });
    setCustomInput("");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-1">Audience Profile</h2>
        <p className="text-sm text-slate-500">
          Tell us about the people you are creating content for.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Who are they?
          </label>
          <Input
            placeholder="e.g. Young adults aged 18-30 who spend too much time on their phones"
            value={form.who_are_they}
            onChange={(e) => onChange({ ...form, who_are_they: e.target.value })}
            className="h-11 bg-white border-gray-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500 focus-visible:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Their pain / biggest problem
          </label>
          <Input
            placeholder="e.g. They feel anxious without their phone and can't focus"
            value={form.their_pain}
            onChange={(e) => onChange({ ...form, their_pain: e.target.value })}
            className="h-11 bg-white border-gray-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500 focus-visible:border-blue-500"
          />
        </div>

        {/* Keywords section */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Keywords
            </label>
            <Button
              type="button"
              onClick={handleSuggest}
              disabled={!canSuggest || suggestLoading}
              className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white border-0 font-medium disabled:opacity-40"
            >
              {suggestLoading ? "Generating..." : "Suggest Keywords"}
            </Button>
          </div>

          {suggestError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600 mb-2">
              {suggestError}
            </div>
          )}

          {/* Suggested keyword chips */}
          {suggestedKeywords.length > 0 && (
            <div className="mb-3">
              <p className="text-xs text-slate-500 mb-2">
                Click to add / remove:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedKeywords.map((kw) => {
                  const selected = form.keywords.includes(kw);
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => toggleKeyword(kw)}
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors border ${
                        selected
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-gray-100 text-slate-600 border-transparent hover:bg-gray-200"
                      }`}
                    >
                      {selected ? "✓ " : ""}{kw}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom keyword input */}
          <div className="flex gap-2">
            <Input
              placeholder="Type a keyword and press Enter..."
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustomKeyword();
                }
              }}
              className="h-9 flex-1 bg-white border-gray-300 text-slate-900 placeholder:text-slate-400 text-sm focus-visible:ring-blue-500 focus-visible:border-blue-500"
            />
            <Button
              type="button"
              onClick={addCustomKeyword}
              disabled={!customInput.trim()}
              className="h-9 px-3 bg-white hover:bg-gray-50 text-slate-600 border border-gray-200 font-medium text-sm disabled:opacity-40"
            >
              +
            </Button>
          </div>

          {/* Selected keywords */}
          {form.keywords.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-slate-500 mb-2">Selected:</p>
              <div className="flex flex-wrap gap-2">
                {form.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium bg-blue-600 text-white"
                  >
                    {kw}
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...form,
                          keywords: form.keywords.filter((k) => k !== kw),
                        })
                      }
                      className="ml-0.5 text-blue-200 hover:text-white transition-colors leading-none"
                      aria-label={`Remove ${kw}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Desired action
          </label>
          <Input
            placeholder="e.g. Download my app, follow me for daily tips"
            value={form.desired_action}
            onChange={(e) => onChange({ ...form, desired_action: e.target.value })}
            className="h-11 bg-white border-gray-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500 focus-visible:border-blue-500"
          />
        </div>
      </div>

      <Button
        onClick={onNext}
        disabled={!valid}
        className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white border-0 font-medium disabled:opacity-40"
      >
        Next
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2: Browse Outlier Videos
// ---------------------------------------------------------------------------

function extractVideoId(url: string): string {
  const match = url.match(/[?&]v=([^&]+)/) ?? url.match(/youtu\.be\/([^?&]+)/);
  return match ? match[1] : url;
}

function getPublishedAfter(timeline: string): string {
  const d = new Date();
  if (timeline === "30d") d.setDate(d.getDate() - 30);
  else if (timeline === "3m") d.setMonth(d.getMonth() - 3);
  else if (timeline === "6m") d.setMonth(d.getMonth() - 6);
  else d.setFullYear(d.getFullYear() - 1);
  return d.toISOString();
}

function PillGroup<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors border ${
            value === opt.value
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-gray-100 text-slate-600 border-transparent hover:bg-gray-200"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function Step2({
  keyword,
  onNext,
}: {
  keyword: string;
  onNext: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreMsg, setLoadMoreMsg] = useState<string | null>(null);
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());
  const [savingUrls, setSavingUrls] = useState<Set<string>>(new Set());
  const [savedToast, setSavedToast] = useState<Set<string>>(new Set());
  const [errorUrls, setErrorUrls] = useState<Set<string>>(new Set());
  const [shortsNextPageToken, setShortsNextPageToken] = useState<string | undefined>();
  const [longformNextPageToken, setLongformNextPageToken] = useState<string | undefined>();

  // Filter state
  const [timeline, setTimeline] = useState<"30d" | "3m" | "6m" | "1y">("6m");
  const [creatorSize, setCreatorSize] = useState<"small" | "any">("small");
  const [minOutlier, setMinOutlier] = useState<0 | 2 | 3 | 5>(0);
  const [formatFilter, setFormatFilter] = useState<"all" | "shorts" | "longform">("all");

  // Sort state
  const [sortBy, setSortBy] = useState<"views" | "outlier" | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  function handleSort(col: "views" | "outlier") {
    if (sortBy === col) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
  }

  function buildFetchBody(tl: string, size: string, shortsToken?: string, longformToken?: string) {
    const minSubscribers = size === "small" ? 10_000 : undefined;
    const maxSubscribers = size === "small" ? 100_000 : undefined;
    return {
      keyword,
      maxResults: 50,
      publishedAfter: getPublishedAfter(tl),
      minSubscribers,
      maxSubscribers,
      ...(shortsToken ? { shortsPageToken: shortsToken } : {}),
      ...(longformToken ? { longformPageToken: longformToken } : {}),
    };
  }

  function fetchVideos(tl: string, size: string) {
    if (!keyword) return;
    setLoading(true);
    setError(null);
    setShortsNextPageToken(undefined);
    setLongformNextPageToken(undefined);

    fetch("/api/youtube/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildFetchBody(tl, size)),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
        return res.json() as Promise<AnalyzeResult>;
      })
      .then((data) => {
        const all: VideoResult[] = [
          ...(data.shorts?.top10 ?? []),
          ...(data.longform?.top10 ?? []),
        ];
        setVideos(all);
        setShortsNextPageToken(data.shortsNextPageToken);
        setLongformNextPageToken(data.longformNextPageToken);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unknown error"))
      .finally(() => setLoading(false));
  }

  function passesFilter(video: VideoResult): boolean {
    if (minOutlier > 0) {
      const scoreMatch = (video.outlierScore ?? "").match(/[\d.]+/);
      const scoreNum = scoreMatch ? parseFloat(scoreMatch[0]) : 0;
      if (scoreNum < minOutlier) return false;
    }
    if (formatFilter !== "all") {
      const isShort = video.url.includes("/shorts/");
      if (formatFilter === "shorts" && !isShort) return false;
      if (formatFilter === "longform" && isShort) return false;
    }
    return true;
  }

  async function handleLoadMore() {
    if (!keyword || loadingMore) return;
    if (!shortsNextPageToken && !longformNextPageToken) return;
    setLoadingMore(true);
    setLoadMoreMsg(null);

    let shortsToken = shortsNextPageToken;
    let longformToken = longformNextPageToken;
    const collected: VideoResult[] = [];
    const MAX_PAGES = 3;

    try {
      for (let page = 0; page < MAX_PAGES; page++) {
        if (!shortsToken && !longformToken) break;

        const res = await fetch("/api/youtube/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildFetchBody(timeline, creatorSize, shortsToken, longformToken)),
        });
        if (!res.ok) {
          const text = await res.text();
          setLoadMoreMsg(`Error ${res.status}: ${text}`);
          return;
        }
        const data = (await res.json()) as AnalyzeResult;
        const pageVideos: VideoResult[] = [
          ...(data.shorts?.top10 ?? []),
          ...(data.longform?.top10 ?? []),
        ];
        collected.push(...pageVideos);
        shortsToken = data.shortsNextPageToken;
        longformToken = data.longformNextPageToken;

        // Stop as soon as at least some pass the current filter
        if (pageVideos.some(passesFilter)) break;
      }

      setVideos((prev) => [...prev, ...collected]);
      setShortsNextPageToken(shortsToken);
      setLongformNextPageToken(longformToken);

      const visible = collected.filter(passesFilter).length;
      setLoadMoreMsg(
        visible > 0
          ? `${visible} more videos added`
          : "No matching videos on the next pages — try lowering Min Outlier"
      );
    } catch (err) {
      setLoadMoreMsg(`Error: ${err instanceof Error ? err.message : "Unknown error"}`);
    } finally {
      setLoadingMore(false);
    }
  }

  // Initial load
  useEffect(() => {
    fetchVideos(timeline, creatorSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword]);

  function handleTimelineChange(tl: "30d" | "3m" | "6m" | "1y") {
    setTimeline(tl);
    fetchVideos(tl, creatorSize);
  }

  function handleCreatorSizeChange(size: "small" | "any") {
    setCreatorSize(size);
    fetchVideos(timeline, size);
  }

  // Frontend-only filters (minOutlier, formatFilter) — applied without re-fetching
  const filteredVideos = videos.filter(passesFilter);

  const hasMore = Boolean(shortsNextPageToken || longformNextPageToken);

  const sortedVideos = [...filteredVideos].sort((a, b) => {
    if (!sortBy) return 0;
    if (sortBy === "views") {
      const av = a.viewCount ?? 0;
      const bv = b.viewCount ?? 0;
      return sortDir === "desc" ? bv - av : av - bv;
    }
    const aScore = parseFloat((a.outlierScore ?? "").match(/[\d.]+/)?.[0] ?? "0");
    const bScore = parseFloat((b.outlierScore ?? "").match(/[\d.]+/)?.[0] ?? "0");
    return sortDir === "desc" ? bScore - aScore : aScore - bScore;
  });

  async function handleSave(video: VideoResult) {
    if (savedUrls.has(video.url) || savingUrls.has(video.url)) return;

    setSavingUrls((prev) => new Set(prev).add(video.url));

    const videoId = extractVideoId(video.url);

    try {
      // Parse outlier score string (e.g. "10.2x OUTLIER") to a number
      const rawScore = video.outlierScore ?? "";
      const scoreMatch = rawScore.match(/[\d.]+/);
      const scoreNum = scoreMatch ? parseFloat(scoreMatch[0]) : null;

      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_platform: "youtube",
          source: "youtube",
          source_video_id: videoId,
          source_url: video.url,
          title: video.title,
          channel_name: video.channel,
          outlier_score: scoreNum,
          format: video.url.includes("/shorts/") ? "short" : "longform",
          video_views: video.viewCount ?? null,
          channel_subscribers: video.subscriberCount ?? null,
          status: "saved",
        }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);

      setSavedUrls((prev) => new Set(prev).add(video.url));
      setSavedToast((prev) => new Set(prev).add(video.url));
      setTimeout(() => {
        setSavedToast((prev) => {
          const next = new Set(prev);
          next.delete(video.url);
          return next;
        });
      }, 2500);
    } catch {
      setErrorUrls((prev) => new Set(prev).add(video.url));
      setTimeout(() => {
        setErrorUrls((prev) => {
          const next = new Set(prev);
          next.delete(video.url);
          return next;
        });
      }, 3000);
    } finally {
      setSavingUrls((prev) => {
        const next = new Set(prev);
        next.delete(video.url);
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-1">
          Browse Outlier Videos
        </h2>
        <p className="text-sm text-slate-500">
          Here is what is working in your niche right now.
        </p>
        {keyword && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-slate-500">Keyword:</span>
            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
              {keyword}
            </span>
          </div>
        )}
      </div>

      {/* Filter bar — horizontal */}
      <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3 flex flex-wrap gap-x-6 gap-y-3 items-start">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide shrink-0">Timeline</span>
          <PillGroup
            options={[
              { label: "30d", value: "30d" },
              { label: "3m", value: "3m" },
              { label: "6m", value: "6m" },
              { label: "1y", value: "1y" },
            ]}
            value={timeline}
            onChange={handleTimelineChange}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide shrink-0">Creator</span>
          <PillGroup
            options={[
              { label: "10k–100k", value: "small" },
              { label: "Any", value: "any" },
            ]}
            value={creatorSize}
            onChange={handleCreatorSizeChange}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide shrink-0">Outlier</span>
          <PillGroup
            options={[
              { label: "All", value: 0 as const },
              { label: "2x+", value: 2 as const },
              { label: "3x+", value: 3 as const },
              { label: "5x+", value: 5 as const },
            ]}
            value={minOutlier}
            onChange={setMinOutlier}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide shrink-0">Format</span>
          <PillGroup
            options={[
              { label: "All", value: "all" },
              { label: "Shorts", value: "shorts" },
              { label: "Long-form", value: "longform" },
            ]}
            value={formatFilter}
            onChange={setFormatFilter}
          />
        </div>
      </div>

      {loading && <SkeletonCards />}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          <strong>Error:</strong> {error}
        </div>
      )}

      {!loading && !error && filteredVideos.length === 0 && (
        <div className="rounded-xl bg-gray-50 border border-gray-200 px-6 py-10 text-center">
          <p className="text-slate-500 text-sm">No videos match these filters.</p>
        </div>
      )}

      {!loading && filteredVideos.length > 0 && (
        <div>
          {/* Result count */}
          <p className="text-xs text-slate-400 mb-2">{filteredVideos.length} videos</p>

          {/* Table header */}
          <div className="hidden sm:grid grid-cols-[auto_1fr_140px_100px_80px_44px] gap-3 items-center px-3 py-1.5 mb-1">
            <div className="w-16" />
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Video</span>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Channel</span>
            <button
              type="button"
              onClick={() => handleSort("views")}
              className={`text-[11px] font-semibold uppercase tracking-wide text-right flex items-center justify-end gap-0.5 hover:text-slate-600 transition-colors ${sortBy === "views" ? "text-blue-600" : "text-slate-400"}`}
            >
              Views {sortBy === "views" ? (sortDir === "desc" ? "↓" : "↑") : ""}
            </button>
            <button
              type="button"
              onClick={() => handleSort("outlier")}
              className={`text-[11px] font-semibold uppercase tracking-wide flex items-center justify-center gap-0.5 hover:text-slate-600 transition-colors ${sortBy === "outlier" ? "text-blue-600" : "text-slate-400"}`}
            >
              Outlier {sortBy === "outlier" ? (sortDir === "desc" ? "↓" : "↑") : ""}
            </button>
            <div />
          </div>

          <div className="rounded-xl border border-gray-200 bg-white shadow-sm divide-y divide-gray-100 overflow-hidden">
          {sortedVideos.map((video, i) => {
            const isSaved = savedUrls.has(video.url);
            const isSaving = savingUrls.has(video.url);
            const showToast = savedToast.has(video.url);
            const hasError = errorUrls.has(video.url);
            return (
              <div
                key={i}
                className="grid grid-cols-[auto_1fr_44px] sm:grid-cols-[auto_1fr_140px_100px_80px_44px] gap-3 items-center px-3 py-2.5 hover:bg-gray-50 transition-colors"
              >
                {/* Thumbnail */}
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                  {video.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={video.thumbnail}
                      alt=""
                      className="w-16 h-10 object-cover rounded-md bg-gray-100"
                    />
                  ) : (
                    <div className="w-16 h-10 rounded-md bg-gray-100 flex items-center justify-center text-gray-300 text-xs">▶</div>
                  )}
                </a>

                {/* Title + channel (mobile) */}
                <div className="min-w-0">
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors line-clamp-2 leading-snug"
                  >
                    {video.title}
                  </a>
                  {/* Channel shown inline on mobile */}
                  <p className="sm:hidden text-xs text-slate-500 mt-0.5 truncate">
                    {video.channel}{video.channelSubscribers ? ` · ${video.channelSubscribers} subs` : ""} · {video.views} views
                  </p>
                </div>

                {/* Channel — desktop column */}
                <div className="hidden sm:block min-w-0">
                  <p className="text-xs font-medium text-slate-700 truncate">{video.channel}</p>
                  {video.channelSubscribers && (
                    <p className="text-[11px] text-slate-400">{video.channelSubscribers} subs</p>
                  )}
                </div>

                {/* Views — desktop column */}
                <p className="hidden sm:block text-xs font-medium text-slate-700 text-right tabular-nums">{video.views}</p>

                {/* Outlier badge — desktop column */}
                <div className="hidden sm:flex justify-center">
                  <OutlierBadge score={video.outlierScore} />
                </div>

                {/* Save button */}
                <div className="flex items-center justify-end">
                  {showToast && (
                    <span className="text-[10px] text-emerald-600 font-medium absolute -translate-x-16 hidden sm:block">Saved!</span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSave(video)}
                    disabled={isSaved || isSaving}
                    title={isSaved ? "Saved" : "Save idea"}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                      isSaved
                        ? "bg-emerald-500 text-white cursor-default"
                        : hasError
                        ? "bg-red-50 text-red-500 hover:bg-red-100"
                        : isSaving
                        ? "bg-gray-100 text-gray-400 cursor-wait"
                        : "bg-gray-100 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                    }`}
                  >
                    {isSaving ? (
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                      </svg>
                    ) : isSaved ? (
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586 4.707 9.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z"/>
                      </svg>
                    ) : hasError ? (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
          </div>

          {loadMoreMsg && (
            <p className="text-center text-xs text-slate-500 py-1">{loadMoreMsg}</p>
          )}
          {hasMore && (
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="w-full rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm text-slate-500 transition-colors py-3 font-medium disabled:opacity-50"
            >
              {loadingMore ? "Loading more..." : "Load more videos from YouTube"}
            </button>
          )}
        </div>
      )}

      <Button
        onClick={onNext}
        className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white border-0 font-medium"
      >
        Next
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 3: Watch List Builder
// ---------------------------------------------------------------------------

function Step3({
  onFinish,
}: {
  onFinish: (watchList: WatchChannel[]) => Promise<void>;
}) {
  const [searchInput, setSearchInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [channels, setChannels] = useState<WatchChannel[]>([]);
  const [watchList, setWatchList] = useState<WatchChannel[]>([]);
  const [finishing, setFinishing] = useState(false);

  async function handleSearch() {
    if (!searchInput.trim()) return;
    setSearching(true);
    setSearchError(null);
    setChannels([]);

    try {
      const res = await fetch("/api/youtube/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: searchInput.trim() }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      const data = (await res.json()) as AnalyzeResult;

      // Extract unique channels from results
      const seen = new Set<string>();
      const found: WatchChannel[] = [];
      const allVideos = [
        ...(data.shorts?.top10 ?? []),
        ...(data.longform?.top10 ?? []),
      ];
      for (const v of allVideos) {
        if (!seen.has(v.channel)) {
          seen.add(v.channel);
          found.push({
            channel: v.channel,
            channelSubscribers: v.channelSubscribers,
          });
        }
      }
      setChannels(found);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSearching(false);
    }
  }

  function addChannel(ch: WatchChannel) {
    if (watchList.some((w) => w.channel === ch.channel)) return;
    setWatchList((prev) => [...prev, ch]);
  }

  function removeChannel(channelName: string) {
    setWatchList((prev) => prev.filter((w) => w.channel !== channelName));
  }

  async function handleFinish() {
    setFinishing(true);
    await onFinish(watchList);
    setFinishing(false);
  }

  const hasChannels = watchList.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-1">Watch List Builder</h2>
        <p className="text-sm text-slate-500">
          Add channels in your niche to monitor. You can always do this later from Settings.
        </p>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <Input
          placeholder="Search keyword to find channels..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="h-11 flex-1 bg-white border-gray-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500 focus-visible:border-blue-500"
        />
        <Button
          onClick={handleSearch}
          disabled={!searchInput.trim() || searching}
          className="h-11 px-5 bg-blue-600 hover:bg-blue-700 text-white border-0 font-medium disabled:opacity-40 shrink-0"
        >
          {searching ? "Searching..." : "Search"}
        </Button>
      </div>

      {searchError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          <strong>Error:</strong> {searchError}
        </div>
      )}

      {/* Search results */}
      {channels.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            Channels found
          </p>
          {channels.map((ch, i) => {
            const added = watchList.some((w) => w.channel === ch.channel);
            return (
              <Card
                key={i}
                className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <CardContent className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{ch.channel}</p>
                    {ch.channelSubscribers && (
                      <p className="text-xs text-slate-500">{ch.channelSubscribers} subscribers</p>
                    )}
                  </div>
                  <Button
                    onClick={() => addChannel(ch)}
                    disabled={added}
                    className={`h-8 px-3 text-xs font-medium shrink-0 border-0 ${
                      added
                        ? "bg-emerald-100 text-emerald-700 cursor-default"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                    }`}
                  >
                    {added ? "Added" : "+ Add"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Watch list */}
      {watchList.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Your watch list
            </p>
            <Badge
              variant="secondary"
              className="text-xs bg-gray-100 text-slate-500"
            >
              {watchList.length} added
            </Badge>
          </div>
          {watchList.map((ch, i) => (
            <Card key={i} className="bg-white border-gray-200 shadow-sm">
              <CardContent className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{ch.channel}</p>
                  {ch.channelSubscribers && (
                    <p className="text-xs text-slate-500">{ch.channelSubscribers} subscribers</p>
                  )}
                </div>
                <button
                  onClick={() => removeChannel(ch.channel)}
                  className="text-xs text-slate-500 hover:text-red-500 transition-colors shrink-0"
                >
                  Remove
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Button
        onClick={handleFinish}
        disabled={finishing}
        className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white border-0 font-medium disabled:opacity-40"
      >
        {finishing
          ? "Saving..."
          : hasChannels
            ? "Finish Setup"
            : "Skip & Finish Setup"}
      </Button>

      {!hasChannels && (
        <p className="text-xs text-slate-400 text-center">
          You can add channels later from Settings.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const TOTAL_STEPS = 3;

  const [audienceForm, setAudienceForm] = useState<AudienceForm>({
    who_are_they: "",
    their_pain: "",
    keywords: [],
    desired_action: "",
  });

  const primaryKeyword = audienceForm.keywords[0] ?? "";

  async function handleFinish(watchList: WatchChannel[]) {
    // 1. Save audience profile
    await fetch("/api/setup/audience", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        who_are_they: audienceForm.who_are_they,
        their_pain: audienceForm.their_pain,
        keywords: audienceForm.keywords,
        desired_action: audienceForm.desired_action,
      }),
    });

    // 2. Save each watch list creator
    await Promise.all(
      watchList.map((ch) =>
        fetch("/api/setup/watch-list", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platform: "youtube",
            creator_name: ch.channel,
            channel_id: ch.channel_id ?? null,
            subscriber_count: ch.channelSubscribers ?? null,
          }),
        })
      )
    );

    router.push("/this-week");
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-start justify-center px-4 py-12">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
              CI
            </div>
            <span className="font-semibold text-sm tracking-tight text-slate-800">
              Content Intel
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Get started
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Set up your content intelligence in 3 steps.
          </p>
        </div>

        <ProgressBar step={step} total={TOTAL_STEPS} />

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          {step === 1 && (
            <Step1
              form={audienceForm}
              onChange={setAudienceForm}
              onNext={() => setStep(2)}
            />
          )}
          {step === 2 && (
            <Step2
              keyword={primaryKeyword}
              onNext={() => setStep(3)}
            />
          )}
          {step === 3 && <Step3 onFinish={handleFinish} />}
        </div>
      </div>
    </div>
  );
}
