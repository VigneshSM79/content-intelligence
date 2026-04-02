import { Card, CardContent } from "@/components/ui/card";

export default function CompetitorsPage() {
  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-white mb-1">Competitors</h1>
        <p className="text-sm text-gray-400">
          Track competitor channels and benchmark your content performance.
        </p>
      </div>
      <Card className="bg-gray-900 border-0 ring-white/[0.07]">
        <CardContent className="py-16 text-center">
          <div className="text-4xl mb-4 opacity-30">⚔</div>
          <p className="text-gray-500 text-sm font-medium">Coming soon</p>
          <p className="text-gray-600 text-xs mt-1">
            Competitor tracking will be available in the next update.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
