import type { NextConfig } from "next";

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
      { protocol: "https", hostname: "www.dior.com" },
      { protocol: "https", hostname: "www.jomalone.co.kr" },
      { protocol: "https", hostname: "diptyqueparis.com" },
    ],
  },
};

export default nextConfig;
