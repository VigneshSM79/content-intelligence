import { NextRequest, NextResponse } from 'next/server'
import { analyzeKeyword } from '@/lib/services/youtube'

export async function POST(req: NextRequest) {
  try {
    const { keyword, maxResults, publishedAfter, minSubscribers, maxSubscribers, shortsPageToken, longformPageToken } = await req.json()
    if (!keyword || typeof keyword !== 'string') {
      return NextResponse.json({ error: 'keyword is required' }, { status: 400 })
    }
    const result = await analyzeKeyword(keyword, { maxResults, publishedAfter, minSubscribers, maxSubscribers, shortsPageToken, longformPageToken })
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/youtube/analyze]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
