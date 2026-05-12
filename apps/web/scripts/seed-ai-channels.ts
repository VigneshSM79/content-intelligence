import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const AI_CHANNELS = [
  "Matthew Berman",
  "AI Explained",
  "Wes Roth",
  "Two Minute Papers",
  "David Ondrej",
  "Riley Brown",
  "Matt Wolfe",
  "Fireship",
  "Indy Dev Dan",
  "Theo - t3.gg",
  "Andrej Karpathy",
  "Lex Fridman",
  "The AI Advantage",
  "MattVidPro AI",
];

async function seed() {
  console.log("Seeding AI channels into watch_list...");

  const { data: existing } = await supabase
    .from("watch_list")
    .select("creator_name")
    .eq("platform", "youtube");

  const existingNames = new Set((existing ?? []).map((r: { creator_name: string }) => r.creator_name));

  const toInsert = AI_CHANNELS
    .filter(name => !existingNames.has(name))
    .map(name => ({
      platform: "youtube",
      creator_name: name,
      channel_id: null,
      instagram_handle: null,
      subscriber_count: null,
    }));

  if (toInsert.length === 0) {
    console.log("All channels already in watch_list. Nothing to insert.");
    return;
  }

  const { error } = await supabase.from("watch_list").insert(toInsert);

  if (error) {
    console.error("Insert failed:", error.message);
    process.exit(1);
  }

  console.log(`Inserted ${toInsert.length} channels:`, toInsert.map(c => c.creator_name).join(", "));
}

seed();
