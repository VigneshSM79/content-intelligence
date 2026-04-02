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
  views: string;
  outlierScore?: string;
  url: string;
}

interface AnalyzeSection {
  top10: VideoResult[];
}

interface AnalyzeResult {
  shorts?: AnalyzeSection;
  longform?: AnalyzeSection;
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
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20">
        MASSIVE
      </span>
    );
  if (upper.includes("STRONG"))
    return (
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/20">
        STRONG
      </span>
    );
  if (upper.includes("OUTLIER"))
    return (
      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/20">
        OUTLIER
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold bg-gray-700/60 text-gray-400 ring-1 ring-white/5">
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
          className="h-20 rounded-xl bg-white/[0.04] animate-pulse"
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
                ? "bg-indigo-600 text-white"
                : i + 1 === step
                ? "bg-indigo-500 text-white ring-2 ring-indigo-400/40"
                : "bg-white/[0.06] text-gray-500"
            }`}
          >
            {i + 1 < step ? "✓" : i + 1}
          </div>
          {i < total - 1 && (
            <div
              className={`h-px flex-1 transition-colors ${
                i + 1 < step ? "bg-indigo-600" : "bg-white/[0.08]"
              }`}
            />
          )}
        </div>
      ))}
      <span className="text-xs text-gray-500 ml-2 shrink-0">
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
        <h2 className="text-xl font-bold text-white mb-1">Audience Profile</h2>
        <p className="text-sm text-gray-400">
          Tell us about the people you are creating content for.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Who are they?
          </label>
          <Input
            placeholder="e.g. Young adults aged 18-30 who spend too much time on their phones"
            value={form.who_are_they}
            onChange={(e) => onChange({ ...form, who_are_they: e.target.value })}
            className="h-11 bg-gray-900 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Their pain / biggest problem
          </label>
          <Input
            placeholder="e.g. They feel anxious without their phone and can't focus"
            value={form.their_pain}
            onChange={(e) => onChange({ ...form, their_pain: e.target.value })}
            className="h-11 bg-gray-900 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50"
          />
        </div>

        {/* Keywords section */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-gray-300">
              Keywords
            </label>
            <Button
              type="button"
              onClick={handleSuggest}
              disabled={!canSuggest || suggestLoading}
              className="h-7 px-3 text-xs bg-indigo-600/80 hover:bg-indigo-500 text-white border-0 font-medium disabled:opacity-40"
            >
              {suggestLoading ? "Generating..." : "Suggest Keywords"}
            </Button>
          </div>

          {suggestError && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2 text-xs text-red-400 mb-2">
              {suggestError}
            </div>
          )}

          {/* Suggested keyword chips */}
          {suggestedKeywords.length > 0 && (
            <div className="mb-3">
              <p className="text-xs text-gray-500 mb-2">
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
                          ? "bg-indigo-500/20 text-indigo-300 border-indigo-500/40 hover:bg-indigo-500/10"
                          : "bg-white/[0.04] text-gray-300 border-white/10 hover:bg-white/[0.08]"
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
              className="h-9 flex-1 bg-gray-900 border-white/10 text-white placeholder:text-gray-500 text-sm focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50"
            />
            <Button
              type="button"
              onClick={addCustomKeyword}
              disabled={!customInput.trim()}
              className="h-9 px-3 bg-white/[0.06] hover:bg-white/[0.10] text-gray-300 border border-white/10 font-medium text-sm disabled:opacity-40"
            >
              +
            </Button>
          </div>

          {/* Selected keywords */}
          {form.keywords.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-gray-500 mb-2">Selected:</p>
              <div className="flex flex-wrap gap-2">
                {form.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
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
                      className="ml-0.5 text-indigo-400 hover:text-white transition-colors leading-none"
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
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Desired action
          </label>
          <Input
            placeholder="e.g. Download my app, follow me for daily tips"
            value={form.desired_action}
            onChange={(e) => onChange({ ...form, desired_action: e.target.value })}
            className="h-11 bg-gray-900 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50"
          />
        </div>
      </div>

      <Button
        onClick={onNext}
        disabled={!valid}
        className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white border-0 font-medium disabled:opacity-40"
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

function Step2({
  keyword,
  onNext,
}: {
  keyword: string;
  onNext: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [videos, setVideos] = useState<VideoResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());
  const [savingUrls, setSavingUrls] = useState<Set<string>>(new Set());
  const [savedToast, setSavedToast] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!keyword) return;

    setLoading(true);
    fetch("/api/youtube/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyword }),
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
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unknown error"))
      .finally(() => setLoading(false));
  }, [keyword]);

  async function handleSave(video: VideoResult) {
    if (savedUrls.has(video.url) || savingUrls.has(video.url)) return;

    setSavingUrls((prev) => new Set(prev).add(video.url));

    const videoId = extractVideoId(video.url);

    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_platform: "youtube",
          source_video_id: videoId,
          source_url: video.url,
          title: video.title,
          channel_name: video.channel,
          outlier_score: video.outlierScore ?? null,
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
      // silently allow retry on failure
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
        <h2 className="text-xl font-bold text-white mb-1">
          Browse Outlier Videos
        </h2>
        <p className="text-sm text-gray-400">
          Here is what is working in your niche right now.
        </p>
        {keyword && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-gray-600">Keyword:</span>
            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/20">
              {keyword}
            </span>
          </div>
        )}
      </div>

      {loading && <SkeletonCards />}

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
          <strong>Error:</strong> {error}
        </div>
      )}

      {!loading && !error && videos.length === 0 && (
        <div className="rounded-xl bg-white/[0.02] ring-1 ring-white/[0.05] px-6 py-10 text-center">
          <p className="text-gray-500 text-sm">No videos found for this keyword.</p>
        </div>
      )}

      {!loading && videos.length > 0 && (
        <div className="space-y-2">
          {videos.map((video, i) => {
            const isSaved = savedUrls.has(video.url);
            const isSaving = savingUrls.has(video.url);
            const showToast = savedToast.has(video.url);
            return (
              <Card
                key={i}
                className="bg-gray-900 border-white/[0.07] hover:border-white/[0.14] transition-colors"
              >
                <CardContent className="p-4">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white font-semibold text-base leading-snug hover:text-indigo-400 transition-colors line-clamp-2"
                    >
                      {video.title}
                    </a>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-400">
                      <span className="font-medium text-gray-300">{video.channel}</span>
                      {video.channelSubscribers && (
                        <span>{video.channelSubscribers} subs</span>
                      )}
                      <span className="text-gray-300 font-medium">{video.views} views</span>
                      <OutlierBadge score={video.outlierScore} />
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-1">
                      {showToast && (
                        <span className="text-xs text-emerald-400 font-medium">
                          Saved to My Ideas
                        </span>
                      )}
                      <Button
                        onClick={() => handleSave(video)}
                        disabled={isSaved || isSaving}
                        variant={isSaved ? "default" : "outline"}
                        className={`h-7 px-3 text-xs font-medium shrink-0 ${
                          isSaved
                            ? "bg-emerald-600 hover:bg-emerald-600 text-white border-0 cursor-default"
                            : "border-white/20 text-gray-300 hover:text-white hover:bg-white/[0.08]"
                        }`}
                      >
                        {isSaving ? "Saving..." : isSaved ? "Saved ✓" : "❤️ Save Idea"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Button
        onClick={onNext}
        className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white border-0 font-medium"
      >
        Next
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 3: Page Hypothesis
// ---------------------------------------------------------------------------

function Step3({
  hypothesis,
  onChange,
  onNext,
}: {
  hypothesis: string;
  onChange: (v: string) => void;
  onNext: () => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Page Hypothesis</h2>
        <p className="text-sm text-gray-400">
          Based on what you just saw — what is the big idea for your page?
        </p>
      </div>

      <div>
        <textarea
          value={hypothesis}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. I am building an app to fix phone addiction and sharing everything publicly"
          rows={5}
          className="w-full rounded-lg bg-gray-900 border border-white/10 text-white placeholder:text-gray-500 text-sm px-3 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-colors"
        />
        <p className="mt-1.5 text-xs text-gray-600">
          Helper: e.g. I am building an app to fix phone addiction and sharing everything publicly
        </p>
      </div>

      <Button
        onClick={onNext}
        disabled={!hypothesis.trim()}
        className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white border-0 font-medium disabled:opacity-40"
      >
        Next
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 4: Watch List Builder
// ---------------------------------------------------------------------------

function Step4({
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

  const canFinish = watchList.length >= 3;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white mb-1">Watch List Builder</h2>
        <p className="text-sm text-gray-400">
          Add at least 3 channels to monitor. Search by keyword to find channels.
        </p>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <Input
          placeholder="Search keyword to find channels..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="h-11 flex-1 bg-gray-900 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-indigo-500/50 focus-visible:border-indigo-500/50"
        />
        <Button
          onClick={handleSearch}
          disabled={!searchInput.trim() || searching}
          className="h-11 px-5 bg-indigo-600 hover:bg-indigo-500 text-white border-0 font-medium disabled:opacity-40 shrink-0"
        >
          {searching ? "Searching..." : "Search"}
        </Button>
      </div>

      {searchError && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
          <strong>Error:</strong> {searchError}
        </div>
      )}

      {/* Search results */}
      {channels.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Channels found
          </p>
          {channels.map((ch, i) => {
            const added = watchList.some((w) => w.channel === ch.channel);
            return (
              <Card
                key={i}
                className="bg-gray-900 border-white/[0.07]"
              >
                <CardContent className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{ch.channel}</p>
                    {ch.channelSubscribers && (
                      <p className="text-xs text-gray-500">{ch.channelSubscribers} subscribers</p>
                    )}
                  </div>
                  <Button
                    onClick={() => addChannel(ch)}
                    disabled={added}
                    className={`h-8 px-3 text-xs font-medium shrink-0 border-0 ${
                      added
                        ? "bg-emerald-500/15 text-emerald-400 cursor-default"
                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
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
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Your watch list
            </p>
            <Badge
              variant="secondary"
              className={`text-xs ${
                canFinish
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-white/[0.06] text-gray-400"
              }`}
            >
              {watchList.length} / 3 min
            </Badge>
          </div>
          {watchList.map((ch, i) => (
            <Card key={i} className="bg-gray-900 border-white/[0.07]">
              <CardContent className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{ch.channel}</p>
                  {ch.channelSubscribers && (
                    <p className="text-xs text-gray-500">{ch.channelSubscribers} subscribers</p>
                  )}
                </div>
                <button
                  onClick={() => removeChannel(ch.channel)}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors shrink-0"
                >
                  Remove
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!canFinish && (
        <p className="text-xs text-gray-600 text-center">
          Add {3 - watchList.length} more channel{3 - watchList.length !== 1 ? "s" : ""} to continue
        </p>
      )}

      <Button
        onClick={handleFinish}
        disabled={!canFinish || finishing}
        className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white border-0 font-medium disabled:opacity-40"
      >
        {finishing ? "Saving..." : "Finish Setup"}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const TOTAL_STEPS = 4;

  const [audienceForm, setAudienceForm] = useState<AudienceForm>({
    who_are_they: "",
    their_pain: "",
    keywords: [],
    desired_action: "",
  });

  const [hypothesis, setHypothesis] = useState("");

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
        page_hypothesis: hypothesis,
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
    <div className="min-h-screen bg-gray-950 flex items-start justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">
              CI
            </div>
            <span className="font-semibold text-sm tracking-tight text-white">
              Content Intel
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Get started
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Set up your content intelligence in 4 steps.
          </p>
        </div>

        <ProgressBar step={step} total={TOTAL_STEPS} />

        <div className="bg-gray-900 rounded-2xl border border-white/[0.07] p-6">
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
          {step === 3 && (
            <Step3
              hypothesis={hypothesis}
              onChange={setHypothesis}
              onNext={() => setStep(4)}
            />
          )}
          {step === 4 && <Step4 onFinish={handleFinish} />}
        </div>
      </div>
    </div>
  );
}
