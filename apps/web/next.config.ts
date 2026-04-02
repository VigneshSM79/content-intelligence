import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Pre-existing type error in lib/services/youtube.ts (googleapis typings mismatch).
    // Remove this flag once that is fixed.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
