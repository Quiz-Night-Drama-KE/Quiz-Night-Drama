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
  // The old addresses (before the sections were renamed Plan and Past quizzes) keep working.
  async redirects() {
    return [
      { source: "/library", destination: "/plan", permanent: true },
      { source: "/library/:path*", destination: "/plan/:path*", permanent: true },
      { source: "/quizzes", destination: "/past-quizzes", permanent: true },
      { source: "/quizzes/:path*", destination: "/past-quizzes/:path*", permanent: true },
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
