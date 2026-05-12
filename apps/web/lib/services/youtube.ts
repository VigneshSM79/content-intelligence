import { google } from 'googleapis'
import { calculateOutlierScore, type VideoResult } from '@ai-signal/shared'

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

function getYoutubeClient() {
  const apiKey = process.env.YOUTUBE_API_KEY
  if (!apiKey) {
    throw new Error(
      'YOUTUBE_API_KEY is not set. Add it to your .env file. ' +
      'Get one at https://console.cloud.google.com/apis/library/youtube.googleapis.com'
    )
  }
  return google.youtube({ version: 'v3', auth: apiKey })
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

type RawVideo = {
  videoId: string
  title: string
  channelTitle: string
  channelId: string
  publishedAt: string
  viewCount: number
  likeCount: number
  commentCount: number
  duration: string
  thumbnail: string
}

async function searchVideos(
  keyword: string,
  opts: {
    maxResults?: number
    order?: 'viewCount' | 'date' | 'relevance'
    videoDuration?: 'any' | 'short' | 'medium' | 'long'
    publishedAfter?: string
    pageToken?: string
  } = {}
): Promise<{ videos: RawVideo[]; nextPageToken?: string }> {
  const youtube = getYoutubeClient()
  const { maxResults = 20, order = 'viewCount', videoDuration = 'any', publishedAfter, pageToken } = opts

  const searchParams: Parameters<typeof youtube.search.list>[0] = {
    q: keyword,
    part: ['id', 'snippet'],
    maxResults,
    type: ['video'],
    order,
  }
  if (videoDuration !== 'any') {
    searchParams.videoDuration = videoDuration
  }
  if (publishedAfter) {
    searchParams.publishedAfter = publishedAfter
  }
  if (pageToken) {
    searchParams.pageToken = pageToken
  }

  const searchRes = await youtube.search.list(searchParams)
  const items = searchRes.data.items ?? []
  const nextPageToken = searchRes.data.nextPageToken ?? undefined
  const videoIds = items
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id))

  if (videoIds.length === 0) return { videos: [], nextPageToken }

  const videosRes = await youtube.videos.list({
    part: ['statistics', 'snippet', 'contentDetails'],
    id: videoIds,
  })

  const results: RawVideo[] = []
  for (const video of videosRes.data.items ?? []) {
    const stats = video.statistics ?? {}
    const snippet = video.snippet ?? {}
    results.push({
      videoId: video.id!,
      title: snippet.title ?? '',
      channelTitle: snippet.channelTitle ?? '',
      channelId: snippet.channelId ?? '',
      publishedAt: (snippet.publishedAt ?? '').slice(0, 10),
      viewCount: parseInt(stats.viewCount ?? '0', 10),
      likeCount: parseInt(stats.likeCount ?? '0', 10),
      commentCount: parseInt(stats.commentCount ?? '0', 10),
      duration: video.contentDetails?.duration ?? '',
      thumbnail: snippet.thumbnails?.high?.url ?? snippet.thumbnails?.default?.url ?? '',
    })
  }

  return { videos: results.sort((a, b) => b.viewCount - a.viewCount), nextPageToken }
}

async function getChannelSubscribers(channelIds: string[]): Promise<Record<string, number>> {
  const youtube = getYoutubeClient()
  const unique = [...new Set(channelIds)]
  const stats: Record<string, number> = {}

  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50)
    const res = await youtube.channels.list({
      part: ['statistics'],
      id: batch,
    })
    for (const item of res.data.items ?? []) {
      stats[item.id!] = parseInt(item.statistics?.subscriberCount ?? '0', 10)
    }
  }

  return stats
}

function enrichWithOutlierScores(
  videos: RawVideo[],
  subscriberMap: Record<string, number>
): VideoResult[] {
  return videos.map((v) => {
    const subscribers = subscriberMap[v.channelId] ?? 0
    const outlier = calculateOutlierScore(v.viewCount, subscribers)
    return {
      id: v.videoId,
      title: v.title,
      channelTitle: v.channelTitle,
      channelId: v.channelId,
      publishedAt: v.publishedAt,
      viewCount: v.viewCount,
      likeCount: v.likeCount,
      commentCount: v.commentCount,
      subscriberCount: subscribers,
      duration: v.duration,
      thumbnail: v.thumbnail,
      outlier,
    }
  })
}

function getDensityLabel(avgViews: number): string {
  if (avgViews > 500_000) return 'BROAD — entertainment territory'
  if (avgViews > 50_000) return 'NARROW — informational territory'
  return 'NICHE — technical/tool territory'
}

function formatVideos(videos: VideoResult[], limit = 50) {
  return videos.slice(0, limit).map((v, i) => ({
    rank: i + 1,
    videoId: v.id,
    title: v.title,
    channel: v.channelTitle,
    channelSubscribers: v.subscriberCount.toLocaleString(),
    subscriberCount: v.subscriberCount,
    views: v.viewCount.toLocaleString(),
    viewCount: v.viewCount,
    outlierScore: formatOutlierLabel(v.outlier.score, v.outlier.tier),
    published: v.publishedAt,
    url: `https://youtube.com/watch?v=${v.id}`,
    thumbnail: v.thumbnail,
  }))
}

function formatOutlierLabel(score: number, tier: string): string {
  const rounded = Math.round(score * 10) / 10
  if (tier === 'MASSIVE') return `${rounded}x ★★★ MASSIVE`
  if (tier === 'STRONG') return `${rounded}x ★★ STRONG`
  if (tier === 'OUTLIER') return `${rounded}x ★ OUTLIER`
  return `${rounded}x`
}

function now(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ')
}

// ---------------------------------------------------------------------------
// 1. analyze
// ---------------------------------------------------------------------------

export async function analyzeKeyword(
  keyword: string,
  opts: {
    maxResults?: number
    publishedAfter?: string
    minSubscribers?: number
    maxSubscribers?: number
    shortsPageToken?: string
    longformPageToken?: string
  } = {}
) {
  const { maxResults = 50, publishedAfter, minSubscribers, maxSubscribers, shortsPageToken, longformPageToken } = opts

  const [shortsResult, longformResult] = await Promise.all([
    searchVideos(keyword, { maxResults, videoDuration: 'short', publishedAfter, pageToken: shortsPageToken }),
    searchVideos(keyword, { maxResults, videoDuration: 'medium', publishedAfter, pageToken: longformPageToken }),
  ])

  const shortsRaw = shortsResult.videos
  const longformRaw = longformResult.videos
  const nextShortsPageToken = shortsResult.nextPageToken
  const nextLongformPageToken = longformResult.nextPageToken

  async function buildSection(label: string, key: string, raw: RawVideo[]) {
    if (raw.length === 0) return { [key]: { error: `No ${label} results found` } }

    const channelIds = raw.map((v) => v.channelId)
    const subMap = await getChannelSubscribers(channelIds)

    let videos = enrichWithOutlierScores(raw, subMap)

    // Apply subscriber range filters if provided
    if (minSubscribers !== undefined) {
      videos = videos.filter((v) => v.subscriberCount >= minSubscribers)
    }
    if (maxSubscribers !== undefined) {
      videos = videos.filter((v) => v.subscriberCount <= maxSubscribers)
    }

    const views = videos.map((v) => v.viewCount)
    const avgViews = views.length > 0 ? Math.floor(views.reduce((a, b) => a + b, 0) / views.length) : 0
    const topViews = views[0] ?? 0
    const outlierCount = videos.filter((v) => v.outlier.score >= 2).length

    return {
      [key]: {
        format: label,
        summary: {
          topVideoViews: topViews.toLocaleString(),
          avgViews: avgViews.toLocaleString(),
          audienceDensity: getDensityLabel(avgViews),
          genuineOutliersFound: outlierCount,
        },
        top10: formatVideos(videos, maxResults),
      },
    }
  }

  const [shortsSection, longformSection] = await Promise.all([
    buildSection('Shorts (under 4 min)', 'shorts', shortsRaw),
    buildSection('Long-form (4-20 min)', 'longform', longformRaw),
  ])

  return {
    keyword,
    analyzedAt: now(),
    shortsNextPageToken: nextShortsPageToken,
    longformNextPageToken: nextLongformPageToken,
    ...shortsSection,
    ...longformSection,
  }
}

// ---------------------------------------------------------------------------
// 2. visual-words
// ---------------------------------------------------------------------------

export async function findVisualWords(baseKeyword: string, synonyms: string[] = []) {
  const allWords = [baseKeyword, ...synonyms]

  const wordResults = await Promise.all(
    allWords.map(async (word) => {
      const { videos: raw } = await searchVideos(word, { maxResults: 5, order: 'viewCount' })
      if (raw.length === 0) return null

      const views = raw.map((v) => v.viewCount)
      const topViews = views[0]
      const avgViews = Math.floor(views.reduce((a, b) => a + b, 0) / views.length)
      const visualScore = avgViews > 0 ? Math.round((topViews / avgViews) * 10) / 10 : 0

      return {
        keyword: word,
        topVideoViews: topViews.toLocaleString(),
        avgViewsTop5: avgViews.toLocaleString(),
        visualWordScore: visualScore,
        verdict: visualScore >= 5 ? 'STRONG' : visualScore >= 2 ? 'MODERATE' : 'WEAK',
        topVideo: {
          title: raw[0].title,
          channel: raw[0].channelTitle,
          url: `https://youtube.com/watch?v=${raw[0].videoId}`,
          thumbnail: raw[0].thumbnail,
        },
      }
    })
  )

  const results = wordResults
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => b.visualWordScore - a.visualWordScore)
    .map((r) => ({ ...r, visualWordScore: `${r.visualWordScore}x` }))

  return {
    baseKeyword,
    analyzedAt: now(),
    analysis: results,
    recommendation: results[0]?.keyword ?? null,
    reason: results[0]
      ? `'${results[0].keyword}' score: ${results[0].visualWordScore} — low search, high click-through.`
      : null,
  }
}

// ---------------------------------------------------------------------------
// 3. trending
// ---------------------------------------------------------------------------

export async function getTrending(keyword: string) {
  const [shortsResult, longformResult] = await Promise.all([
    searchVideos(keyword, { maxResults: 10, order: 'date', videoDuration: 'short' }),
    searchVideos(keyword, { maxResults: 10, order: 'date', videoDuration: 'medium' }),
  ])

  const fmt = (v: RawVideo) => ({
    title: v.title,
    channel: v.channelTitle,
    views: v.viewCount.toLocaleString(),
    published: v.publishedAt,
    url: `https://youtube.com/watch?v=${v.videoId}`,
    thumbnail: v.thumbnail,
  })

  return {
    keyword,
    analyzedAt: now(),
    trendingShorts: shortsResult.videos.map(fmt),
    trendingLongform: longformResult.videos.map(fmt),
  }
}

// ---------------------------------------------------------------------------
// 4. journey
// ---------------------------------------------------------------------------

export async function mapAudienceJourney(topic: string) {
  const stageQueries = [
    { label: 'Stage 1 — Broad (feels something is wrong)', query: `why cant i stop using my phone` },
    { label: 'Stage 2 — Aware (knows they have a problem)', query: `how to overcome ${topic}` },
    { label: 'Stage 3 — Active (trying to fix it)', query: `how to do digital detox` },
    { label: 'Stage 4 — Expert (looking for tools / your app buyers)', query: `best app to reduce ${topic}` },
  ]

  const stageResults = await Promise.all(
    stageQueries.map(({ query }) => searchVideos(query, { maxResults: 5 }))
  )

  const journey = stageQueries
    .map(({ label, query }, i) => {
      const videos = stageResults[i].videos
      if (videos.length === 0) return null
      const avg = Math.floor(videos.reduce((s, v) => s + v.viewCount, 0) / videos.length)
      const top = videos[0]
      return {
        stage: label,
        searchQuery: query,
        avgViews: avg,
        avgViewsDisplay: avg.toLocaleString(),
        topVideo: {
          title: top.title,
          views: top.viewCount.toLocaleString(),
          url: `https://youtube.com/watch?v=${top.videoId}`,
          thumbnail: top.thumbnail,
        },
      }
    })
    .filter((s): s is NonNullable<typeof s> => s !== null)

  for (let i = 1; i < journey.length; i++) {
    const prev = journey[i - 1].avgViews
    const curr = journey[i].avgViews
    const drop = prev > 0 ? Math.round((1 - curr / prev) * 100) : 0
    ;(journey[i] as Record<string, unknown>).dropOffFromPrevious = `${drop}%`
  }

  return {
    topic,
    analyzedAt: now(),
    journey,
    insight:
      'Stage 1 is the biggest audience. The NEW OPPORTUNITY format speaks to all 4 stages in one video.',
  }
}

// ---------------------------------------------------------------------------
// 5. shorts-search (for idea format research)
// ---------------------------------------------------------------------------

/** Parse ISO 8601 duration (e.g. "PT1M30S") to seconds */
function parseDurationSeconds(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!m) return 0
  return (parseInt(m[1] ?? '0') * 3600) + (parseInt(m[2] ?? '0') * 60) + parseInt(m[3] ?? '0')
}

export async function searchShortsForIdea(keywords: string[]) {
  const allRaw: RawVideo[] = []
  const seen = new Set<string>()

  // Last 60 days — we want recent formats, not stale ones
  const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()

  // #shorts biases toward actual Shorts; viewCount sort + publishedAfter = top performers recently
  const searchResults = await Promise.all(
    keywords.map((kw) =>
      searchVideos(`${kw} #shorts`, {
        maxResults: 20,
        order: 'viewCount',
        videoDuration: 'short',
        publishedAfter: sixtyDaysAgo,
      })
    )
  )

  for (const result of searchResults) {
    for (const video of result.videos) {
      // Actual Shorts only: ≤ 60 seconds
      if (parseDurationSeconds(video.duration) > 60) continue
      // Minimum 10K views — filter out noise
      if (video.viewCount < 10_000) continue
      if (!seen.has(video.videoId)) {
        seen.add(video.videoId)
        allRaw.push(video)
      }
    }
  }

  if (allRaw.length === 0) return { shorts: [], keywords }

  const subMap = await getChannelSubscribers(allRaw.map((v) => v.channelId))
  const enriched = enrichWithOutlierScores(allRaw, subMap)

  // Sort by outlier score — small channels with big hits = strongest format signal
  const sorted = enriched
    .sort((a, b) => b.outlier.score - a.outlier.score)
    .slice(0, 15)

  return {
    keywords,
    analyzedAt: now(),
    shorts: sorted.map((v, i) => ({
      rank: i + 1,
      videoId: v.id,
      title: v.title,
      channel: v.channelTitle,
      subscriberCount: v.subscriberCount,
      channelSubscribers: v.subscriberCount.toLocaleString(),
      viewCount: v.viewCount,
      views: v.viewCount.toLocaleString(),
      outlierScore: v.outlier.score,
      outlierTier: v.outlier.tier,
      outlierLabel: formatOutlierLabel(v.outlier.score, v.outlier.tier),
      published: v.publishedAt,
      url: `https://youtube.com/shorts/${v.id}`,
      thumbnail: v.thumbnail,
    })),
  }
}

// ---------------------------------------------------------------------------
// 6. outliers
// ---------------------------------------------------------------------------

export async function findOutliers(keyword: string) {
  const [shortsResult, longformResult] = await Promise.all([
    searchVideos(keyword, { maxResults: 20, videoDuration: 'short' }),
    searchVideos(keyword, { maxResults: 20, videoDuration: 'medium' }),
  ])

  const shortsRaw = shortsResult.videos
  const longformRaw = longformResult.videos

  async function buildOutliers(raw: RawVideo[]) {
    if (raw.length === 0) return []
    const subMap = await getChannelSubscribers(raw.map((v) => v.channelId))
    const enriched = enrichWithOutlierScores(raw, subMap)
    return enriched
      .filter((v) => v.outlier.score >= 2)
      .sort((a, b) => b.outlier.score - a.outlier.score)
  }

  const [shorts, longform] = await Promise.all([
    buildOutliers(shortsRaw),
    buildOutliers(longformRaw),
  ])

  return {
    keyword,
    analyzedAt: now(),
    shortsOutliers: formatVideos(shorts),
    longformOutliers: formatVideos(longform),
    note: "These videos broke out of their channel's gravity. Study their titles and thumbnails.",
  }
}

// ---------------------------------------------------------------------------
// 7. discoverFeed — multi-keyword search for the AI Discover feed
// ---------------------------------------------------------------------------

export type DiscoverVideo = {
  videoId: string
  title: string
  channel: string
  channelSubscribers: string
  subscriberCount: number
  views: string
  viewCount: number
  outlierScore: string
  outlierScoreNum: number
  published: string
  url: string
  thumbnail: string
  angle: string
  format: 'short' | 'longform'
}

export async function discoverFeed(
  keywordsByAngle: Array<{ keyword: string; angle: string }>,
  publishedAfter: string
): Promise<DiscoverVideo[]> {
  // Search all keywords in parallel
  const searchResults = await Promise.all(
    keywordsByAngle.map(({ keyword }) =>
      searchVideos(keyword, { maxResults: 10, publishedAfter }).catch(() => ({ videos: [], nextPageToken: undefined }))
    )
  )

  // Collect all raw videos, tagging each with its angle, deduping by videoId
  const seen = new Set<string>()
  const tagged: Array<RawVideo & { angle: string }> = []
  for (let i = 0; i < searchResults.length; i++) {
    const angle = keywordsByAngle[i].angle
    for (const video of searchResults[i].videos) {
      if (!seen.has(video.videoId)) {
        seen.add(video.videoId)
        tagged.push({ ...video, angle })
      }
    }
  }

  if (tagged.length === 0) return []

  // Single batch subscriber lookup for all unique channels
  const uniqueChannelIds = [...new Set(tagged.map(v => v.channelId))]
  const subMap = await getChannelSubscribers(uniqueChannelIds)

  // Enrich with outlier scores and sort descending
  return tagged
    .map(v => {
      const subscribers = subMap[v.channelId] ?? 0
      const outlier = calculateOutlierScore(v.viewCount, subscribers)
      return {
        videoId: v.videoId,
        title: v.title,
        channel: v.channelTitle,
        channelSubscribers: subscribers.toLocaleString(),
        subscriberCount: subscribers,
        views: v.viewCount.toLocaleString(),
        viewCount: v.viewCount,
        outlierScore: formatOutlierLabel(outlier.score, outlier.tier),
        outlierScoreNum: outlier.score,
        published: v.publishedAt,
        url: `https://youtube.com/watch?v=${v.videoId}`,
        thumbnail: v.thumbnail,
        angle: v.angle,
        format: (parseDurationSeconds(v.duration) <= 60 ? 'short' : 'longform') as 'short' | 'longform',
      }
    })
    .sort((a, b) => b.outlierScoreNum - a.outlierScoreNum)
}
