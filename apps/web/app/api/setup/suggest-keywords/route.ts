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

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY is not configured' },
        { status: 500 }
      )
    }

    const prompt = `Given a content creator whose audience is: ${who_are_they}, and whose main pain is: ${their_pain} — suggest 10 short YouTube search keywords they should research. Return ONLY a JSON array of strings, no explanation. Example: ["phone addiction", "dopamine detox"]`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`Anthropic API error ${response.status}: ${text}`)
    }

    const data = await response.json()
    const rawText: string =
      data?.content?.[0]?.type === 'text' ? data.content[0].text : ''

    // Extract the JSON array from the response text
    const match = rawText.match(/\[[\s\S]*\]/)
    if (!match) {
      throw new Error('Could not parse keyword array from Claude response')
    }

    const keywords: string[] = JSON.parse(match[0])

    return NextResponse.json({ keywords })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/setup/suggest-keywords]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
