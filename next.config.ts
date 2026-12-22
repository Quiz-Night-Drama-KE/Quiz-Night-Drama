import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { securityHeaders } from "./lib/http/securityHeaders";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Pages render per request (CSP nonce), so Next keeps none in the browser by default and refetches on every
    // visit. Keeping them 5 minutes makes moving between pages instant; teammates' changes show on reload or within 5 minutes. Saving anything (revalidatePath,
    // router.refresh) clears this cache, so your own changes still show at once.
    staleTimes: { dynamic: 300 },
  },
  // Off: every page renders per request so it can carry the CSP nonce (see lib/http/securityHeaders.ts).
  // Lets phones on the same Wi-Fi use the dev server through the laptop's local address (pnpm dev only).
  // 172.20.10.* is an iPhone Personal Hotspot; the rest of 172.* is left out on purpose.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.20.10.*", "*.local"],
  // The share image reads its fonts from disk; make sure they ship with the deployed route.
  outputFileTracingIncludes: { "/opengraph-image": ["./lib/og/*.ttf"] },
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

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/sourcemaps/uploading/bundler-plugin-options/

  org: "quiz-night-drama",

  project: "javascript-nextjs",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
