import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const statCards = [
  {
    label: "Research Runs",
    value: "24",
    delta: "+3 today",
    color: "text-indigo-400",
  },
  {
    label: "Saved Ideas",
    value: "138",
    delta: "+12 this week",
    color: "text-emerald-400",
  },
  {
    label: "Competitors Tracked",
    value: "7",
    delta: "Active",
    color: "text-amber-400",
  },
  {
    label: "This Week's Plan",
    value: "3 / 5",
    delta: "Videos scheduled",
    color: "text-sky-400",
  },
];

export default function DashboardPage() {
  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-1">
          Good morning, Vignesh
        </h1>
        <p className="text-sm text-gray-400">
          Your content intelligence dashboard — find winning ideas that drive app downloads.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 mb-8 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.label} className="bg-gray-900 border-0 ring-white/[0.07]">
            <CardHeader className="pb-0">
              <CardDescription className="text-xs text-gray-500 uppercase tracking-wide">
                {stat.label}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold ${stat.color} mb-0.5`}>
                {stat.value}
              </div>
              <p className="text-xs text-gray-500">{stat.delta}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <div className="mb-6">
        <h2 className="text-sm font-medium text-gray-400 mb-3 uppercase tracking-wide">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/youtube">
            <Button
              size="lg"
              className="bg-indigo-600 hover:bg-indigo-500 text-white border-0 h-10 px-5 text-sm font-medium"
            >
              ▶ Run YouTube Research
            </Button>
          </Link>
          <Link href="/youtube?tab=outliers">
            <Button
              size="lg"
              variant="outline"
              className="border-white/10 text-gray-300 hover:text-white hover:bg-white/[0.06] h-10 px-5 text-sm font-medium"
            >
              ⚡ Find Outliers
            </Button>
          </Link>
        </div>
      </div>

      {/* Recent activity placeholder */}
      <div>
        <h2 className="text-sm font-medium text-gray-400 mb-3 uppercase tracking-wide">
          Recent Research
        </h2>
        <Card className="bg-gray-900 border-0 ring-white/[0.07]">
          <CardContent className="py-8 text-center">
            <p className="text-gray-500 text-sm">
              No recent research yet.{" "}
              <Link href="/youtube" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">
                Run your first analysis
              </Link>{" "}
              to see results here.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
