import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { securityHeaders } from "./lib/http/securityHeaders";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    staleTimes: { dynamic: 300 },
  },
  // fact: 172.20.10.* is an iPhone Personal Hotspot.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.20.10.*", "*.local"],
  // fact: Next.js doesn't trace files read from disk, so the share image's fonts are listed.
  outputFileTracingIncludes: { "/opengraph-image": ["./lib/og/*.ttf"] },
  async redirects() {
    return [
      { source: "/plan", destination: "/nights", permanent: true },
      { source: "/plan/:path*", destination: "/nights/:path*", permanent: true },
      { source: "/past-quizzes", destination: "/nights", permanent: true },
      { source: "/past-quizzes/:path*", destination: "/nights/:path*", permanent: true },
      { source: "/library", destination: "/nights", permanent: true },
      { source: "/library/:path*", destination: "/nights/:path*", permanent: true },
      { source: "/quizzes", destination: "/nights", permanent: true },
      { source: "/quizzes/:path*", destination: "/nights/:path*", permanent: true },
      { source: "/live", destination: "/nights", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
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

export default withSentryConfig(nextConfig, {
  org: "quiz-night-drama",

  project: "javascript-nextjs",

  silent: !process.env.CI,

  widenClientFileUpload: true,

  tunnelRoute: "/monitoring",

  webpack: {
    automaticVercelMonitors: true,

    treeshake: {
      removeDebugLogging: true,
    },
  },
});
