import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      ...(supabaseUrl
        ? [new URL("/storage/v1/object/public/perfume-cutouts/**", supabaseUrl)]
        : []),
      { protocol: "https", hostname: "www.dior.com" },
      { protocol: "https", hostname: "www.jomalone.co.kr" },
      { protocol: "https", hostname: "diptyqueparis.com" },
      { protocol: "https", hostname: "cdn-optimized.imweb.me" },
      { protocol: "https", hostname: "img.danuri.io" },
      { protocol: "https", hostname: "static.zara.net" },
      { protocol: "https", hostname: "dn5hzapyfrpio.cloudfront.net" },
    ],
  },
};

export default nextConfig;
