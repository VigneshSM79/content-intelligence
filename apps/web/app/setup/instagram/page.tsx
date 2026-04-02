import Link from "next/link";

export default function InstagramSetupPage() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg mx-auto mb-4">
          IG
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Instagram Watch List</h1>
        <p className="text-gray-400 text-sm mb-6">Coming soon</p>
        <Link
          href="/this-week"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
        >
          Go to This Week
        </Link>
      </div>
    </div>
  );
}
