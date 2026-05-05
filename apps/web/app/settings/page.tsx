"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="text-sm text-gray-400 mt-1">
          Manage your watch list and preferences.
        </p>
      </div>

      {/* Watch List section */}
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white mb-1">Watch List</h2>
          <p className="text-sm text-gray-400">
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
            className="h-10 flex-1 bg-gray-900 border-white/[0.07] text-white placeholder:text-gray-500 focus-visible:ring-indigo-500"
          />
          <Button
            onClick={handleSearch}
            disabled={!searchInput.trim() || searching}
            className="h-10 px-5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-40 shrink-0"
          >
            {searching ? "Searching..." : "Search"}
          </Button>
        </div>

        {searchError && (
          <div className="rounded-lg bg-red-900/30 border border-red-800/50 px-4 py-3 text-sm text-red-400">
            {searchError}
          </div>
        )}

        {/* Search results */}
        {foundChannels.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
              Channels found
            </p>
            {foundChannels.map((ch, i) => {
              const alreadyAdded = watchedNames.has(ch.channel) || adding.has(ch.channel);
              return (
                <Card
                  key={i}
                  className="bg-gray-900 border-0 ring-1 ring-white/[0.07]"
                >
                  <CardContent className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {ch.channel}
                      </p>
                      {ch.channelSubscribers && (
                        <p className="text-xs text-gray-500">
                          {ch.channelSubscribers} subscribers
                        </p>
                      )}
                    </div>
                    <Button
                      onClick={() => handleAdd(ch)}
                      disabled={alreadyAdded}
                      className={`h-7 px-3 text-xs font-medium shrink-0 border-0 ${
                        alreadyAdded
                          ? "bg-emerald-900/40 text-emerald-400 cursor-default"
                          : "bg-indigo-600 hover:bg-indigo-500 text-white"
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
            <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
              Your watch list
            </p>
            <Badge
              variant="secondary"
              className="text-xs bg-gray-800 text-gray-400"
            >
              {watchList.length} channel{watchList.length !== 1 ? "s" : ""}
            </Badge>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-gray-900 animate-pulse"
                  style={{ opacity: 1 - i * 0.25 }}
                />
              ))}
            </div>
          ) : watchList.length === 0 ? (
            <Card className="bg-gray-900 border-0 ring-1 ring-white/[0.07]">
              <CardContent className="py-10 text-center">
                <p className="text-gray-500 text-sm">
                  No channels yet. Search above to add some.
                </p>
              </CardContent>
            </Card>
          ) : (
            watchList.map((entry) => (
              <Card
                key={entry.id}
                className="bg-gray-900 border-0 ring-1 ring-white/[0.07]"
              >
                <CardContent className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {entry.creator_name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-gray-500">
                        {entry.platform}
                      </span>
                      {entry.subscriber_count && (
                        <span className="text-[11px] text-gray-500">
                          {entry.subscriber_count} subscribers
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemove(entry.id)}
                    className="text-xs text-gray-600 hover:text-red-400 transition-colors shrink-0"
                  >
                    Remove
                  </button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
