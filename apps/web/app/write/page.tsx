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

  function PageHeader({ num, title, subtitle }: { num: string; title: string; subtitle: string }) {
    return (
      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">{num} · Studio</span>
          <span className="h-px flex-1 bg-border max-w-[80px]" />
        </div>
        <h1 className="font-display text-[28px] font-medium text-foreground tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8 max-w-3xl">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
      </div>
    );
  }

  if (!hypothesis) {
    return (
      <div className="p-8 max-w-3xl">
        <PageHeader num="03" title="Write" subtitle="Script studio for your content ideas." />

        <Card className="bg-card border border-border">
          <CardContent className="p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-1 font-display tracking-tight">
                First, define your Page Hypothesis
              </h2>
              <p className="text-sm text-muted-foreground">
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
              className="w-full rounded-md bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground px-3 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-foreground/20 focus:border-foreground/40"
            />

            <Button
              onClick={handleSave}
              disabled={!draft.trim() || saving}
              className="h-10 px-5 bg-foreground hover:bg-foreground/90 text-background font-medium disabled:opacity-40"
            >
              {saving ? "Saving..." : "Save & Continue"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <PageHeader num="03" title="Write" subtitle="Script studio for your content ideas." />

      <Card className="bg-card border border-border mb-6">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.18em] mb-1.5">
                Page Hypothesis
              </p>
              <p className="text-sm text-foreground/90 leading-relaxed">{hypothesis}</p>
            </div>
            <button
              onClick={() => {
                setDraft(hypothesis);
                setHypothesis("");
              }}
              className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              Edit
            </button>
          </div>
          {saved && (
            <p className="text-[11px] text-emerald-300 mt-2">Saved!</p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border border-border">
        <CardContent className="py-16 text-center">
          <div className="text-4xl mb-4 opacity-30">&#9997;&#65039;</div>
          <p className="text-foreground text-sm font-medium">
            Script studio coming soon
          </p>
          <p className="text-muted-foreground text-xs mt-1">
            Pick an idea from My Ideas and generate a script anchored to your
            hypothesis.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
