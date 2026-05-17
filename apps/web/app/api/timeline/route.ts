import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'
import { ANGLES, type AIAngle } from '@/lib/ai-keywords'
import type { DiscoverVideo } from '@/lib/services/youtube'

// GET /api/timeline?date=YYYY-MM-DD&window=7d|30d
// Returns the feed snapshot captured for that date, in the same shape as /api/discover/feed.
export async function GET(req: NextRequest) {
  try {
    const date = req.nextUrl.searchParams.get('date')
    const window = (req.nextUrl.searchParams.get('window') ?? '7d') as '7d' | '30d'
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'date=YYYY-MM-DD required' }, { status: 400 })
    }
    if (window !== '7d' && window !== '30d') {
      return NextResponse.json({ error: 'window must be 7d or 30d' }, { status: 400 })
    }

    const { data: snap, error: snapErr } = await supabase
      .from('feed_snapshots')
      .select('id, snapshot_date, time_window, video_count, created_at')
      .eq('snapshot_date', date)
      .eq('angle', 'all')
      .eq('time_window', window)
      .maybeSingle()
    if (snapErr) throw new Error(snapErr.message ?? JSON.stringify(snapErr))
    if (!snap) {
      return NextResponse.json({ videos: [], angleCounts: {}, snapshot: null })
    }

    const { data: rows, error: rowsErr } = await supabase
      .from('feed_snapshot_videos')
      .select('*')
      .eq('snapshot_id', snap.id)
      .order('rank', { ascending: true })
    if (rowsErr) throw new Error(rowsErr.message ?? JSON.stringify(rowsErr))

    const videos: DiscoverVideo[] = (rows ?? []).map(r => ({
      videoId: r.video_id,
      title: r.title,
      channel: r.channel,
      channelSubscribers: r.channel_subscribers,
      subscriberCount: r.subscriber_count,
      views: r.views,
      viewCount: r.view_count,
      outlierScore: r.outlier_score,
      outlierScoreNum: r.outlier_score_num,
      published: r.published,
      url: r.url,
      thumbnail: r.thumbnail ?? '',
      angle: r.angle,
      format: r.format,
    }))

    const angleCounts = ANGLES.reduce<Record<AIAngle, number>>((acc, a) => {
      acc[a] = videos.filter(v => v.angle === a).length
      return acc
    }, {} as Record<AIAngle, number>)

    return NextResponse.json({
      videos,
      angleCounts,
      snapshot: { date: snap.snapshot_date, window: snap.time_window, createdAt: snap.created_at },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/timeline]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
