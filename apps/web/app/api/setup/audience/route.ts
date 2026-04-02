import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('audience_profile')
      .select('*')
      .limit(1)
      .maybeSingle()

    if (error) throw error

    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/setup/audience]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { who_are_they, their_pain, keywords, desired_action, page_hypothesis } = body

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
        .update({ who_are_they, their_pain, keywords, desired_action, page_hypothesis })
        .eq('id', existing.id)
        .select()
        .single()

      if (error) throw error
      result = data
    } else {
      const { data, error } = await supabase
        .from('audience_profile')
        .insert({ who_are_they, their_pain, keywords, desired_action, page_hypothesis })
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
