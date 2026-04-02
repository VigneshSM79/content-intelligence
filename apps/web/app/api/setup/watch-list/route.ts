import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('watch_list')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/setup/watch-list]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { platform, creator_name, channel_id, instagram_handle, subscriber_count } = body

    const { data, error } = await supabase
      .from('watch_list')
      .insert({ platform, creator_name, channel_id, instagram_handle, subscriber_count })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/setup/watch-list]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
