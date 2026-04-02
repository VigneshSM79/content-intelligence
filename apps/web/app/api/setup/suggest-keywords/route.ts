import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { who_are_they, their_pain } = body as {
      who_are_they: string
      their_pain: string
    }

    if (!who_are_they?.trim() || !their_pain?.trim()) {
      return NextResponse.json(
        { error: 'who_are_they and their_pain are required' },
        { status: 400 }
      )
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      )
    }

    const prompt = `Given a content creator whose audience is: ${who_are_they}, and whose main pain is: ${their_pain} — suggest 10 short YouTube search keywords they should research. Return ONLY a JSON array of strings, no explanation. Example: ["phone addiction", "dopamine detox"]`

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.0-flash-preview:generateContent?key=${apiKey}`,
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

    // Extract the JSON array from the response text
    const match = rawText.match(/\[[\s\S]*\]/)
    if (!match) {
      throw new Error('Could not parse keyword array from Gemini response')
    }

    const keywords: string[] = JSON.parse(match[0])

    return NextResponse.json({ keywords })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/setup/suggest-keywords]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
