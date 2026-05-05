import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const status = request.nextUrl.searchParams.get('status')

    let query = supabase
      .from('content_ideas')
      .select('*')
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/ideas]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      source_platform,
      source_video_id,
      source_url,
      title,
      channel_name,
      outlier_score,
      format,
      status,
      video_views,
      channel_subscribers,
    } = body

    const { data, error } = await supabase
      .from('content_ideas')
      .insert({
        source: source_platform,
        source_platform,
        source_video_id,
        source_url,
        title,
        channel_name,
        outlier_score,
        format,
        status,
        video_views: video_views ?? null,
        channel_subscribers: channel_subscribers ?? null,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[POST /api/ideas]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
