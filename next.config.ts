import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Some networks (e.g. phone hotspots using NAT64) make Supabase's
    // address look like a private IP, which Next blocks by default.
    // Allowed in development only; remotePatterns below still limits
    // image fetching to our own bucket.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Post photos, only from this project's public post-images bucket.
      ...(process.env.NEXT_PUBLIC_SUPABASE_URL
        ? [
            new URL(
              `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/post-images/**`
            ),
          ]
        : []),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
