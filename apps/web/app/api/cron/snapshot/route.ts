import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db'
import { discoverFeed, type DiscoverVideo } from '@/lib/services/youtube'
import {
  AI_KEYWORDS_BY_ANGLE,
  ANGLES,
  KEYWORDS_PER_ANGLE_DISCOVER,
} from '@/lib/ai-keywords'

// Vercel cron handlers can run longer than the default 10s on Hobby
export const maxDuration = 60

type WindowKey = '7d' | '30d'
const WINDOWS: WindowKey[] = ['7d', '30d']
const SNAPSHOT_LIMIT = 50

function publishedAfter(window: WindowKey): string {
  const d = new Date()
  d.setDate(d.getDate() - (window === '30d' ? 30 : 7))
  return d.toISOString()
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10) // YYYY-MM-DD
}

async function snapshotOne(
  date: string,
  window: WindowKey
): Promise<{ window: WindowKey; videoCount: number }> {
  const keywordsByAngle = ANGLES.flatMap(a =>
    AI_KEYWORDS_BY_ANGLE[a].slice(0, KEYWORDS_PER_ANGLE_DISCOVER).map(keyword => ({ keyword, angle: a }))
  )

  const videos = await discoverFeed(keywordsByAngle, publishedAfter(window))
  const top: DiscoverVideo[] = videos.slice(0, SNAPSHOT_LIMIT)

  // Upsert the parent snapshot row (idempotent on re-run)
  const { data: snap, error: snapErr } = await supabase
    .from('feed_snapshots')
    .upsert(
      { snapshot_date: date, angle: 'all', time_window: window, video_count: top.length },
      { onConflict: 'snapshot_date,angle,time_window' }
    )
    .select('id')
    .single()
  if (snapErr) throw new Error(`upsert feed_snapshots: ${snapErr.message}`)

  // Clear any prior child rows for this snapshot (in case of partial earlier run)
  const { error: delErr } = await supabase
    .from('feed_snapshot_videos')
    .delete()
    .eq('snapshot_id', snap.id)
  if (delErr) throw new Error(`clear feed_snapshot_videos: ${delErr.message}`)

  const rows = top.map((v, i) => ({
    snapshot_id: snap.id,
    rank: i,
    video_id: v.videoId,
    title: v.title,
    channel: v.channel,
    subscriber_count: v.subscriberCount,
    channel_subscribers: v.channelSubscribers,
    view_count: v.viewCount,
    views: v.views,
    outlier_score_num: v.outlierScoreNum,
    outlier_score: v.outlierScore,
    published: v.published,
    url: v.url,
    thumbnail: v.thumbnail,
    angle: v.angle,
    format: v.format,
  }))

  if (rows.length > 0) {
    const { error: insErr } = await supabase.from('feed_snapshot_videos').insert(rows)
    if (insErr) throw new Error(`insert feed_snapshot_videos: ${insErr.message}`)
  }

  return { window, videoCount: top.length }
}

export async function GET(req: NextRequest) {
  // Vercel Cron sends Authorization: Bearer <CRON_SECRET>
  const secret = process.env.CRON_SECRET
  if (secret) {
    const auth = req.headers.get('authorization')
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
  }

  const date = todayUtc()
  const startedAt = Date.now()
  const results: Array<{ window: WindowKey; videoCount: number }> = []

  try {
    for (const window of WINDOWS) {
      results.push(await snapshotOne(date, window))
    }
    return NextResponse.json({
      ok: true,
      date,
      results,
      durationMs: Date.now() - startedAt,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[GET /api/cron/snapshot]', err)
    return NextResponse.json(
      { ok: false, date, error: message, results, durationMs: Date.now() - startedAt },
      { status: 500 }
    )
  }
}
