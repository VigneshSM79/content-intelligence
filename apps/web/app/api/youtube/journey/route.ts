import { NextRequest, NextResponse } from 'next/server'
import { mapAudienceJourney } from '@/lib/services/youtube'

export async function POST(req: NextRequest) {
  try {
    const { keyword } = await req.json()
    if (!keyword || typeof keyword !== 'string') {
      return NextResponse.json({ error: 'keyword is required' }, { status: 400 })
    }
    const result = await mapAudienceJourney(keyword)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/youtube/journey]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
