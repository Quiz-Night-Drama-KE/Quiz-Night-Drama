import type { NextConfig } from "next";
import { securityHeaders } from "./lib/http/securityHeaders";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Off: every page renders per request so it can carry the CSP nonce (see lib/http/securityHeaders.ts).
  // Lets phones on the same Wi-Fi use the dev server through the laptop's local address (pnpm dev only).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  // Old addresses (bookmarks, posters, emails) land on today's sections: Nights, Questions, Venues.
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
      // The running game is at /live/game; /live alone was never a page of its own.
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

export default nextConfig;
