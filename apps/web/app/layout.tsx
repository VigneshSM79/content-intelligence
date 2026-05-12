import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Signal",
  description: "Daily intelligence on AI content — track what's blowing up across AI news, tools, business, and culture on YouTube.",
};

const navLinks = [
  { href: "/this-week", label: "This Week", icon: "📅" },
  { href: "/discover", label: "Discover", icon: "🔍" },
  { href: "/ideas", label: "My Ideas", icon: "💡" },
  { href: "/write", label: "Write", icon: "✍️" },
  { href: "/vault", label: "Vault", icon: "🗂️" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body suppressHydrationWarning className="min-h-full flex bg-gray-950 text-white">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 flex flex-col border-r border-white/[0.06] bg-gray-950">
          {/* Logo */}
          <div className="px-5 py-5 border-b border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500 flex items-center justify-center text-xs font-bold text-white">
                AS
              </div>
              <span className="font-semibold text-sm tracking-tight text-white">
                AI Signal
              </span>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex flex-col gap-0.5 px-3 py-4 flex-1">
            <p className="text-[10px] uppercase tracking-widest text-gray-500 px-2 mb-2 font-medium">
              Navigation
            </p>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors"
              >
                <span className="text-xs opacity-70">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-white/[0.06]">
            <p className="text-[11px] text-gray-600">v1.0 · AI Signal</p>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-h-screen overflow-auto">{children}</main>
      </body>
    </html>
  );
}
