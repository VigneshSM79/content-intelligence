"use client"

import { useState } from "react"

export type SaveState = "idle" | "saving" | "saved" | "error"

export function useSaveIdea() {
  const [states, setStates] = useState<Record<string, SaveState>>({})

  function getState(videoId: string): SaveState {
    return states[videoId] ?? "idle"
  }

  async function save(video: {
    videoId: string
    title: string
    channel: string
    url: string
    viewCount: number
    subscriberCount: number
    outlierScoreNum: number
    angle?: string
  }) {
    const id = video.videoId
    if (states[id] === "saved" || states[id] === "saving") return

    setStates(prev => ({ ...prev, [id]: "saving" }))

    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_platform: "youtube",
          source: "youtube",
          source_video_id: id,
          source_url: video.url,
          title: video.title,
          channel_name: video.channel,
          outlier_score: Math.round(video.outlierScoreNum * 10) / 10,
          format: video.url.includes("/shorts/") ? "short" : "longform",
          video_views: video.viewCount,
          channel_subscribers: video.subscriberCount,
          status: "saved",
          notes: video.angle ? `angle: ${video.angle}` : null,
        }),
      })
      if (!res.ok) throw new Error(`${res.status}`)
      setStates(prev => ({ ...prev, [id]: "saved" }))
    } catch {
      setStates(prev => ({ ...prev, [id]: "error" }))
      setTimeout(() => setStates(prev => ({ ...prev, [id]: "idle" })), 3000)
    }
  }

  return { getState, save }
}
