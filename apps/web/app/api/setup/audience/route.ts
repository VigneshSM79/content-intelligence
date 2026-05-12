import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

const DEFAULT_HYPOTHESIS = "Help AI creators ship faster by surfacing what's working on YouTube this week across news, money, tutorials, and culture."

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('audience_profile')
      .select('*')
      .limit(1)
      .maybeSingle()

    if (error) throw error

    if (!data) {
      return NextResponse.json({ page_hypothesis: DEFAULT_HYPOTHESIS })
    }

    return NextResponse.json({
      ...data,
      page_hypothesis: data.page_hypothesis || DEFAULT_HYPOTHESIS,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/setup/audience]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Build updates from only the fields provided
    const allowedFields = ['who_are_they', 'their_pain', 'keywords', 'desired_action', 'page_hypothesis'] as const
    const updates: Record<string, unknown> = {}
    for (const field of allowedFields) {
      if (body[field] !== undefined) updates[field] = body[field]
    }

    // Check if a row already exists
    const { data: existing, error: fetchError } = await supabase
      .from('audience_profile')
      .select('id')
      .limit(1)
      .maybeSingle()

    if (fetchError) throw fetchError

    let result
    if (existing) {
      const { data, error } = await supabase
        .from('audience_profile')
        .update(updates)
        .eq('id', existing.id)
        .select()
        .single()

      if (error) throw error
      result = data
    } else {
      const { data, error } = await supabase
        .from('audience_profile')
        .insert(updates)
        .select()
        .single()

      if (error) throw error
      result = data
    }

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/setup/audience]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
