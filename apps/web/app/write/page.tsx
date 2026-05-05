"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function WritePage() {
  const [hypothesis, setHypothesis] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/setup/audience")
      .then((r) => r.json())
      .then((data) => {
        setHypothesis(data?.page_hypothesis ?? "");
      })
      .catch(() => setHypothesis(""))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await fetch("/api/setup/audience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page_hypothesis: draft }),
      });
      setHypothesis(draft);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-3xl">
        <div className="h-8 w-48 bg-gray-900 rounded animate-pulse" />
      </div>
    );
  }

  // If no hypothesis set, show the prompt
  if (!hypothesis) {
    return (
      <div className="p-8 max-w-3xl">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-white">Write</h1>
          <p className="text-sm text-gray-400 mt-1">
            Script studio for your content ideas.
          </p>
        </div>

        <Card className="bg-gray-900 border-0 ring-1 ring-white/[0.07]">
          <CardContent className="p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-white mb-1">
                First, define your Page Hypothesis
              </h2>
              <p className="text-sm text-gray-400">
                What is the big idea your channel is built around? This anchors
                every script we help you write — so the content stays on-message
                instead of being generic.
              </p>
            </div>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. I'm building an app to fix phone addiction and documenting everything in public"
              rows={4}
              className="w-full rounded-lg bg-gray-800 border border-white/[0.07] text-sm text-gray-200 placeholder:text-gray-600 px-3 py-3 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />

            <Button
              onClick={handleSave}
              disabled={!draft.trim() || saving}
              className="h-10 px-5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium disabled:opacity-40"
            >
              {saving ? "Saving..." : "Save & Continue"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Hypothesis is set — show the script studio placeholder
  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-white">Write</h1>
        <p className="text-sm text-gray-400 mt-1">
          Script studio for your content ideas.
        </p>
      </div>

      {/* Show current hypothesis */}
      <Card className="bg-gray-900 border-0 ring-1 ring-white/[0.07] mb-6">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1">
                Page Hypothesis
              </p>
              <p className="text-sm text-gray-300">{hypothesis}</p>
            </div>
            <button
              onClick={() => {
                setDraft(hypothesis);
                setHypothesis("");
              }}
              className="text-[11px] text-gray-500 hover:text-gray-300 transition-colors shrink-0"
            >
              Edit
            </button>
          </div>
          {saved && (
            <p className="text-[11px] text-emerald-400 mt-2">Saved!</p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-gray-900 border-0 ring-1 ring-white/[0.07]">
        <CardContent className="py-16 text-center">
          <div className="text-4xl mb-4 opacity-30">&#9997;&#65039;</div>
          <p className="text-gray-400 text-sm font-medium">
            Script studio coming soon
          </p>
          <p className="text-gray-600 text-xs mt-1">
            Pick an idea from My Ideas and generate a script anchored to your
            hypothesis.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
