import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { YoutubeTranscript } from "youtube-transcript";
import { google } from "googleapis";
import { DEFAULT_SCRIPT_SYSTEM_PROMPT } from "@/lib/script-prompt";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set");
}
const genAI = new GoogleGenerativeAI(apiKey ?? "");

// ---------------------------------------------------------------------------
// Route
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { videoId, title, channel, angle } = body;
  const userSystemPrompt: string | undefined =
    typeof body.systemPrompt === "string" && body.systemPrompt.trim().length > 100
      ? body.systemPrompt
      : undefined;
  const systemPrompt = userSystemPrompt ?? DEFAULT_SCRIPT_SYSTEM_PROMPT;

  if (!videoId || !title) {
    return NextResponse.json({ error: "videoId and title are required" }, { status: 400 });
  }

  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY is not set in .env.local" }, { status: 500 });
  }

  // Fetch transcript (best-effort — YouTube blocks scrapers sometimes)
  let transcriptText = "";
  let transcriptAvailable = false;
  let transcriptError: string | null = null;

  try {
    let items;
    try {
      items = await YoutubeTranscript.fetchTranscript(videoId, { lang: "en" });
    } catch {
      // Fall back to default lang (auto-generated, non-English, etc.)
      items = await YoutubeTranscript.fetchTranscript(videoId);
    }
    transcriptText = items.map(i => i.text).join(" ").slice(0, 12000); // ~3000 words
    transcriptAvailable = transcriptText.length > 100;
  } catch (err) {
    transcriptError = err instanceof Error ? err.message : "unknown";
    console.warn(`[script/generate] transcript fetch failed for ${videoId}:`, transcriptError);
  }

  // Fetch top comments (signal of audience opinion)
  type CommentInfo = { text: string; likes: number };
  let comments: CommentInfo[] = [];
  let commentsError: string | null = null;

  const youtubeApiKey = process.env.YOUTUBE_API_KEY;
  if (youtubeApiKey) {
    try {
      const youtube = google.youtube({ version: "v3", auth: youtubeApiKey });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res: any = await youtube.commentThreads.list({
        part: ["snippet"],
        videoId,
        order: "relevance",
        maxResults: 100,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const items: any[] = res?.data?.items ?? [];

      comments = items
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((item: any): CommentInfo | null => {
          const snippet = item?.snippet?.topLevelComment?.snippet;
          if (!snippet) return null;
          let text = String(snippet.textOriginal ?? "");
          text = text.replace(/https?:\/\/\S+/g, " ");          // strip URLs
          text = text.replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ""); // strip timestamps
          text = text.replace(/\s+/g, " ").trim();
          return { text, likes: Number(snippet.likeCount ?? 0) };
        })
        .filter((c): c is CommentInfo => c !== null && c.text.length >= 12 && c.likes >= 1)
        .slice(0, 30);
    } catch (err) {
      commentsError = err instanceof Error ? err.message : "unknown";
      console.warn(`[script/generate] comments fetch failed for ${videoId}:`, commentsError);
    }
  }

  const commentsBlock = comments.length > 0
    ? `\n\nTop audience comments (${comments.length} substantive comments, filtered for length and engagement). REMEMBER: cite these comment NUMBERS in the "What People Are Saying" section with [refs: X, Y, Z]:\n` +
      comments.map((c, i) => `${i + 1}. [${c.likes} likes] ${c.text}`).join("\n")
    : `\n\n(No substantive audience comments retrieved for this video.)`;

  const transcriptBlock = transcriptAvailable
    ? `Transcript:\n${transcriptText}`
    : `Note: No transcript available for this video. Generate a script based on the title, what's likely covered in this AI topic, and the audience comments below.`;

  const userMessage = `Video: "${title}" by ${channel} (angle: ${angle})\n\n${transcriptBlock}${commentsBlock}\n\nGenerate the 60-second short-form script following the system instructions exactly. Use the comments to inform the TENSION and PIVOT sections, and fill in the "What People Are Saying" section at the end — every bullet there must end with [refs: ...] citing the comment numbers above.`;

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 16384,
      },
    });

    const result = await model.generateContent(userMessage);

    let script = "";
    try {
      script = result.response.text();
    } catch (e) {
      console.error("[script/generate] response.text() threw:", e);
    }

    // Diagnostics
    const candidate = result.response.candidates?.[0];
    const finishReason = candidate?.finishReason ?? "unknown";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const usage: any = (result.response as any).usageMetadata ?? {};
    console.log(
      `[script/generate] finishReason=${finishReason} ` +
      `prompt=${usage.promptTokenCount ?? "?"} ` +
      `output=${usage.candidatesTokenCount ?? "?"} ` +
      `thinking=${usage.thoughtsTokenCount ?? "?"} ` +
      `total=${usage.totalTokenCount ?? "?"} ` +
      `scriptLen=${script.length} ` +
      `usingCustomPrompt=${userSystemPrompt ? "yes" : "no"}`
    );

    if (!script || script.length < 50) {
      return NextResponse.json({
        error: `Empty model output. finishReason=${finishReason}. ` +
               `Output may have been truncated — try regenerating.`,
        transcriptAvailable,
        transcriptError,
        commentCount: comments.length,
        commentsError,
        comments,
        finishReason,
      }, { status: 500 });
    }

    return NextResponse.json({
      script,
      transcriptAvailable,
      transcriptError,
      commentCount: comments.length,
      commentsError,
      comments,
      finishReason,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("[script/generate] Gemini call failed:", msg);
    return NextResponse.json({
      error: msg,
      transcriptAvailable,
      transcriptError,
      commentCount: comments.length,
      commentsError,
      comments,
    }, { status: 500 });
  }
}
