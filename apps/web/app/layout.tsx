import type { Metadata } from "next";
import { Geist, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import { Compass, Lightbulb, PenSquare, FolderArchive, Settings } from "lucide-react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AI Signal",
  description: "Daily intelligence on AI content — track what's blowing up across AI news, tools, business, and culture on YouTube.",
};

const navLinks = [
  { href: "/discover", label: "Discover", icon: Compass,       num: "01" },
  { href: "/ideas",    label: "My Ideas", icon: Lightbulb,     num: "02" },
  { href: "/write",    label: "Write",    icon: PenSquare,     num: "03" },
  { href: "/vault",    label: "Vault",    icon: FolderArchive, num: "04" },
  { href: "/settings", label: "Settings", icon: Settings,      num: "05" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex bg-background text-foreground">
        {/* Sidebar */}
        <aside className="w-60 shrink-0 flex flex-col border-r border-border bg-sidebar">
          {/* Logo */}
          <div className="px-4 h-14 flex items-center border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-foreground flex items-center justify-center text-[10px] font-bold text-background tracking-tight">
                AS
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-display font-medium text-[14px] tracking-tight text-foreground">
                  AI Signal
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted-foreground mt-1">
                  v1.0 · live
                </span>
              </div>
            </div>
          </div>

          {/* Section label */}
          <div className="px-4 pt-4 pb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Workspace
            </span>
          </div>

          {/* Nav */}
          <nav className="flex flex-col gap-px px-2 flex-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  <span className="font-mono text-[10px] text-muted-foreground/60 w-5 shrink-0 group-hover:text-muted-foreground">
                    {link.num}
                  </span>
                  <Icon className="w-[15px] h-[15px]" strokeWidth={1.75} />
                  <span className="tracking-tight">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Footer status block — operational hierarchy */}
          <div className="border-t border-border px-4 py-3.5">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                Snapshot · 10:00 UTC
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground/70 mt-1.5 leading-snug">
              AI Signal — orchestrating discovery, ideas, and scripts.
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-h-screen overflow-auto bg-background">{children}</main>
      </body>
    </html>
  );
}
