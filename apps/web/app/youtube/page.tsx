"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// ---------------------------------------------------------------------------
// Types matching the youtube service response shapes
// ---------------------------------------------------------------------------

interface FormattedVideo {
  rank?: number;
  title: string;
  channel: string;
  channelSubscribers?: string;
  views: string;
  outlierScore?: string;
  published?: string;
  url: string;
  thumbnail?: string;
}

interface AnalyzeSection {
  format: string;
  summary: {
    topVideoViews: string;
    avgViews: string;
    audienceDensity: string;
    genuineOutliersFound: number;
  };
  top10: FormattedVideo[];
}

interface AnalyzeResult {
  keyword: string;
  analyzedAt: string;
  shorts?: AnalyzeSection;
  longform?: AnalyzeSection;
}

interface OutliersResult {
  keyword: string;
  analyzedAt: string;
  shortsOutliers: FormattedVideo[];
  longformOutliers: FormattedVideo[];
  note?: string;
}

interface TrendingVideo {
  title: string;
  channel: string;
  views: string;
  published: string;
  url: string;
  thumbnail?: string;
}

interface TrendingResult {
  keyword: string;
  analyzedAt: string;
  trendingShorts: TrendingVideo[];
  trendingLongform: TrendingVideo[];
}

interface JourneyStage {
  stage: string;
  searchQuery: string;
  avgViews: number;
  avgViewsDisplay: string;
  topVideo: {
    title: string;
    views: string;
    url: string;
    thumbnail?: string;
  };
  dropOffFromPrevious?: string;
}

interface JourneyResult {
  topic: string;
  analyzedAt: string;
  journey: JourneyStage[];
  insight?: string;
}

interface VisualWordItem {
  keyword: string;
  topVideoViews: string;
  avgViewsTop5: string;
  visualWordScore: string;
  verdict: "STRONG" | "MODERATE" | "WEAK";
  topVideo: {
    title: string;
    channel: string;
    url: string;
    thumbnail?: string;
  };
}

interface VisualWordsResult {
  baseKeyword: string;
  analyzedAt: string;
  analysis: VisualWordItem[];
  recommendation: string | null;
  reason: string | null;
}

type TabId = "analyze" | "outliers" | "trending" | "journey" | "visual";

type TabResults = {
  analyze: AnalyzeResult | null;
  outliers: OutliersResult | null;
  trending: TrendingResult | null;
  journey: JourneyResult | null;
  visual: VisualWordsResult | null;
};

// ---------------------------------------------------------------------------
// Tab config
// ---------------------------------------------------------------------------

const TABS: { id: TabId; label: string; endpoint: string; description: string }[] = [
  {
    id: "analyze",
    label: "Analyze",
    endpoint: "/api/youtube/analyze",
    description: "Deep keyword analysis — search volume, top performers, content gaps.",
  },
  {
    id: "outliers",
    label: "Outliers",
    endpoint: "/api/youtube/outliers",
    description: "Videos massively outperforming their channel average.",
  },
  {
    id: "trending",
    label: "Trending",
    endpoint: "/api/youtube/trending",
    description: "What's gaining momentum right now on this topic.",
  },
  {
    id: "journey",
    label: "Journey",
    endpoint: "/api/youtube/journey",
    description: "Map the viewer journey — what they watch before and after.",
  },
  {
    id: "visual",
    label: "Visual Words",
    endpoint: "/api/youtube/visual-words",
    description: "High-performing title words and thumbnail copy patterns.",
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function daysAgo(dateStr: string): string {
  if (!dateStr) return "";
  const published = new Date(dateStr);
  const diff = Math.floor((Date.now() - published.getTime()) / (1000 * 60 * 60 * 24));
  if (diff === 0) return "Today";
  if (diff === 1) return "1 day ago";
  return `${diff} days ago`;
}

// ---------------------------------------------------------------------------
// Outlier score badge
// ---------------------------------------------------------------------------

function OutlierBadge({ score }: { score: string | undefined }) {
  if (!score) return null;
  const upper = score.toUpperCase();
  if (upper.includes("MASSIVE"))
    return (
      <span className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25">
        MASSIVE
      </span>
    );
  if (upper.includes("STRONG"))
    return (
      <span className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-500/25">
        STRONG
      </span>
    );
  if (upper.includes("OUTLIER"))
    return (
      <span className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/25">
        OUTLIER
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] font-semibold bg-muted text-muted-foreground ring-1 ring-inset ring-border">
      NORMAL
    </span>
  );
}

// ---------------------------------------------------------------------------
// Skeleton loader
// ---------------------------------------------------------------------------

function SkeletonCards() {
  return (
    <div className="space-y-3 mt-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="h-20 rounded-xl bg-muted animate-pulse"
          style={{ opacity: 1 - i * 0.2 }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty / Error states
// ---------------------------------------------------------------------------

function EmptyState({ message }: { message: string }) {
  return (
    <div className="mt-4 rounded-md bg-card ring-1 ring-inset ring-border px-6 py-12 text-center">
      <p className="text-muted-foreground text-base">{message}</p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mt-4 rounded-md bg-red-500/10 border border-red-500/30 px-4 py-3 text-base text-red-300">
      <strong>Error:</strong> {message}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Video card (shared by Analyze, Outliers, Trending)
// ---------------------------------------------------------------------------

interface VideoCardProps {
  video: FormattedVideo | TrendingVideo;
  showOutlier?: boolean;
  showDate?: boolean;
}

function VideoCard({ video, showOutlier = false, showDate = false }: VideoCardProps) {
  const fv = video as FormattedVideo;
  const tv = video as TrendingVideo;

  return (
    <Card className="bg-card border border-border hover:border-foreground/20 transition-colors">
      <CardContent className="p-4">
        <div className="flex flex-col gap-1.5 min-w-0">
          {/* Title */}
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground font-semibold text-base leading-snug hover:underline underline-offset-2 decoration-foreground/30 transition-colors line-clamp-2"
            style={{ minHeight: "44px", display: "flex", alignItems: "center" }}
          >
            {video.title}
          </a>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground/85">{video.channel}</span>

            {fv.channelSubscribers && (
              <span className="font-mono tabular-nums">{fv.channelSubscribers} subs</span>
            )}

            <span className="text-foreground/85 font-mono font-medium tabular-nums">{video.views} views</span>

            {showDate && tv.published && (
              <span className="text-muted-foreground">{daysAgo(tv.published)}</span>
            )}

            {showOutlier && fv.outlierScore && (
              <OutlierBadge score={fv.outlierScore} />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section header
// ---------------------------------------------------------------------------

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-mono text-[11px] font-semibold text-muted-foreground uppercase tracking-[0.12em]">{title}</h3>
      <Badge variant="secondary" className="bg-muted text-muted-foreground font-mono text-[10px] ring-1 ring-inset ring-border">
        {count}
      </Badge>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ANALYZE tab results
// ---------------------------------------------------------------------------

function AnalyzeResults({ data }: { data: AnalyzeResult }) {
  const sections = [
    { key: "shorts" as const, label: "Shorts / Under 4 min" },
    { key: "longform" as const, label: "Long-form / 4-20 min" },
  ];

  return (
    <div className="space-y-8 mt-4">
      {sections.map(({ key, label }) => {
        const section = data[key];
        if (!section) return null;
        if ("error" in section) {
          return (
            <div key={key}>
              <SectionHeader title={label} count={0} />
              <p className="text-muted-foreground text-sm">{(section as { error: string }).error}</p>
            </div>
          );
        }
        return (
          <div key={key}>
            <SectionHeader title={label} count={section.top10.length} />

            {/* Summary bar */}
            <div className="flex flex-wrap gap-3 mb-4">
              <div className="bg-muted rounded-lg px-3 py-2 text-xs">
                <div className="text-muted-foreground mb-0.5">Top video</div>
                <div className="text-foreground font-semibold font-mono tabular-nums">{section.summary.topVideoViews} views</div>
              </div>
              <div className="bg-muted rounded-lg px-3 py-2 text-xs">
                <div className="text-muted-foreground mb-0.5">Avg views</div>
                <div className="text-foreground font-semibold font-mono tabular-nums">{section.summary.avgViews}</div>
              </div>
              <div className="bg-muted rounded-lg px-3 py-2 text-xs">
                <div className="text-muted-foreground mb-0.5">Density</div>
                <div className="text-foreground font-semibold font-mono tabular-nums">{section.summary.audienceDensity}</div>
              </div>
              <div className="bg-muted rounded-lg px-3 py-2 text-xs">
                <div className="text-muted-foreground mb-0.5">Outliers found</div>
                <div className="text-emerald-300 font-semibold font-mono tabular-nums">{section.summary.genuineOutliersFound}</div>
              </div>
            </div>

            <div className="space-y-2">
              {section.top10.map((video, i) => (
                <VideoCard key={i} video={video} showOutlier />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// OUTLIERS tab results
// ---------------------------------------------------------------------------

function OutliersResults({ data }: { data: OutliersResult }) {
  const sections = [
    { key: "shortsOutliers" as const, label: "Shorts Outliers" },
    { key: "longformOutliers" as const, label: "Long-form Outliers" },
  ];

  return (
    <div className="space-y-8 mt-4">
      {data.note && (
        <p className="text-xs text-muted-foreground italic">{data.note}</p>
      )}
      {sections.map(({ key, label }) => {
        const videos = data[key];
        return (
          <div key={key}>
            <SectionHeader title={label} count={videos.length} />
            {videos.length === 0 ? (
              <p className="text-muted-foreground text-sm">No outliers found for this keyword.</p>
            ) : (
              <div className="space-y-2">
                {videos.map((video, i) => (
                  <VideoCard key={i} video={video} showOutlier />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TRENDING tab results
// ---------------------------------------------------------------------------

function TrendingResults({ data }: { data: TrendingResult }) {
  const sections = [
    { key: "trendingShorts" as const, label: "Trending Shorts" },
    { key: "trendingLongform" as const, label: "Trending Long-form" },
  ];

  return (
    <div className="space-y-8 mt-4">
      {sections.map(({ key, label }) => {
        const videos = data[key];
        return (
          <div key={key}>
            <SectionHeader title={label} count={videos.length} />
            {videos.length === 0 ? (
              <p className="text-muted-foreground text-sm">No trending videos found.</p>
            ) : (
              <div className="space-y-2">
                {videos.map((video, i) => (
                  <VideoCard key={i} video={video} showDate />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// JOURNEY tab results
// ---------------------------------------------------------------------------

function JourneyResults({ data }: { data: JourneyResult }) {
  return (
    <div className="space-y-4 mt-4">
      {data.insight && (
        <div className="rounded-md bg-foreground/[0.04] border border-border px-4 py-3 text-sm text-foreground/85">
          {data.insight}
        </div>
      )}

      {data.journey.map((stage, i) => (
        <div key={i} className="relative">
          {/* Drop-off connector */}
          {stage.dropOffFromPrevious && (
            <div className="flex items-center gap-2 mb-2 ml-4">
              <div className="w-px h-4 bg-border" />
              <span className="font-mono text-[10px] uppercase tracking-wide text-red-300 font-semibold">
                -{stage.dropOffFromPrevious} drop-off
              </span>
            </div>
          )}

          <Card className="bg-card border border-border">
            <CardContent className="p-4">
              {/* Stage label */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="font-mono text-[11px] font-semibold text-foreground uppercase tracking-[0.12em]">
                  {stage.stage}
                </span>
                <span className="font-mono text-xs text-muted-foreground shrink-0 tabular-nums">
                  avg {stage.avgViewsDisplay} views
                </span>
              </div>

              {/* Top video */}
              <a
                href={stage.topVideo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground font-medium text-base leading-snug hover:underline underline-offset-2 decoration-foreground/30 transition-colors line-clamp-2 block"
                style={{ minHeight: "44px" }}
              >
                {stage.topVideo.title}
              </a>
              <p className="text-sm text-muted-foreground mt-1">{stage.topVideo.views} views</p>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// VISUAL WORDS tab results
// ---------------------------------------------------------------------------

function VisualWordsResults({ data }: { data: VisualWordsResult }) {
  const verdictStyles = {
    STRONG: "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/25",
    MODERATE: "bg-amber-500/15 text-amber-300 ring-1 ring-inset ring-amber-500/25",
    WEAK: "bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/25",
  };

  const useIt = data.analysis.filter((w) => w.verdict === "STRONG" || w.verdict === "MODERATE");
  const avoid = data.analysis.filter((w) => w.verdict === "WEAK");

  return (
    <div className="space-y-6 mt-4">
      {data.reason && (
        <div className="rounded-md bg-foreground/[0.04] border border-border px-4 py-3 text-sm text-foreground/85">
          {data.reason}
        </div>
      )}

      {useIt.length > 0 && (
        <div>
          <SectionHeader title="Use These Words" count={useIt.length} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {useIt.map((item, i) => (
              <Card key={i} className="bg-card border border-emerald-500/30">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xl font-bold text-foreground">{item.keyword}</span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${verdictStyles[item.verdict]}`}
                    >
                      {item.verdict}
                    </span>
                  </div>
                  <div className="font-mono text-2xl font-bold text-emerald-300 mb-1 tabular-nums">
                    {item.visualWordScore}
                  </div>
                  <div className="text-xs text-muted-foreground">visual word score</div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Top: {item.topVideoViews} views · Avg top-5: {item.avgViewsTop5}
                  </div>
                  <a
                    href={item.topVideo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors line-clamp-1 block"
                    style={{ minHeight: "44px", display: "flex", alignItems: "center" }}
                  >
                    {item.topVideo.title}
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {avoid.length > 0 && (
        <div>
          <SectionHeader title="Avoid These Words" count={avoid.length} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {avoid.map((item, i) => (
              <Card key={i} className="bg-card border border-red-500/30 opacity-75">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xl font-bold text-muted-foreground line-through">
                      {item.keyword}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${verdictStyles[item.verdict]}`}
                    >
                      AVOID
                    </span>
                  </div>
                  <div className="font-mono text-2xl font-bold text-red-300 mb-1 tabular-nums">{item.visualWordScore}</div>
                  <div className="text-xs text-muted-foreground">visual word score</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function YouTubeResearchPage() {
  const [keyword, setKeyword] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("analyze");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<TabResults>({
    analyze: null,
    outliers: null,
    trending: null,
    journey: null,
    visual: null,
  });

  const currentTabConfig = TABS.find((t) => t.id === activeTab)!;

  function handleTabChange(value: string) {
    setActiveTab(value as TabId);
    setError(null);
    // Clear previous results for the new tab so it shows empty state
    setResults((prev) => ({ ...prev, [value]: null }));
  }

  async function runQuery() {
    if (!keyword.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(currentTabConfig.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: keyword.trim() }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`${res.status}: ${text}`);
      }

      const json = await res.json();
      setResults((prev) => ({ ...prev, [activeTab]: json }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") runQuery();
  }

  function renderTabResults(tabId: TabId) {
    if (loading) return <SkeletonCards />;
    if (error) return <ErrorState message={error} />;

    const data = results[tabId];
    if (data === null) {
      return (
        <EmptyState
          message={`Enter a keyword above and press Search to fetch ${currentTabConfig.label} results.`}
        />
      );
    }

    if (tabId === "analyze") return <AnalyzeResults data={data as AnalyzeResult} />;
    if (tabId === "outliers") return <OutliersResults data={data as OutliersResult} />;
    if (tabId === "trending") return <TrendingResults data={data as TrendingResult} />;
    if (tabId === "journey") return <JourneyResults data={data as JourneyResult} />;
    if (tabId === "visual") return <VisualWordsResults data={data as VisualWordsResult} />;
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky search bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">06 · Research</span>
            <span className="h-px flex-1 bg-border max-w-[80px]" />
          </div>
          <h1 className="font-display text-[22px] font-medium text-foreground mb-3 tracking-tight sm:text-[26px]">YouTube Research</h1>
          <div className="flex gap-2">
            <Input
              placeholder="Enter a keyword, e.g. phone addiction..."
              value={keyword}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setKeyword(e.target.value)}
              onKeyDown={handleKeyDown}
              className="h-11 text-base bg-card border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground/30 focus-visible:border-foreground/40 flex-1"
            />
            <Button
              onClick={runQuery}
              disabled={!keyword.trim() || loading}
              className="h-11 px-5 bg-foreground hover:bg-foreground/90 text-background border-0 text-base font-medium disabled:opacity-40 shrink-0"
            >
              {loading ? "Loading…" : "Search"}
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pb-16 sm:px-6 max-w-3xl mx-auto">
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          {/* Tab list — scrollable on mobile */}
          <div className="sticky top-[88px] z-10 bg-background/95 backdrop-blur-sm pt-3 pb-0">
            <TabsList className="bg-card ring-1 ring-inset ring-border h-10 w-full overflow-x-auto flex justify-start gap-0 rounded-md px-1">
              {TABS.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="font-mono text-[11px] uppercase tracking-wide px-3 h-8 whitespace-nowrap data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=inactive]:text-muted-foreground rounded shrink-0"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {TABS.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="mt-0">
              {/* Tab description */}
              <p className="text-sm text-muted-foreground mt-3 mb-1">{tab.description}</p>

              {/* Keyword chip when results are loaded */}
              {results[tab.id] !== null && !loading && !error && (
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-muted-foreground">Keyword:</span>
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/20">
                    {keyword}
                  </span>
                </div>
              )}

              {/* Results */}
              {renderTabResults(tab.id)}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
