import { NextRequest, NextResponse } from 'next/server'
import { discoverFeed } from '@/lib/services/youtube'
import {
  AI_KEYWORDS_BY_ANGLE,
  ANGLES,
  KEYWORDS_PER_ANGLE_DISCOVER,
  type AIAngle,
} from '@/lib/ai-keywords'

function getPublishedAfter(window: string): string {
  const d = new Date()
  if (window === '30d') d.setDate(d.getDate() - 30)
  else d.setDate(d.getDate() - 7)
  return d.toISOString()
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const angle: AIAngle | 'all' = body.angle ?? 'all'
    const window: '7d' | '30d' = body.window ?? '7d'
    const limit: number = Math.min(body.limit ?? 50, 100)

    const targetAngles: AIAngle[] = angle === 'all' ? ANGLES : [angle]

    // Build the keyword list — capped per angle to manage YouTube API quota
    const keywordsPerAngle = angle === 'all' ? KEYWORDS_PER_ANGLE_DISCOVER : 5
    const keywordsByAngle = targetAngles.flatMap(a =>
      AI_KEYWORDS_BY_ANGLE[a].slice(0, keywordsPerAngle).map(keyword => ({ keyword, angle: a }))
    )

    const publishedAfter = getPublishedAfter(window)
    const videos = await discoverFeed(keywordsByAngle, publishedAfter)

    const topVideos = videos.slice(0, limit)

    const angleCounts = ANGLES.reduce<Record<string, number>>((acc, a) => {
      acc[a] = topVideos.filter(v => v.angle === a).length
      return acc
    }, {})

    return NextResponse.json({ videos: topVideos, angleCounts })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/discover/feed]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
