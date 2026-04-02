import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only intercept page requests — skip setup, API, and Next.js internals
  if (
    pathname.startsWith("/setup") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/")
  ) {
    return NextResponse.next();
  }

  try {
    const baseUrl = request.nextUrl.origin;
    const res = await fetch(`${baseUrl}/api/setup/audience`);
    const data = await res.json();

    // If no profile row exists, redirect to setup
    if (!data || data.error) {
      return NextResponse.redirect(new URL("/setup", request.url));
    }
  } catch {
    // On fetch failure, allow through so the app doesn't hard-block
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
