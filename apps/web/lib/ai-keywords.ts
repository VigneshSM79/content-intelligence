export type AIAngle = "news" | "money" | "tutorials" | "culture";

export const AI_KEYWORDS_BY_ANGLE: Record<AIAngle, string[]> = {
  news: [
    "GPT-5",
    "Claude Opus 4",
    "Gemini 3",
    "Llama 4",
    "OpenAI announcement",
    "Anthropic news",
    "Google DeepMind",
    "AI model release",
    "AI breakthrough",
    "new AI model 2025",
  ],
  money: [
    "AI side hustle",
    "make money with AI",
    "AI agency",
    "AI automation business",
    "AI SaaS",
    "AI faceless YouTube",
    "AI affiliate marketing",
    "ChatGPT money",
    "AI freelance",
    "passive income AI",
  ],
  tutorials: [
    "build AI agent",
    "prompt engineering",
    "Cursor AI tutorial",
    "Claude Code tutorial",
    "n8n AI workflow",
    "LangChain tutorial",
    "RAG tutorial",
    "AI app tutorial 2025",
    "Replit agent",
    "AI coding tutorial",
  ],
  culture: [
    "AI safety debate",
    "AGI timeline",
    "Sam Altman interview",
    "AI doom",
    "open source AI vs closed",
    "AI jobs replaced",
    "AI hype",
    "AI controversy",
    "future of AI",
    "AI regulation",
  ],
};

export const ALL_AI_KEYWORDS = Object.values(AI_KEYWORDS_BY_ANGLE).flat();

export const ANGLES: AIAngle[] = ["news", "money", "tutorials", "culture"];

export const ANGLE_LABELS: Record<AIAngle, string> = {
  news: "News",
  money: "Money",
  tutorials: "Tutorials",
  culture: "Culture",
};

export const ANGLE_ICONS: Record<AIAngle, string> = {
  news: "📰",
  money: "💰",
  tutorials: "🛠️",
  culture: "🌐",
};

// How many keywords per angle to query in a single feed load.
// Keeps YouTube API quota manageable: 2 × 4 = 8 search calls = ~820 quota units.
export const KEYWORDS_PER_ANGLE_DISCOVER = 2;
