import { YoutubeTranscript } from "youtube-transcript";

// Fireship "How AI works" — a popular AI channel, definitely has captions
const videoId = process.argv[2] ?? "ePZuawvkVlc";

async function run() {
  console.log(`Fetching transcript for: ${videoId}`);
  try {
    const items = await YoutubeTranscript.fetchTranscript(videoId, { lang: "en" });
    console.log(`OK — ${items.length} caption segments`);
    console.log(`First 3:`, items.slice(0, 3));
    const text = items.map(i => i.text).join(" ");
    console.log(`Total length: ${text.length} chars`);
    console.log(`First 300 chars: ${text.slice(0, 300)}`);
  } catch (err) {
    console.error(`FAIL:`, err instanceof Error ? err.message : err);
  }
}

run();
