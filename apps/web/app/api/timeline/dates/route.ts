import { NextResponse } from 'next/server'
import { supabase } from '@/lib/db'

// GET /api/timeline/dates
// Returns the distinct dates that have snapshots, newest first.
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('feed_snapshots')
      .select('snapshot_date, time_window, video_count')
      .eq('angle', 'all')
      .order('snapshot_date', { ascending: false })
    if (error) throw new Error(error.message ?? JSON.stringify(error))

    // Collapse to { date, windows: ['7d', '30d'], totalVideos }
    const byDate = new Map<string, { date: string; windows: string[]; videoCount: number }>()
    for (const row of data ?? []) {
      const existing = byDate.get(row.snapshot_date)
      if (existing) {
        existing.windows.push(row.time_window)
        existing.videoCount += row.video_count
      } else {
        byDate.set(row.snapshot_date, {
          date: row.snapshot_date,
          windows: [row.time_window],
          videoCount: row.video_count,
        })
      }
    }

    return NextResponse.json({ dates: Array.from(byDate.values()) })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/timeline/dates]', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
