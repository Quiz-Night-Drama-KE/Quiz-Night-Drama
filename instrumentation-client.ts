import * as Sentry from "@sentry/nextjs";
import { dropExpectedErrors } from "@/lib/monitoring/ignoredErrors";

Sentry.init({
  dsn: "https://b7cdb1fecff49c04f3e9cfb9f715d4e6@o4512559658762240.ingest.de.sentry.io/4512559881650256",

  enabled: process.env.NODE_ENV === "production",

  // fact: Session replay would record players' screens, so it must stay off.
  tracesSampleRate: 0.1,

  beforeSend: (event) => dropExpectedErrors(event, window.location.hostname),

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
