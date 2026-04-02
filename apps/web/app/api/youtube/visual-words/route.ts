import { NextRequest, NextResponse } from 'next/server'
import { findVisualWords } from '@/lib/services/youtube'

export async function POST(req: NextRequest) {
  try {
    const { keyword, synonyms } = await req.json()
    if (!keyword || typeof keyword !== 'string') {
      return NextResponse.json({ error: 'keyword is required' }, { status: 400 })
    }
    const result = await findVisualWords(keyword, synonyms)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/youtube/visual-words]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
