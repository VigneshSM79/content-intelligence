"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Idea {
  id: number;
  title: string;
  source: string;
  source_platform: string;
  source_video_id: string | null;
  source_url: string | null;
  channel_name: string | null;
  outlier_score: number | null;
  format: string | null;
  status: string;
  notes: string | null;
  my_angle: string | null;
  video_views: number | null;
  channel_subscribers: number | null;
  created_at: string;
}

interface ShortResult {
  rank: number;
  videoId: string;
  title: string;
  channel: string;
  subscriberCount: number;
  channelSubscribers: string;
  viewCount: number;
  views: string;
  outlierScore: number;
  outlierTier: string;
  outlierLabel: string;
  published: string;
  url: string;
  thumbnail: string;
}

const STATUS_OPTIONS = ["saved", "planned", "filming", "published"] as const;
type StatusFilter = "all" | (typeof STATUS_OPTIONS)[number];

const STATUS_COLORS: Record<string, string> = {
  saved: "bg-gray-100 text-gray-600",
  planned: "bg-blue-100 text-blue-700",
  filming: "bg-amber-100 text-amber-700",
  published: "bg-emerald-100 text-emerald-700",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function OutlierBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  let label: string;
  let cls: string;
  if (score >= 20) {
    label = `${score}x MASSIVE`;
    cls = "bg-emerald-100 text-emerald-700";
  } else if (score >= 5) {
    label = `${score}x STRONG`;
    cls = "bg-blue-100 text-blue-700";
  } else if (score >= 2) {
    label = `${score}x OUTLIER`;
    cls = "bg-amber-100 text-amber-700";
  } else {
    label = `${score}x`;
    cls = "bg-gray-100 text-gray-600";
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}

function formatViews(n: number | null): string {
  if (n === null) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
  return `${n} views`;
}

function formatSubs(n: number | null): string {
  if (n === null) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M subs`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K subs`;
  return `${n} subs`;
}

function deriveFormat(idea: Idea): string | null {
  if (idea.format) return idea.format;
  if (idea.source_url?.includes("/shorts/")) return "short";
  if (idea.source_url) return "longform";
  return null;
}

function thumbnailUrl(videoId: string | null): string | null {
  if (!videoId) return null;
  return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
}

function timeSince(dateStr: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / 1000
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

// ---------------------------------------------------------------------------
// Skeleton loader
// ---------------------------------------------------------------------------

function SkeletonCards() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-28 rounded-xl bg-gray-100 animate-pulse"
          style={{ opacity: 1 - i * 0.25 }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sort
// ---------------------------------------------------------------------------

type SortKey = "date" | "outlier" | "views";

function sortIdeas(ideas: Idea[], sortBy: SortKey): Idea[] {
  return [...ideas].sort((a, b) => {
    if (sortBy === "outlier")
      return (b.outlier_score ?? 0) - (a.outlier_score ?? 0);
    if (sortBy === "views")
      return (b.video_views ?? 0) - (a.video_views ?? 0);
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

// ---------------------------------------------------------------------------
// Shorts Row
// ---------------------------------------------------------------------------

function ShortOutlierBadge({ score, tier }: { score: number; tier: string }) {
  const rounded = Math.round(score * 10) / 10;
  let cls = "bg-gray-100 text-gray-600";
  if (tier === "MASSIVE") cls = "bg-emerald-100 text-emerald-700";
  else if (tier === "STRONG") cls = "bg-blue-100 text-blue-700";
  else if (tier === "OUTLIER") cls = "bg-amber-100 text-amber-700";
  return (
    <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${cls}`}>
      {rounded}x {tier}
    </span>
  );
}

function ShortsRow({ shorts, keywords }: { shorts: ShortResult[]; keywords: string[] }) {
  if (shorts.length === 0) {
    return (
      <div className="text-xs text-slate-400 py-3 text-center">
        No Shorts found for: {keywords.join(", ")}
      </div>
    );
  }

  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
          YouTube Shorts — Format Inspiration
        </span>
        <span className="text-[10px] text-slate-300">
          {keywords.join(" · ")}
        </span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
        {shorts.map((s) => (
          <a
            key={s.videoId}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 w-32 group"
          >
            <div className="relative w-32 h-56 rounded-lg overflow-hidden bg-gray-100">
              <img
                src={s.thumbnail}
                alt=""
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                <div className="text-[10px] text-white font-medium">
                  {s.views} views
                </div>
              </div>
            </div>
            <div className="mt-1.5">
              <p className="text-[11px] text-slate-700 font-medium line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors">
                {s.title}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                {s.channel}
              </p>
              <div className="mt-1">
                <ShortOutlierBadge score={s.outlierScore} tier={s.outlierTier} />
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Idea Card
// ---------------------------------------------------------------------------

function IdeaCard({
  idea,
  onStatusChange,
  onNotesChange,
  onAngleChange,
  onDelete,
}: {
  idea: Idea;
  onStatusChange: (id: number, status: string) => void;
  onNotesChange: (id: number, notes: string) => void;
  onAngleChange: (id: number, angle: string) => void;
  onDelete: (id: number) => void;
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesVal, setNotesVal] = useState(idea.notes ?? "");
  const [notesSaving, setNotesSaving] = useState(false);
  const [angleVal, setAngleVal] = useState(idea.my_angle ?? "");
  const [angleSaving, setAngleSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [shortsOpen, setShortsOpen] = useState(false);
  const [shortsLoading, setShortsLoading] = useState(false);
  const [shortsData, setShortsData] = useState<{ shorts: ShortResult[]; keywords: string[] } | null>(null);
  const [shortsError, setShortsError] = useState<string | null>(null);

  async function handleFindShorts() {
    if (shortsData) {
      setShortsOpen(!shortsOpen);
      return;
    }
    setShortsOpen(true);
    setShortsLoading(true);
    setShortsError(null);
    try {
      const res = await fetch("/api/youtube/shorts-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: idea.title }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      const data = await res.json();
      setShortsData(data);
    } catch (err) {
      setShortsError(err instanceof Error ? err.message : "Failed to find shorts");
    } finally {
      setShortsLoading(false);
    }
  }

  const thumb = thumbnailUrl(idea.source_video_id);
  const fmt = deriveFormat(idea);
  const views = formatViews(idea.video_views);
  const subs = formatSubs(idea.channel_subscribers);

  function handleSaveNotes() {
    setNotesSaving(true);
    onNotesChange(idea.id, notesVal);
    setTimeout(() => setNotesSaving(false), 400);
  }

  function handleSaveAngle() {
    setAngleSaving(true);
    onAngleChange(idea.id, angleVal);
    setTimeout(() => setAngleSaving(false), 400);
  }

  return (
    <Card className="bg-white border border-gray-200 shadow-sm overflow-hidden">
      <CardContent className="p-0">
        <div className="flex gap-0">
          {/* Thumbnail */}
          {thumb && (
            <a
              href={idea.source_url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 w-44 bg-gray-100 flex items-center"
            >
              <img
                src={thumb}
                alt=""
                className="w-full h-full object-cover"
              />
            </a>
          )}

          {/* Content */}
          <div className="flex-1 p-4 min-w-0">
            {/* Top row */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <a
                  href={idea.source_url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-slate-900 hover:text-blue-600 transition-colors line-clamp-2 leading-snug"
                >
                  {idea.title}
                </a>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {idea.channel_name && (
                    <span className="text-xs text-slate-600">
                      {idea.channel_name}
                    </span>
                  )}
                  {subs && (
                    <span className="text-xs text-slate-400">{subs}</span>
                  )}
                  {views && (
                    <span className="text-xs text-slate-400">{views}</span>
                  )}
                </div>
              </div>

              {/* Status dropdown */}
              <select
                value={idea.status}
                onChange={(e) => onStatusChange(idea.id, e.target.value)}
                className="text-[11px] font-medium rounded-md px-2 py-1 border border-gray-200 cursor-pointer focus:ring-1 focus:ring-blue-500 bg-white text-slate-700"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Tags row */}
            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
              <OutlierBadge score={idea.outlier_score} />
              {fmt && (
                <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium bg-gray-100 text-slate-500">
                  {fmt === "short" ? "Short" : "Longform"}
                </span>
              )}
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_COLORS[idea.status] ?? STATUS_COLORS.saved}`}
              >
                {idea.status}
              </span>
              <span className="text-[11px] text-slate-400 ml-auto">
                {timeSince(idea.created_at)}
              </span>
            </div>

            {/* My Angle */}
            <div className="mt-3 border-t border-gray-100 pt-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide shrink-0">My Angle</span>
                {idea.my_angle && !angleVal && (
                  <span className="text-xs text-slate-500 truncate">{idea.my_angle}</span>
                )}
              </div>
              <div className="flex gap-2 mt-1.5">
                <input
                  value={angleVal}
                  onChange={(e) => setAngleVal(e.target.value)}
                  placeholder="How would YOU make this video? Your unique spin..."
                  className="flex-1 h-8 rounded-md bg-white border border-gray-200 text-sm text-slate-900 placeholder:text-slate-400 px-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveAngle();
                  }}
                />
                <Button
                  onClick={handleSaveAngle}
                  disabled={angleSaving || angleVal === (idea.my_angle ?? "")}
                  className="h-8 px-3 text-[11px] bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-40"
                >
                  {angleSaving ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>

            {/* Notes toggle + Find Shorts + actions */}
            <div className="flex items-center gap-2 mt-3 border-t border-gray-100 pt-2.5">
              <button
                onClick={() => setNotesOpen(!notesOpen)}
                className="text-[11px] text-slate-400 hover:text-slate-700 transition-colors"
              >
                {notesOpen ? "Hide notes" : idea.notes ? "Edit notes" : "+ Add notes"}
              </button>
              <button
                onClick={handleFindShorts}
                disabled={shortsLoading}
                className="text-[11px] text-blue-500 hover:text-blue-700 font-medium transition-colors disabled:opacity-50"
              >
                {shortsLoading ? "Searching..." : shortsData ? (shortsOpen ? "Hide Shorts" : "Show Shorts") : "Find Shorts"}
              </button>
              <div className="ml-auto flex items-center gap-2">
                {idea.source_url && (
                  <a
                    href={idea.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-slate-400 hover:text-blue-600 transition-colors"
                  >
                    Open ↗
                  </a>
                )}
                {!confirmDelete ? (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="text-[11px] text-slate-400 hover:text-red-500 transition-colors"
                  >
                    Delete
                  </button>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        onDelete(idea.id);
                        setConfirmDelete(false);
                      }}
                      className="text-[11px] text-red-500 hover:text-red-600 font-medium transition-colors"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="text-[11px] text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Cancel
                    </button>
                  </span>
                )}
              </div>
            </div>

            {/* Notes area */}
            {notesOpen && (
              <div className="mt-2.5">
                <textarea
                  value={notesVal}
                  onChange={(e) => setNotesVal(e.target.value)}
                  placeholder="Hook ideas, talking points, notes..."
                  rows={2}
                  className="w-full rounded-lg bg-white border border-gray-200 text-sm text-slate-900 placeholder:text-slate-400 px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <div className="flex justify-end mt-1.5">
                  <Button
                    onClick={handleSaveNotes}
                    disabled={notesSaving}
                    className="h-7 px-3 text-[11px] bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {notesSaving ? "Saving..." : "Save notes"}
                  </Button>
                </div>
              </div>
            )}

            {/* Shorts section */}
            {shortsOpen && (
              <div>
                {shortsLoading && (
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-blue-400 animate-pulse" />
                      <span className="text-[11px] text-slate-400">
                        Extracting keywords & searching YouTube Shorts...
                      </span>
                    </div>
                    <div className="flex gap-3 mt-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="shrink-0 w-32 h-56 rounded-lg bg-gray-100 animate-pulse"
                          style={{ opacity: 1 - i * 0.2 }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {shortsError && (
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <p className="text-xs text-red-500">{shortsError}</p>
                  </div>
                )}
                {shortsData && (
                  <ShortsRow shorts={shortsData.shorts} keywords={shortsData.keywords} />
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function IdeasPage() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("date");

  const fetchIdeas = useCallback(async () => {
    try {
      const res = await fetch("/api/ideas");
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      const data = await res.json();
      setIdeas(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load ideas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIdeas();
  }, [fetchIdeas]);

  async function handleStatusChange(id: number, status: string) {
    // Optimistic update
    setIdeas((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status } : i))
    );
    try {
      const res = await fetch(`/api/ideas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch {
      fetchIdeas(); // revert on error
    }
  }

  async function handleNotesChange(id: number, notes: string) {
    setIdeas((prev) =>
      prev.map((i) => (i.id === id ? { ...i, notes } : i))
    );
    try {
      const res = await fetch(`/api/ideas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch {
      fetchIdeas();
    }
  }

  async function handleAngleChange(id: number, my_angle: string) {
    setIdeas((prev) =>
      prev.map((i) => (i.id === id ? { ...i, my_angle } : i))
    );
    try {
      const res = await fetch(`/api/ideas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ my_angle }),
      });
      if (!res.ok) throw new Error("Failed to update");
    } catch {
      fetchIdeas();
    }
  }

  async function handleDelete(id: number) {
    setIdeas((prev) => prev.filter((i) => i.id !== id));
    try {
      const res = await fetch(`/api/ideas/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
    } catch {
      fetchIdeas();
    }
  }

  const filtered =
    filter === "all" ? ideas : ideas.filter((i) => i.status === filter);
  const sorted = sortIdeas(filtered, sortBy);

  const counts = {
    all: ideas.length,
    saved: ideas.filter((i) => i.status === "saved").length,
    planned: ideas.filter((i) => i.status === "planned").length,
    filming: ideas.filter((i) => i.status === "filming").length,
    published: ideas.filter((i) => i.status === "published").length,
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">My Ideas</h1>
          <span className="text-xs text-slate-400">
            {ideas.length} idea{ideas.length !== 1 ? "s" : ""} saved
          </span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          Your saved content ideas from research. Change status as ideas move
          through your pipeline.
        </p>
      </div>

      {/* Filter tabs + sort */}
      <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
        <div className="flex gap-1">
          {(["all", ...STATUS_OPTIONS] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === s
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-slate-500 hover:text-slate-700 hover:bg-gray-200"
              }`}
            >
              {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
              <span className="ml-1 text-[10px] opacity-60">
                {counts[s]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Sort:</span>
          {(
            [
              ["date", "Newest"],
              ["outlier", "Outlier ↓"],
              ["views", "Views ↓"],
            ] as [SortKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                sortBy === key
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <SkeletonCards />
      ) : error ? (
        <Card className="bg-white border border-red-200">
          <CardContent className="py-8 text-center">
            <p className="text-red-600 text-sm">{error}</p>
            <Button
              onClick={() => {
                setError(null);
                setLoading(true);
                fetchIdeas();
              }}
              className="mt-3 h-8 px-4 text-xs bg-gray-100 hover:bg-gray-200 text-slate-700"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : sorted.length === 0 ? (
        <Card className="bg-white border border-gray-200">
          <CardContent className="py-16 text-center">
            <div className="text-4xl mb-4 opacity-30">
              {filter === "all" ? "💡" : "📭"}
            </div>
            {filter === "all" ? (
              <>
                <p className="text-slate-600 text-sm font-medium">
                  No ideas saved yet
                </p>
                <p className="text-slate-400 text-xs mt-1 mb-4">
                  Find outlier videos in Setup and save the ones that inspire
                  you.
                </p>
                <Link
                  href="/setup"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                >
                  Go to Setup
                </Link>
              </>
            ) : (
              <p className="text-slate-400 text-sm">
                No ideas with status &ldquo;{filter}&rdquo;
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              onStatusChange={handleStatusChange}
              onNotesChange={handleNotesChange}
              onAngleChange={handleAngleChange}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
