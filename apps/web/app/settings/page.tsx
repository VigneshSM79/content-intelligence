"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DEFAULT_SCRIPT_SYSTEM_PROMPT, SCRIPT_PROMPT_STORAGE_KEY } from "@/lib/script-prompt";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface WatchEntry {
  id: number;
  platform: string;
  creator_name: string;
  channel_id: string | null;
  subscriber_count: string | null;
  created_at: string;
}

interface VideoResult {
  title: string;
  channel: string;
  channelSubscribers?: string;
  url: string;
}

interface AnalyzeResult {
  shorts?: { top10: VideoResult[] };
  longform?: { top10: VideoResult[] };
}

// ---------------------------------------------------------------------------
// API Usage Dashboard Links
// ---------------------------------------------------------------------------

function ApiUsageLinks() {
  const links = [
    {
      label: "YouTube Data API",
      description: "Daily quota: 10,000 units. Discover refresh ≈820 units, each script generation ≈2 units.",
      href: "https://console.cloud.google.com/apis/api/youtube.googleapis.com/quotas",
      accent: "text-red-300 bg-red-500/15 ring-red-500/25",
      icon: "▶",
    },
    {
      label: "Gemini API",
      description: "Free tier: 15 req/min, 1,500 req/day on 2.5 Flash. Each script generation = 1 request.",
      href: "https://console.cloud.google.com/apis/api/generativelanguage.googleapis.com/quotas",
      accent: "text-violet-300 bg-violet-500/15 ring-violet-500/25",
      icon: "✦",
    },
  ];

  return (
    <div className="space-y-4 mt-12 pt-10 border-t border-border">
      <div>
        <h2 className="font-display text-lg font-medium text-foreground tracking-tight">API Usage</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Google doesn&apos;t expose programmatic quota APIs — open the dashboards below to see live usage.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {links.map(link => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group block rounded-md bg-card border border-border hover:border-foreground/30 p-4 transition-all"
          >
            <div className="flex items-start gap-3">
              <span className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold ring-1 ${link.accent}`}>
                {link.icon}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-foreground">{link.label}</p>
                  <svg className="w-3 h-3 text-muted-foreground group-hover:text-muted-foreground transition-colors" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{link.description}</p>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Script Prompt Editor
// ---------------------------------------------------------------------------

function ScriptPromptEditor() {
  const [prompt, setPrompt] = useState<string>(DEFAULT_SCRIPT_SYSTEM_PROMPT);
  const [savedPrompt, setSavedPrompt] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem(SCRIPT_PROMPT_STORAGE_KEY);
    if (stored && stored.trim().length > 0) {
      setPrompt(stored);
      setSavedPrompt(stored);
    }
  }, []);

  const isCustom = savedPrompt !== null;
  const isDirty = prompt !== (savedPrompt ?? DEFAULT_SCRIPT_SYSTEM_PROMPT);

  function handleSave() {
    if (prompt.trim().length < 100) {
      alert("Prompt must be at least 100 characters.");
      return;
    }
    window.localStorage.setItem(SCRIPT_PROMPT_STORAGE_KEY, prompt);
    setSavedPrompt(prompt);
    setSavedAt(new Date().toLocaleTimeString());
  }

  function handleReset() {
    window.localStorage.removeItem(SCRIPT_PROMPT_STORAGE_KEY);
    setPrompt(DEFAULT_SCRIPT_SYSTEM_PROMPT);
    setSavedPrompt(null);
    setSavedAt(null);
  }

  const charCount = prompt.length;
  const lineCount = prompt.split("\n").length;

  return (
    <div className="space-y-4 mt-12 pt-10 border-t border-border">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-medium text-foreground tracking-tight">Script Generator Prompt</h2>
          {isCustom && (
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-violet-300 bg-violet-500/15 ring-1 ring-inset ring-violet-500/25 px-2 py-0.5 rounded-md">
              Customized
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          The system prompt sent to Gemini when generating scripts. Edits are saved to this browser only.
        </p>
      </div>

      <div className="relative">
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          spellCheck={false}
          className="w-full h-[480px] bg-card border border-border rounded-md px-4 py-3 text-xs text-foreground font-mono leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500/50 transition-all"
        />
        <div className="absolute bottom-3 right-3 flex items-center gap-2 text-[10px] text-muted-foreground bg-background/80 px-2 py-1 rounded-md backdrop-blur-sm">
          <span className="tabular-nums">{charCount.toLocaleString()} chars</span>
          <span>·</span>
          <span className="tabular-nums">{lineCount} lines</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          onClick={handleSave}
          disabled={!isDirty}
          className="h-9 px-4 bg-foreground hover:bg-foreground/90 text-background text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isDirty ? "Save changes" : (isCustom ? "Saved" : "Using default")}
        </Button>

        {isCustom && (
          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-muted-foreground hover:text-red-300 transition-colors font-medium"
          >
            Reset to default
          </button>
        )}

        {savedAt && !isDirty && (
          <span className="text-[11px] text-emerald-500/80 ml-auto">
            ✓ Saved at {savedAt}
          </span>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground leading-relaxed">
        Tip: edit the CRITICAL RULES section at the top to change voice, length, or framework selection.
        Keep the OUTPUT FORMAT section intact — the citations parser depends on the &ldquo;What People Are Saying&rdquo; bullets ending with <code className="text-violet-700 bg-muted px-1 rounded">[refs: X, Y, Z]</code>.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Watch List Manager
// ---------------------------------------------------------------------------

export default function SettingsPage() {
  const [watchList, setWatchList] = useState<WatchEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Search state
  const [searchInput, setSearchInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [foundChannels, setFoundChannels] = useState<
    { channel: string; channelSubscribers?: string }[]
  >([]);

  const [adding, setAdding] = useState<Set<string>>(new Set());

  const fetchList = useCallback(async () => {
    try {
      const res = await fetch("/api/setup/watch-list");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      if (Array.isArray(data)) setWatchList(data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  async function handleSearch() {
    if (!searchInput.trim()) return;
    setSearching(true);
    setSearchError(null);
    setFoundChannels([]);

    try {
      const res = await fetch("/api/youtube/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: searchInput.trim() }),
      });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      const data = (await res.json()) as AnalyzeResult;

      const seen = new Set<string>();
      const found: { channel: string; channelSubscribers?: string }[] = [];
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
      setFoundChannels(found);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(ch: { channel: string; channelSubscribers?: string }) {
    setAdding((prev) => new Set(prev).add(ch.channel));
    try {
      const res = await fetch("/api/setup/watch-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "youtube",
          creator_name: ch.channel,
          channel_id: null,
          subscriber_count: ch.channelSubscribers ?? null,
        }),
      });
      if (!res.ok) throw new Error("Failed to add");
      const entry = await res.json();
      setWatchList((prev) => [entry, ...prev]);
    } catch {
      // silent
    } finally {
      setAdding((prev) => {
        const next = new Set(prev);
        next.delete(ch.channel);
        return next;
      });
    }
  }

  async function handleRemove(id: number) {
    setWatchList((prev) => prev.filter((w) => w.id !== id));
    try {
      await fetch(`/api/setup/watch-list/${id}`, { method: "DELETE" });
    } catch {
      fetchList();
    }
  }

  const watchedNames = new Set(watchList.map((w) => w.creator_name));

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">05 · Config</span>
          <span className="h-px flex-1 bg-border max-w-[80px]" />
        </div>
        <h1 className="font-display text-[28px] font-medium text-foreground tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Manage your watch list and preferences.
        </p>
      </div>

      {/* Watch List section */}
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-lg font-medium text-foreground mb-1 tracking-tight">Watch List</h2>
          <p className="text-sm text-muted-foreground">
            Channels you monitor for outlier content. Search by keyword to discover channels.
          </p>
        </div>

        {/* Search */}
        <div className="flex gap-2">
          <Input
            placeholder="Search keyword to find channels..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="h-10 flex-1 bg-card border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground/30"
          />
          <Button
            onClick={handleSearch}
            disabled={!searchInput.trim() || searching}
            className="h-10 px-5 bg-foreground hover:bg-foreground/90 text-background font-medium disabled:opacity-40 shrink-0"
          >
            {searching ? "Searching..." : "Search"}
          </Button>
        </div>

        {searchError && (
          <div className="rounded-md bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300">
            {searchError}
          </div>
        )}

        {/* Search results */}
        {foundChannels.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
              Channels found
            </p>
            {foundChannels.map((ch, i) => {
              const alreadyAdded = watchedNames.has(ch.channel) || adding.has(ch.channel);
              return (
                <Card
                  key={i}
                  className="bg-card border border-border"
                >
                  <CardContent className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {ch.channel}
                      </p>
                      {ch.channelSubscribers && (
                        <p className="text-xs text-muted-foreground">
                          {ch.channelSubscribers} subscribers
                        </p>
                      )}
                    </div>
                    <Button
                      onClick={() => handleAdd(ch)}
                      disabled={alreadyAdded}
                      className={`h-7 px-3 text-xs font-medium shrink-0 border-0 ${
                        alreadyAdded
                          ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25 cursor-default"
                          : "bg-foreground hover:bg-foreground/90 text-background"
                      }`}
                    >
                      {alreadyAdded ? "Added" : "+ Add"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Current watch list */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
              Your watch list
            </p>
            <Badge
              variant="secondary"
              className="font-mono text-[10px] uppercase tracking-wide bg-muted text-muted-foreground ring-1 ring-inset ring-border"
            >
              {watchList.length} channel{watchList.length !== 1 ? "s" : ""}
            </Badge>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-md bg-muted animate-pulse"
                  style={{ opacity: 1 - i * 0.25 }}
                />
              ))}
            </div>
          ) : watchList.length === 0 ? (
            <Card className="bg-card border border-border">
              <CardContent className="py-10 text-center">
                <p className="text-muted-foreground text-sm">
                  No channels yet. Search above to add some.
                </p>
              </CardContent>
            </Card>
          ) : (
            watchList.map((entry) => (
              <Card
                key={entry.id}
                className="bg-card border border-border"
              >
                <CardContent className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {entry.creator_name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-muted-foreground">
                        {entry.platform}
                      </span>
                      {entry.subscriber_count && (
                        <span className="text-[11px] text-muted-foreground">
                          {entry.subscriber_count} subscribers
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemove(entry.id)}
                    className="text-xs text-muted-foreground hover:text-red-600 transition-colors shrink-0"
                  >
                    Remove
                  </button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* API usage dashboard links */}
      <ApiUsageLinks />

      {/* Script Generator Prompt section */}
      <ScriptPromptEditor />
    </div>
  );
}
