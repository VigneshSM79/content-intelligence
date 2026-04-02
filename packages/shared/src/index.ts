export type Platform = 'youtube' | 'instagram' | 'meta_ads'

export type OutlierTier = 'MASSIVE' | 'STRONG' | 'OUTLIER' | 'NORMAL'

export interface OutlierScore {
  score: number
  tier: OutlierTier
  views: number
  subscribers: number
}

export function calculateOutlierScore(views: number, subscribers: number): OutlierScore {
  const score = subscribers > 0 ? views / subscribers : 0
  let tier: OutlierTier = 'NORMAL'
  if (score >= 10) tier = 'MASSIVE'
  else if (score >= 5) tier = 'STRONG'
  else if (score >= 2) tier = 'OUTLIER'
  return { score, tier, views, subscribers }
}

export interface VideoResult {
  id: string
  title: string
  channelTitle: string
  channelId: string
  publishedAt: string
  viewCount: number
  likeCount: number
  commentCount: number
  subscriberCount: number
  duration: string
  outlier: OutlierScore
  thumbnail: string
}

export interface ResearchResult {
  id: number
  type: Platform
  keyword: string
  command: string
  data: unknown
  createdAt: string
}
