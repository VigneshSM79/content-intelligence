import { Card, CardContent } from "@/components/ui/card";

export default function CompetitorsPage() {
  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.2em]">07 · Competitors</span>
          <span className="h-px flex-1 bg-border max-w-[80px]" />
        </div>
        <h1 className="font-display text-[28px] font-medium text-foreground tracking-tight">Competitors</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Track competitor channels and benchmark your content performance.
        </p>
      </div>
      <Card className="bg-card border border-border">
        <CardContent className="py-16 text-center">
          <div className="text-4xl mb-4 opacity-30">⚔</div>
          <p className="text-foreground text-sm font-medium">Coming soon</p>
          <p className="text-muted-foreground text-xs mt-1">
            Competitor tracking will be available in the next update.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
