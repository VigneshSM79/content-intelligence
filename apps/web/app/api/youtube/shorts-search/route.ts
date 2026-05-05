import { NextRequest, NextResponse } from 'next/server'
import { searchShortsForIdea } from '@/lib/services/youtube'

async function extractKeywords(title: string): Promise<string[]> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured')
  }

  const prompt = `Extract 2-3 short YouTube search keywords from this video title. The keywords should capture the core topic so we can find similar short-form videos.

Title: "${title}"

Return ONLY a JSON array of strings, no explanation. Example: ["phone addiction", "dopamine detox", "screen time"]`

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  )

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Gemini API error ${response.status}: ${text}`)
  }

  const data = await response.json()
  const rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''

  const match = rawText.match(/\[[\s\S]*\]/)
  if (!match) {
    throw new Error('Could not parse keyword array from Gemini response')
  }

  return JSON.parse(match[0])
}

export async function POST(req: NextRequest) {
  try {
    const { title } = await req.json()
    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'title is required' }, { status: 400 })
    }

    const keywords = await extractKeywords(title)
    const result = await searchShortsForIdea(keywords)

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/youtube/shorts-search]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
