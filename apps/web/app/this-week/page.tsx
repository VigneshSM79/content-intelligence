import Link from "next/link";

export default function ThisWeekPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-6">
      <p className="text-gray-300 text-base mb-6">
        Your weekly briefing will appear here. Complete setup to get started.
      </p>
      <Link
        href="/setup"
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
      >
        Go to Setup
      </Link>
    </div>
  );
}
