import { google } from 'googleapis'
import { calculateOutlierScore, type VideoResult } from '@ci/shared'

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
  } = {}
): Promise<RawVideo[]> {
  const youtube = getYoutubeClient()
  const { maxResults = 20, order = 'viewCount', videoDuration = 'any' } = opts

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

  const searchRes = await youtube.search.list(searchParams)
  const items = searchRes.data.items ?? []
  const videoIds = items
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id))

  if (videoIds.length === 0) return []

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

  return results.sort((a, b) => b.viewCount - a.viewCount)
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

function formatVideos(videos: VideoResult[], limit = 10) {
  return videos.slice(0, limit).map((v, i) => ({
    rank: i + 1,
    title: v.title,
    channel: v.channelTitle,
    channelSubscribers: v.subscriberCount.toLocaleString(),
    views: v.viewCount.toLocaleString(),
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

export async function analyzeKeyword(keyword: string) {
  const [shortsRaw, longformRaw] = await Promise.all([
    searchVideos(keyword, { maxResults: 15, videoDuration: 'short' }),
    searchVideos(keyword, { maxResults: 15, videoDuration: 'medium' }),
  ])

  async function buildSection(label: string, key: string, raw: RawVideo[]) {
    if (raw.length === 0) return { [key]: { error: `No ${label} results found` } }

    const channelIds = raw.map((v) => v.channelId)
    const subMap = await getChannelSubscribers(channelIds)
    const videos = enrichWithOutlierScores(raw, subMap)

    const views = videos.map((v) => v.viewCount)
    const avgViews = Math.floor(views.reduce((a, b) => a + b, 0) / views.length)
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
        top10: formatVideos(videos, 10),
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
      const raw = await searchVideos(word, { maxResults: 5, order: 'viewCount' })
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
  const [shorts, longform] = await Promise.all([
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
    trendingShorts: shorts.map(fmt),
    trendingLongform: longform.map(fmt),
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

  const stageVideos = await Promise.all(
    stageQueries.map(({ query }) => searchVideos(query, { maxResults: 5 }))
  )

  const journey = stageQueries
    .map(({ label, query }, i) => {
      const videos = stageVideos[i]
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
// 5. outliers
// ---------------------------------------------------------------------------

export async function findOutliers(keyword: string) {
  const [shortsRaw, longformRaw] = await Promise.all([
    searchVideos(keyword, { maxResults: 20, videoDuration: 'short' }),
    searchVideos(keyword, { maxResults: 20, videoDuration: 'medium' }),
  ])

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
