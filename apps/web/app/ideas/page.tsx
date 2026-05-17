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
  saved:     "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
  planned:   "bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-500/25",
  filming:   "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/25",
  published: "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25",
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
    cls = "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25";
  } else if (score >= 5) {
    label = `${score}x STRONG`;
    cls = "bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-500/25";
  } else if (score >= 2) {
    label = `${score}x OUTLIER`;
    cls = "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/25";
  } else {
    label = `${score}x`;
    cls = "bg-muted text-muted-foreground ring-1 ring-inset ring-border";
  }
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold ${cls}`}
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
          className="h-28 rounded-md bg-muted animate-pulse"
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
  let cls = "bg-muted text-muted-foreground ring-1 ring-inset ring-border";
  if (tier === "MASSIVE") cls = "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25";
  else if (tier === "STRONG") cls = "bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-500/25";
  else if (tier === "OUTLIER") cls = "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/25";
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold ${cls}`}>
      {rounded}x {tier}
    </span>
  );
}

function ShortsRow({ shorts, keywords }: { shorts: ShortResult[]; keywords: string[] }) {
  if (shorts.length === 0) {
    return (
      <div className="text-xs text-muted-foreground py-3 text-center">
        No Shorts found for: {keywords.join(", ")}
      </div>
    );
  }

  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.12em]">
          YouTube Shorts — Format Inspiration
        </span>
        <span className="font-mono text-[10px] text-muted-foreground/70">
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
            <div className="relative w-32 h-56 rounded-md overflow-hidden bg-muted ring-1 ring-inset ring-border">
              <img
                src={s.thumbnail}
                alt=""
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                <div className="font-mono text-[10px] text-foreground font-semibold">
                  {s.views} views
                </div>
              </div>
            </div>
            <div className="mt-1.5">
              <p className="text-[11px] text-foreground/90 font-medium line-clamp-2 leading-tight group-hover:text-foreground transition-colors">
                {s.title}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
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
    <Card className="bg-card border border-border overflow-hidden">
      <CardContent className="p-0">
        <div className="flex gap-0">
          {/* Thumbnail */}
          {thumb && (
            <a
              href={idea.source_url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 w-44 bg-muted flex items-center"
            >
              <img
                src={thumb}
                alt=""
                className="w-full h-full object-cover"
              />
            </a>
          )}

          {/* Content */}
          <div className="flex-1 p-6 min-w-0">
            {/* Top row */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <a
                  href={idea.source_url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-foreground hover:underline underline-offset-2 decoration-foreground/30 transition-colors line-clamp-2 leading-snug"
                >
                  {idea.title}
                </a>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {idea.channel_name && (
                    <span className="text-xs text-foreground/80">
                      {idea.channel_name}
                    </span>
                  )}
                  {subs && (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{subs}</span>
                  )}
                  {views && (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{views}</span>
                  )}
                </div>
              </div>

              {/* Status dropdown */}
              <select
                value={idea.status}
                onChange={(e) => onStatusChange(idea.id, e.target.value)}
                className="font-mono text-[11px] uppercase tracking-wide font-semibold rounded-md px-2 py-1 border border-border cursor-pointer focus:ring-2 focus:ring-foreground/20 focus:outline-none bg-background text-foreground"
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
                <span className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold bg-muted text-muted-foreground ring-1 ring-inset ring-border">
                  {fmt === "short" ? "Short" : "Longform"}
                </span>
              )}
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold ${STATUS_COLORS[idea.status] ?? STATUS_COLORS.saved}`}
              >
                {idea.status}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground ml-auto">
                {timeSince(idea.created_at)}
              </span>
            </div>

            {/* My Angle */}
            <div className="mt-3 border-t border-border pt-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.12em] shrink-0">My Angle</span>
                {idea.my_angle && !angleVal && (
                  <span className="text-xs text-foreground/70 truncate">{idea.my_angle}</span>
                )}
              </div>
              <div className="flex gap-2 mt-1.5">
                <input
                  value={angleVal}
                  onChange={(e) => setAngleVal(e.target.value)}
                  placeholder="How would YOU make this video? Your unique spin..."
                  className="flex-1 h-8 rounded-md bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground px-2.5 focus:outline-none focus:ring-2 focus:ring-foreground/20 focus:border-foreground/40"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveAngle();
                  }}
                />
                <Button
                  onClick={handleSaveAngle}
                  disabled={angleSaving || angleVal === (idea.my_angle ?? "")}
                  className="h-8 px-3 text-[11px] bg-foreground hover:bg-foreground/90 text-background disabled:opacity-40"
                >
                  {angleSaving ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>

            {/* Notes toggle + Find Shorts + actions */}
            <div className="flex items-center gap-3 mt-3 border-t border-border pt-3">
              <button
                onClick={() => setNotesOpen(!notesOpen)}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground transition-colors"
              >
                {notesOpen ? "Hide notes" : idea.notes ? "Edit notes" : "+ Add notes"}
              </button>
              <button
                onClick={handleFindShorts}
                disabled={shortsLoading}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-violet-300 hover:text-violet-200 font-semibold transition-colors disabled:opacity-50"
              >
                {shortsLoading ? "Searching..." : shortsData ? (shortsOpen ? "Hide Shorts" : "Show Shorts") : "Find Shorts"}
              </button>
              <div className="ml-auto flex items-center gap-3">
                {idea.source_url && (
                  <a
                    href={idea.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Open ↗
                  </a>
                )}
                {!confirmDelete ? (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-red-300 transition-colors"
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
                      className="font-mono text-[10px] uppercase tracking-[0.1em] text-red-300 hover:text-red-200 font-semibold transition-colors"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground transition-colors"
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
                  className="w-full rounded-md bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-foreground/20 focus:border-foreground/40"
                />
                <div className="flex justify-end mt-1.5">
                  <Button
                    onClick={handleSaveNotes}
                    disabled={notesSaving}
                    className="h-7 px-3 text-[11px] bg-foreground hover:bg-foreground/90 text-background"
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
                  <div className="mt-3 border-t border-border pt-3">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-violet-300 animate-pulse" />
                      <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                        Extracting keywords & searching YouTube Shorts...
                      </span>
                    </div>
                    <div className="flex gap-3 mt-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="shrink-0 w-32 h-56 rounded-md bg-muted animate-pulse"
                          style={{ opacity: 1 - i * 0.2 }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {shortsError && (
                  <div className="mt-3 border-t border-border pt-3">
                    <p className="text-xs text-red-300">{shortsError}</p>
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
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">02 · Pipeline</span>
          <span className="h-px flex-1 bg-border max-w-[80px]" />
        </div>
        <div className="flex items-baseline justify-between">
          <h1 className="font-display text-[28px] font-medium text-foreground tracking-tight">My Ideas</h1>
          <span className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground tabular-nums">
            {ideas.length} idea{ideas.length !== 1 ? "s" : ""} saved
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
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
              className={`px-3 py-1.5 rounded-md font-mono text-[11px] uppercase tracking-wide font-semibold transition-colors ${
                filter === s
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}
            >
              {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
              <span className="ml-1 text-[10px] opacity-60 tabular-nums">
                {counts[s]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">Sort:</span>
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
              className={`px-2 py-1 rounded font-mono text-[10px] uppercase tracking-wide font-semibold transition-colors ${
                sortBy === key
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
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
        <Card className="bg-card border border-red-500/30">
          <CardContent className="py-8 text-center">
            <p className="text-red-300 text-sm">{error}</p>
            <Button
              onClick={() => {
                setError(null);
                setLoading(true);
                fetchIdeas();
              }}
              className="mt-3 h-8 px-4 text-xs bg-muted hover:bg-accent text-foreground"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : sorted.length === 0 ? (
        <Card className="bg-card border border-border">
          <CardContent className="py-16 text-center">
            <div className="text-4xl mb-4 opacity-30">
              {filter === "all" ? "💡" : "📭"}
            </div>
            {filter === "all" ? (
              <>
                <p className="text-foreground text-sm font-medium">
                  No ideas saved yet
                </p>
                <p className="text-muted-foreground text-xs mt-1 mb-4">
                  Browse the Discover feed and save videos that inspire you.
                </p>
                <Link
                  href="/discover"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-foreground hover:bg-foreground/90 text-background text-sm font-medium transition-colors"
                >
                  Go to Discover
                </Link>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">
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
