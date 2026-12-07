// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { dropExpectedErrors } from "@/lib/monitoring/ignoredErrors";

Sentry.init({
  dsn: "https://b7cdb1fecff49c04f3e9cfb9f715d4e6@o4512559658762240.ingest.de.sentry.io/4512559881650256",

  // Only the live site reports: local development and tests stay out of Sentry.
  enabled: process.env.NODE_ENV === "production",

  // Performance data for 1 in 10 requests keeps within the free plan. Errors are always sent.
  // No session replay: it would record players' screens.
  tracesSampleRate: 0.1,

  // Skips errors that are expected on deploy and preview addresses (see lib/monitoring).
  beforeSend: (event) => dropExpectedErrors(event, window.location.hostname),

  // Turns off collection of data that could identify users. Adjust per category:
  // https://docs.sentry.io/platforms/javascript/configuration/options/#dataCollection
  dataCollection: {
    userInfo: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    httpBodies: [],
    httpHeaders: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    cookies: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
    urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
